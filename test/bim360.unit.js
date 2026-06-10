const assert = require('assert');
const nock = require('nock');

const { BIM360Client } = require('..');

const HOST = 'https://developer.api.autodesk.com';

describe('BIM360Client (unit tests)', function() {
    beforeEach(function() {
        this.client = new BIM360Client({ token: 'test_token' });
    });

    afterEach(function() {
        nock.cleanAll();
    });

    // #region Hubs

    describe('listHubs()', function() {
        it('should return a list of hubs', async function() {
            nock(HOST)
                .get('/project/v1/hubs')
                .reply(200, {
                    data: [
                        { id: 'hub1', attributes: { name: 'Hub One', region: 'US' } },
                        { id: 'hub2', attributes: { name: 'Hub Two', region: 'EMEA' } }
                    ]
                });

            const hubs = await this.client.listHubs();
            assert.strictEqual(hubs.length, 2);
            assert.strictEqual(hubs[0].id, 'hub1');
            assert.strictEqual(hubs[0].name, 'Hub One');
            assert.strictEqual(hubs[1].id, 'hub2');
        });

        it('should handle paginated results', async function() {
            nock(HOST)
                .get('/project/v1/hubs')
                .reply(200, {
                    data: [{ id: 'hub1', attributes: { name: 'Hub One' } }],
                    links: { next: HOST + '/project/v1/hubs?page=2' }
                });
            nock(HOST)
                .get('/project/v1/hubs?page=2')
                .reply(200, {
                    data: [{ id: 'hub2', attributes: { name: 'Hub Two' } }],
                    links: {}
                });

            const hubs = await this.client.listHubs();
            assert.strictEqual(hubs.length, 2);
        });
    });

    describe('getHubDetails()', function() {
        it('should return details of a specific hub', async function() {
            nock(HOST)
                .get('/project/v1/hubs/b.my-hub-id')
                .reply(200, {
                    data: { id: 'b.my-hub-id', attributes: { name: 'My Hub', region: 'US' } }
                });

            const hub = await this.client.getHubDetails('b.my-hub-id');
            assert.strictEqual(hub.id, 'b.my-hub-id');
            assert.strictEqual(hub.name, 'My Hub');
        });
    });

    // #endregion

    // #region Projects

    describe('listProjects()', function() {
        it('should return a list of projects for a hub', async function() {
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects')
                .reply(200, {
                    data: [
                        { id: 'proj1', attributes: { name: 'Project 1', scopes: ['read'] } },
                        { id: 'proj2', attributes: { name: 'Project 2', scopes: ['read', 'write'] } }
                    ]
                });

            const projects = await this.client.listProjects('hub1');
            assert.strictEqual(projects.length, 2);
            assert.strictEqual(projects[0].id, 'proj1');
            assert.strictEqual(projects[0].name, 'Project 1');
        });

        it('should handle paginated project results', async function() {
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects')
                .reply(200, {
                    data: [{ id: 'proj1', attributes: { name: 'P1' } }],
                    links: { next: HOST + '/project/v1/hubs/hub1/projects?page=2' }
                });
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects?page=2')
                .reply(200, {
                    data: [{ id: 'proj2', attributes: { name: 'P2' } }],
                    links: {}
                });

            const projects = await this.client.listProjects('hub1');
            assert.strictEqual(projects.length, 2);
        });
    });

    describe('getProjectDetails()', function() {
        it('should return details of a specific project', async function() {
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects/proj1')
                .reply(200, {
                    data: { id: 'proj1', attributes: { name: 'Project 1', scopes: ['read'] } }
                });

            const project = await this.client.getProjectDetails('hub1', 'proj1');
            assert.strictEqual(project.id, 'proj1');
            assert.strictEqual(project.name, 'Project 1');
        });
    });

    describe('listTopFolders()', function() {
        it('should return top folders for a project', async function() {
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects/proj1/topFolders')
                .reply(200, {
                    data: [
                        { id: 'folder1', attributes: { name: 'Project Files', objectCount: 10 } },
                        { id: 'folder2', attributes: { name: 'Plans', objectCount: 5 } }
                    ]
                });

            const folders = await this.client.listTopFolders('hub1', 'proj1');
            assert.strictEqual(folders.length, 2);
            assert.strictEqual(folders[0].id, 'folder1');
            assert.strictEqual(folders[0].name, 'Project Files');
        });
    });

    // #endregion

    // #region Folders

    describe('listContents()', function() {
        it('should return contents of a folder', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/folders/folder1/contents')
                .reply(200, {
                    data: [
                        { id: 'item1', type: 'items', attributes: { name: 'Document.rvt' } },
                        { id: 'item2', type: 'folders', attributes: { name: 'Subfolder' } }
                    ]
                });

            const contents = await this.client.listContents('proj1', 'folder1');
            assert.strictEqual(contents.length, 2);
            assert.strictEqual(contents[0].id, 'item1');
            assert.strictEqual(contents[0].type, 'items');
            assert.strictEqual(contents[1].type, 'folders');
        });

        it('should handle paginated folder contents', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/folders/folder1/contents')
                .reply(200, {
                    data: [{ id: 'item1', type: 'items', attributes: {} }],
                    links: { next: HOST + '/data/v1/projects/proj1/folders/folder1/contents?page=2' }
                });
            nock(HOST)
                .get('/data/v1/projects/proj1/folders/folder1/contents?page=2')
                .reply(200, {
                    data: [{ id: 'item2', type: 'items', attributes: {} }],
                    links: {}
                });

            const contents = await this.client.listContents('proj1', 'folder1');
            assert.strictEqual(contents.length, 2);
        });
    });

    // #endregion

    // #region Items

    describe('getItemDetails()', function() {
        it('should return item details', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/items/item1')
                .reply(200, {
                    data: { id: 'item1', type: 'items', attributes: { displayName: 'MyFile.rvt', createTime: '2023-01-01' } }
                });

            const item = await this.client.getItemDetails('proj1', 'item1');
            assert.strictEqual(item.id, 'item1');
            assert.strictEqual(item.type, 'items');
            assert.strictEqual(item.displayName, 'MyFile.rvt');
        });
    });

    describe('listVersions()', function() {
        it('should return a list of versions for an item', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/items/item1/versions')
                .reply(200, {
                    data: [
                        { id: 'v1', type: 'versions', attributes: { name: 'v1.rvt', versionNumber: 1 } },
                        { id: 'v2', type: 'versions', attributes: { name: 'v2.rvt', versionNumber: 2 } }
                    ]
                });

            const versions = await this.client.listVersions('proj1', 'item1');
            assert.strictEqual(versions.length, 2);
            assert.strictEqual(versions[0].id, 'v1');
            assert.strictEqual(versions[0].versionNumber, 1);
        });

        it('should handle paginated version results', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/items/item1/versions')
                .reply(200, {
                    data: [{ id: 'v1', type: 'versions', attributes: { versionNumber: 1 } }],
                    links: { next: HOST + '/data/v1/projects/proj1/items/item1/versions?page=2' }
                });
            nock(HOST)
                .get('/data/v1/projects/proj1/items/item1/versions?page=2')
                .reply(200, {
                    data: [{ id: 'v2', type: 'versions', attributes: { versionNumber: 2 } }],
                    links: {}
                });

            const versions = await this.client.listVersions('proj1', 'item1');
            assert.strictEqual(versions.length, 2);
        });
    });

    describe('getTipVersion()', function() {
        it('should return the tip version of an item', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/items/item1/tip')
                .reply(200, {
                    data: { id: 'v3', type: 'versions', attributes: { versionNumber: 3 } }
                });

            const tip = await this.client.getTipVersion('proj1', 'item1');
            assert.strictEqual(tip.id, 'v3');
        });
    });

    // #endregion

    // #region Versions

    describe('getVersionDetails()', function() {
        it('should return specific version details', async function() {
            nock(HOST)
                .get('/data/v1/projects/proj1/versions/v2')
                .reply(200, {
                    data: { id: 'v2', type: 'versions', attributes: { versionNumber: 2 } }
                });

            const version = await this.client.getVersionDetails('proj1', 'item1', 'v2');
            assert.strictEqual(version.id, 'v2');
        });
    });

    // #endregion

    // #region Issues

    describe('getIssueContainerID()', function() {
        it('should return issue container ID when available', async function() {
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects/proj1')
                .reply(200, {
                    data: {
                        id: 'proj1',
                        attributes: {},
                        relationships: { issues: { data: { id: 'container123' } } }
                    }
                });

            const containerId = await this.client.getIssueContainerID('hub1', 'proj1');
            assert.strictEqual(containerId, 'container123');
        });

        it('should return null when no issue container exists', async function() {
            nock(HOST)
                .get('/project/v1/hubs/hub1/projects/proj1')
                .reply(200, {
                    data: {
                        id: 'proj1',
                        attributes: {},
                        relationships: {}
                    }
                });

            const containerId = await this.client.getIssueContainerID('hub1', 'proj1');
            assert.strictEqual(containerId, null);
        });
    });

    describe('listIssues()', function() {
        it('should return a list of issues without filters', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues/)
                .reply(200, {
                    data: [
                        { id: 'issue1', attributes: { title: 'Issue 1', status: 'open' } },
                        { id: 'issue2', attributes: { title: 'Issue 2', status: 'closed' } }
                    ]
                });

            const issues = await this.client.listIssues('container1');
            assert.strictEqual(issues.length, 2);
            assert.strictEqual(issues[0].id, 'issue1');
            assert.strictEqual(issues[0].title, 'Issue 1');
        });

        it('should handle paginated issue results', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues\?page\[limit\]=64/)
                .reply(200, {
                    data: [{ id: 'issue1', attributes: { title: 'I1' } }],
                    links: { next: HOST + '/issues/v1/containers/container1/quality-issues?page[limit]=64&page[offset]=64' }
                });
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues\?page\[limit\]=64&page\[offset\]=64/)
                .reply(200, {
                    data: [{ id: 'issue2', attributes: { title: 'I2' } }],
                    links: {}
                });

            const issues = await this.client.listIssues('container1');
            assert.strictEqual(issues.length, 2);
        });

        it('should apply owner filter', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[owner\]=user123/)
                .reply(200, {
                    data: [{ id: 'issue1', attributes: { title: 'I1', owner: 'user123' } }]
                });

            const issues = await this.client.listIssues('container1', { owner: 'user123' });
            assert.strictEqual(issues.length, 1);
        });

        it('should apply target_urn filter', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[target_urn\]=urn:123/)
                .reply(200, {
                    data: [{ id: 'issue1', attributes: { title: 'I1' } }]
                });

            const issues = await this.client.listIssues('container1', { target_urn: 'urn:123' });
            assert.strictEqual(issues.length, 1);
        });

        it('should apply due_date filter with single date', async function() {
            const date = new Date('2023-06-15T00:00:00Z');
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[due_date\]=/)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { due_date: date });
            assert(Array.isArray(issues));
        });

        it('should apply due_date filter with date range', async function() {
            const dates = [new Date('2023-01-01'), new Date('2023-12-31')];
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[due_date\]=.*\.\.\./)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { due_date: dates });
            assert(Array.isArray(issues));
        });

        it('should apply synced_after filter', async function() {
            const date = new Date('2023-06-01');
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[synced_after\]=/)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { synced_after: date });
            assert(Array.isArray(issues));
        });

        it('should apply created_at filter with single date', async function() {
            const date = new Date('2023-06-01');
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[created_at\]=/)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { created_at: date });
            assert(Array.isArray(issues));
        });

        it('should apply created_by filter', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[created_by\]=user456/)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { created_by: 'user456' });
            assert(Array.isArray(issues));
        });

        it('should apply ng_issue_type_id filter', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[ng_issue_type_id\]=type1/)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { ng_issue_type_id: 'type1' });
            assert(Array.isArray(issues));
        });

        it('should apply ng_issue_subtype_id filter', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues.*filter\[ng_issue_subtype_id\]=subtype1/)
                .reply(200, { data: [] });

            const issues = await this.client.listIssues('container1', { ng_issue_subtype_id: 'subtype1' });
            assert(Array.isArray(issues));
        });

        it('should use page parameter when provided', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues\?page\[limit\]=10&page\[offset\]=20/)
                .reply(200, {
                    data: [{ id: 'issue1', attributes: { title: 'I1' } }]
                });

            const issues = await this.client.listIssues('container1', undefined, { offset: 20, limit: 10 });
            assert.strictEqual(issues.length, 1);
        });
    });

    describe('getIssueDetails()', function() {
        it('should return issue details', async function() {
            nock(HOST)
                .get('/issues/v1/containers/container1/quality-issues/issue1')
                .reply(200, {
                    data: { id: 'issue1', attributes: { title: 'Bug', status: 'open', description: 'A bug' } }
                });

            const issue = await this.client.getIssueDetails('container1', 'issue1');
            assert.strictEqual(issue.id, 'issue1');
            assert.strictEqual(issue.title, 'Bug');
        });
    });

    // #endregion

    // #region Issue Comments

    describe('listIssueComments()', function() {
        it('should return a list of issue comments', async function() {
            nock(HOST)
                .get(/\/issues\/v1\/containers\/container1\/quality-issues\/issue1\/comments\?page\[limit\]=64/)
                .reply(200, {
                    data: [
                        { id: 'comment1', attributes: { body: 'Hello', created_at: '2023-01-01' } }
                    ]
                });

            const comments = await this.client.listIssueComments('container1', 'issue1');
            assert.strictEqual(comments.length, 1);
            assert.strictEqual(comments[0].id, 'comment1');
            assert.strictEqual(comments[0].body, 'Hello');
        });
    });

    // #endregion

    // #region Users

    describe('listUsers()', function() {
        it('should return a list of users for an account', async function() {
            nock(HOST)
                .get(/\/hq\/v1\/accounts\/account1\/users\?limit=64$/)
                .reply(200, [
                    { id: 'user1', name: 'John', email: 'john@test.com' },
                    { id: 'user2', name: 'Jane', email: 'jane@test.com' }
                ]);
            nock(HOST)
                .get(/\/hq\/v1\/accounts\/account1\/users\?limit=64&offset=64/)
                .reply(200, []);

            const users = await this.client.listUsers('account1');
            assert.strictEqual(users.length, 2);
            assert.strictEqual(users[0].id, 'user1');
            assert.strictEqual(users[0].name, 'John');
        });
    });

    // #endregion

    // #region Locations

    describe('listLocationNodes()', function() {
        it('should return a list of location nodes', async function() {
            nock(HOST)
                .get(/\/bim360\/locations\/v2\/containers\/container1\/trees\/default\/nodes/)
                .reply(200, { results: [{ id: 'loc1', name: 'Building A' }, { id: 'loc2', name: 'Floor 1' }] });

            const nodes = await this.client.listLocationNodes('container1');
            assert.strictEqual(nodes.length, 2);
            assert.strictEqual(nodes[0].id, 'loc1');
            assert.strictEqual(nodes[0].name, 'Building A');
        });
    });

    // #endregion

    // #region Constructor and Region

    describe('constructor', function() {
        it('should initialize with token auth', function() {
            const client = new BIM360Client({ token: 'tok' });
            assert(client);
        });

        it('should initialize with client_id and client_secret', function() {
            const client = new BIM360Client({ client_id: 'id', client_secret: 'secret' });
            assert(client);
        });

        it('should accept custom host', function() {
            const client = new BIM360Client({ token: 'tok' }, 'https://custom.host');
            assert(client);
        });

        it('should accept EMEA region', function() {
            const { Region } = require('../dist/common');
            const client = new BIM360Client({ token: 'tok' }, undefined, Region.EMEA);
            assert(client);
        });
    });

    // #endregion
});
