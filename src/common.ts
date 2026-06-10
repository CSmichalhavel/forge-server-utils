import axios, { AxiosRequestConfig, AxiosInstance } from 'axios';

import { AuthenticationClient } from './authentication';

const RetryDelay = 5000; // Delay (in milliseconds) before retrying after a "202 Accepted" response
const MaxContentLength = Infinity;
function sleep(ms: number) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); }

export const DefaultHost = 'https://developer.api.autodesk.com';

export enum Region {
    US = 'US',
    EMEA = 'EMEA'
}

export type IAuthOptions = { client_id: string; client_secret: string; } | { token: string; };

export type IRequestData = { urlencoded: any; } | { json: any; } | { buffer: any; };

export abstract class ForgeClient {
    protected auth?: AuthenticationClient;
    protected token?: string;
    protected root: string;
    protected host: string;
    protected region: Region;
    protected axios: AxiosInstance;

    /**
     * Initializes new client with specific authentication method.
     * @param {string} root Root path for all endpoints (must not contain any slashes at the beginning nor end).
     * @param {IAuthOptions} auth Authentication object,
     * containing either `client_id` and `client_secret` properties (for 2-legged authentication),
     * or a single `token` property (for 2-legged or 3-legged authentication with pre-generated access token).
     * @param {string} [host="https://developer.api.autodesk.com"] Forge API host (must not contain slash at the end).
     * @param {Region} [region="US"] Forge availability region ("US" or "EMEA").
     */
    constructor(root: string, auth: IAuthOptions, host?: string, region?: Region) {
        if ('client_id' in auth && 'client_secret' in auth) {
            this.auth = new AuthenticationClient(auth.client_id, auth.client_secret, host);
        } else if ('token' in auth) {
            this.token = auth.token;
        } else {
            throw new Error('Authentication parameters missing or incorrect.');
        }
        this.root = root;
        this.host = host || DefaultHost;
        this.region = region || Region.US;
        this.axios = axios.create({ baseURL: this.host + '/' + this.root + '/' });
    }

    /**
     * Resets client to specific authentication method, Forge host, and availability region.
     * @param {IAuthOptions} [auth] Authentication object,
     * containing either `client_id` and `client_secret` properties (for 2-legged authentication),
     * or a single `token` property (for 2-legged or 3-legged authentication with pre-generated access token).
     * @param {string} [host="https://developer.api.autodesk.com"] Forge API host.
     * @param {Region} [region="US"] Forge availability region ("US" or "EMEA").
     */
    public reset(auth?: IAuthOptions, host?: string, region?: Region) {
        if (typeof auth !== 'undefined') {
            if ('client_id' in auth && 'client_secret' in auth) {
                this.auth = new AuthenticationClient(auth.client_id, auth.client_secret, host);
            } else if ('token' in auth) {
                this.token = auth.token;
            } else {
                throw new Error('Authentication parameters missing or incorrect.');
            }
        }
        if (typeof host !== 'undefined') {
            this.host = host || DefaultHost;
        }
        if (typeof region !== 'undefined') {
            this.region = region || Region.US;
        }
        this.axios = axios.create({ baseURL: this.host + '/' + this.root + '/' });
    }

    protected async setAuthorization(options: any, scopes: string[]) {
        options.headers = options.headers || {};
        if (this.auth) {
            const authentication = await this.auth.authenticate(scopes);
            options.headers['Authorization'] = 'Bearer ' + authentication.access_token;
        } else {
            options.headers['Authorization'] = 'Bearer ' + this.token;
        }        
    }

    // Makes a general request and returns the entire response (not just its parsed body)
    protected async fetch(config: AxiosRequestConfig) {
        return this.axios.request(config);
    }

    // Shared GET helper with configurable response type and optional 202-retry logic
    private async _get(endpoint: string, headers: { [name: string]: string }, scopes: string[], repeatOn202: boolean, responseType?: 'arraybuffer' | 'stream'): Promise<any> {
        const config: AxiosRequestConfig = { headers };
        if (responseType) {
            config.responseType = responseType;
        }
        await this.setAuthorization(config, scopes);
        let resp = await this.axios.get(endpoint, config);
        while (resp.status === 202 && repeatOn202) {
            sleep(RetryDelay);
            resp = await this.axios.get(endpoint, config);
        }
        return resp.data;
    }

    protected async get(endpoint: string, headers: { [name: string]: string } = {}, scopes: string[], repeatOn202: boolean = false): Promise<any> {
        return this._get(endpoint, headers, scopes, repeatOn202);
    }

    protected async getBuffer(endpoint: string, headers: { [name: string]: string } = {}, scopes: string[], repeatOn202: boolean = false): Promise<any> {
        return this._get(endpoint, headers, scopes, repeatOn202, 'arraybuffer');
    }

    protected async getStream(endpoint: string, headers: { [name: string]: string } = {}, scopes: string[], repeatOn202: boolean = false): Promise<any> {
        return this._get(endpoint, headers, scopes, repeatOn202, 'stream');
    }

    // Shared write helper for POST/PUT/PATCH requests
    private async _write(method: 'post' | 'put' | 'patch', endpoint: string, data: any, headers: { [name: string]: string }, scopes: string[]): Promise<any> {
        const config: AxiosRequestConfig = { headers, maxContentLength: MaxContentLength };
        await this.setAuthorization(config, scopes);
        const resp = await this.axios[method](endpoint, data, config);
        return resp.data;
    }

    protected async post(endpoint: string, data: any, headers: { [name: string]: string } = {}, scopes: string[]): Promise<any> {
        return this._write('post', endpoint, data, headers, scopes);
    }

    protected async put(endpoint: string, data: any, headers: { [name: string]: string } = {}, scopes: string[]): Promise<any> {
        return this._write('put', endpoint, data, headers, scopes);
    }

    protected async patch(endpoint: string, data: any, headers: { [name: string]: string } = {}, scopes: string[]): Promise<any> {
        return this._write('patch', endpoint, data, headers, scopes);
    }

    // Helper method for DELETE requests,
    // returning parsed response body of throwing an excetion in case of an issue
    protected async delete(endpoint: string, headers: { [name: string]: string } = {}, scopes: string[]): Promise<any> {
        const config: AxiosRequestConfig = { headers };
        await this.setAuthorization(config, scopes);
        const resp = await this.axios.delete(endpoint, config);
        return resp.data;
    }
}
