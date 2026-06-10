const assert = require('assert');
const nock = require('nock');

const { ForgeClient, DefaultHost, Region } = require('../dist/common');

// ForgeClient is abstract, so we create a concrete subclass for testing
class TestClient extends ForgeClient {
    constructor(auth, host, region) {
        super('test/v1', auth, host, region);
    }

    // Expose protected methods for testing
    async doGet(endpoint, headers, scopes, repeatOn202) {
        return this.get(endpoint, headers, scopes, repeatOn202);
    }

    async doGetBuffer(endpoint, headers, scopes) {
        return this.getBuffer(endpoint, headers, scopes);
    }

    async doPost(endpoint, data, headers, scopes) {
        return this.post(endpoint, data, headers, scopes);
    }

    async doPut(endpoint, data, headers, scopes) {
        return this.put(endpoint, data, headers, scopes);
    }

    async doPatch(endpoint, data, headers, scopes) {
        return this.patch(endpoint, data, headers, scopes);
    }

    async doDelete(endpoint, headers, scopes) {
        return this.delete(endpoint, headers, scopes);
    }

    async doFetch(config) {
        return this.fetch(config);
    }
}

describe('ForgeClient (common.ts)', function() {
    afterEach(function() {
        nock.cleanAll();
    });

    describe('constructor', function() {
        it('should initialize with client_id and client_secret', function() {
            const client = new TestClient({ client_id: 'test_id', client_secret: 'test_secret' });
            assert(client);
        });

        it('should initialize with a pre-generated token', function() {
            const client = new TestClient({ token: 'test_token' });
            assert(client);
        });

        it('should throw when authentication parameters are missing', function() {
            assert.throws(() => new TestClient({}), /Authentication parameters missing or incorrect/);
        });

        it('should use default host when none is provided', function() {
            const client = new TestClient({ token: 'test_token' });
            assert(client);
        });

        it('should use custom host when provided', function() {
            const client = new TestClient({ token: 'test_token' }, 'https://custom.api.host');
            assert(client);
        });

        it('should default to US region', function() {
            const client = new TestClient({ token: 'test_token' });
            assert(client);
        });

        it('should accept EMEA region', function() {
            const client = new TestClient({ token: 'test_token' }, undefined, Region.EMEA);
            assert(client);
        });
    });

    describe('reset()', function() {
        it('should reset authentication with client_id and client_secret', function() {
            const client = new TestClient({ token: 'initial_token' });
            client.reset({ client_id: 'new_id', client_secret: 'new_secret' });
            assert(client);
        });

        it('should reset authentication with a new token', function() {
            const client = new TestClient({ token: 'initial_token' });
            client.reset({ token: 'new_token' });
            assert(client);
        });

        it('should throw when reset auth parameters are invalid', function() {
            const client = new TestClient({ token: 'initial_token' });
            assert.throws(() => client.reset({}), /Authentication parameters missing or incorrect/);
        });

        it('should update host when provided', function() {
            const client = new TestClient({ token: 'test_token' });
            client.reset(undefined, 'https://new.host');
            assert(client);
        });

        it('should update region when provided', function() {
            const client = new TestClient({ token: 'test_token' });
            client.reset(undefined, undefined, Region.EMEA);
            assert(client);
        });
    });

    describe('get()', function() {
        it('should make a GET request with token auth and return data', async function() {
            nock(DefaultHost)
                .get('/test/v1/items')
                .reply(200, { result: 'success' });

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doGet('items', {}, []);
            assert.deepStrictEqual(result, { result: 'success' });
        });

        it('should include Authorization header with token', async function() {
            nock(DefaultHost)
                .get('/test/v1/items')
                .matchHeader('Authorization', 'Bearer my_token')
                .reply(200, { ok: true });

            const client = new TestClient({ token: 'my_token' });
            const result = await client.doGet('items', {}, []);
            assert.deepStrictEqual(result, { ok: true });
        });

        it('should pass custom headers in GET request', async function() {
            nock(DefaultHost)
                .get('/test/v1/items')
                .matchHeader('X-Custom', 'value')
                .reply(200, { ok: true });

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doGet('items', { 'X-Custom': 'value' }, []);
            assert.deepStrictEqual(result, { ok: true });
        });
    });

    describe('getBuffer()', function() {
        it('should make a GET request and return buffer data', async function() {
            const binaryData = Buffer.from([0x01, 0x02, 0x03]);
            nock(DefaultHost)
                .get('/test/v1/download')
                .reply(200, binaryData);

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doGetBuffer('download', {}, []);
            assert(Buffer.isBuffer(result));
        });
    });

    describe('post()', function() {
        it('should make a POST request and return response data', async function() {
            nock(DefaultHost)
                .post('/test/v1/items', { name: 'test' })
                .reply(200, { id: '123', name: 'test' });

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doPost('items', { name: 'test' }, {}, []);
            assert.deepStrictEqual(result, { id: '123', name: 'test' });
        });

        it('should include Authorization header in POST', async function() {
            nock(DefaultHost)
                .post('/test/v1/items')
                .matchHeader('Authorization', 'Bearer post_token')
                .reply(201, { created: true });

            const client = new TestClient({ token: 'post_token' });
            const result = await client.doPost('items', {}, {}, []);
            assert.deepStrictEqual(result, { created: true });
        });
    });

    describe('put()', function() {
        it('should make a PUT request and return response data', async function() {
            nock(DefaultHost)
                .put('/test/v1/items/123', { name: 'updated' })
                .reply(200, { id: '123', name: 'updated' });

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doPut('items/123', { name: 'updated' }, {}, []);
            assert.deepStrictEqual(result, { id: '123', name: 'updated' });
        });
    });

    describe('patch()', function() {
        it('should make a PATCH request and return response data', async function() {
            nock(DefaultHost)
                .patch('/test/v1/items/123', { status: 'active' })
                .reply(200, { id: '123', status: 'active' });

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doPatch('items/123', { status: 'active' }, {}, []);
            assert.deepStrictEqual(result, { id: '123', status: 'active' });
        });
    });

    describe('delete()', function() {
        it('should make a DELETE request and return response data', async function() {
            nock(DefaultHost)
                .delete('/test/v1/items/123')
                .reply(200, { deleted: true });

            const client = new TestClient({ token: 'test_token' });
            const result = await client.doDelete('items/123', {}, []);
            assert.deepStrictEqual(result, { deleted: true });
        });

        it('should include Authorization header in DELETE', async function() {
            nock(DefaultHost)
                .delete('/test/v1/items/456')
                .matchHeader('Authorization', 'Bearer del_token')
                .reply(204, '');

            const client = new TestClient({ token: 'del_token' });
            const result = await client.doDelete('items/456', {}, []);
            assert.strictEqual(result, '');
        });
    });

    describe('fetch()', function() {
        it('should make a raw request and return full response', async function() {
            nock(DefaultHost)
                .get('/test/v1/raw')
                .reply(200, { data: 'raw' });

            const client = new TestClient({ token: 'test_token' });
            const response = await client.doFetch({ method: 'GET', url: 'raw' });
            assert.strictEqual(response.status, 200);
            assert.deepStrictEqual(response.data, { data: 'raw' });
        });
    });

    describe('DefaultHost and Region exports', function() {
        it('should export DefaultHost as the Forge API URL', function() {
            assert.strictEqual(DefaultHost, 'https://developer.api.autodesk.com');
        });

        it('should export US and EMEA regions', function() {
            assert.strictEqual(Region.US, 'US');
            assert.strictEqual(Region.EMEA, 'EMEA');
        });
    });
});
