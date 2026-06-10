const assert = require('assert');
const nock = require('nock');

const { DesignAutomationClient, DesignAutomationID } = require('..');

const HOST = 'https://developer.api.autodesk.com';

describe('DesignAutomationClient (unit tests)', function() {
    beforeEach(function() {
        this.client = new DesignAutomationClient({ token: 'test_token' });
    });

    afterEach(function() {
        nock.cleanAll();
    });

    describe('DesignAutomationID', function() {
        describe('parse()', function() {
            it('should parse a valid fully qualified ID', function() {
                const id = DesignAutomationID.parse('MyOwner.MyBundle+MyAlias');
                assert(id);
                assert.strictEqual(id.owner, 'MyOwner');
                assert.strictEqual(id.id, 'MyBundle');
                assert.strictEqual(id.alias, 'MyAlias');
            });

            it('should parse an ID with $ in alias', function() {
                const id = DesignAutomationID.parse('Owner.Activity+$LATEST');
                assert(id);
                assert.strictEqual(id.owner, 'Owner');
                assert.strictEqual(id.id, 'Activity');
                assert.strictEqual(id.alias, '$LATEST');
            });

            it('should return null for invalid ID format (no plus)', function() {
                const id = DesignAutomationID.parse('InvalidFormat');
                assert.strictEqual(id, null);
            });

            it('should return null for invalid ID format (no dot)', function() {
                const id = DesignAutomationID.parse('NoDot+Alias');
                assert.strictEqual(id, null);
            });

            it('should return null for ID with special characters', function() {
                const id = DesignAutomationID.parse('Owner.Bun-dle+Alias');
                assert.strictEqual(id, null);
            });

            it('should return null for empty string', function() {
                const id = DesignAutomationID.parse('');
                assert.strictEqual(id, null);
            });
        });

        describe('toString()', function() {
            it('should produce a valid fully qualified ID string', function() {
                const id = new DesignAutomationID('Owner', 'BundleName', 'prod');
                assert.strictEqual(id.toString(), 'Owner.BundleName+prod');
            });

            it('should roundtrip parse and toString', function() {
                const original = 'TestOwner.TestId+TestAlias';
                const id = DesignAutomationID.parse(original);
                assert.strictEqual(id.toString(), original);
            });
        });

        describe('constructor', function() {
            it('should set owner, id, and alias properties', function() {
                const id = new DesignAutomationID('o', 'i', 'a');
                assert.strictEqual(id.owner, 'o');
                assert.strictEqual(id.id, 'i');
                assert.strictEqual(id.alias, 'a');
            });
        });
    });

    describe('getNickname()', function() {
        it('should return the current nickname', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/forgeapps\/me/)
                .reply(200, 'my_nickname');

            const result = await this.client.getNickname();
            assert.strictEqual(result, 'my_nickname');
        });
    });

    describe('setNickname()', function() {
        it('should set a new nickname', async function() {
            nock(HOST)
                .patch(/\/da\/.*\/v3\/forgeapps\/me/, { nickname: 'new_nick' })
                .reply(200, {});

            const result = await this.client.setNickname('new_nick');
            assert.deepStrictEqual(result, {});
        });
    });

    describe('deleteNickname()', function() {
        it('should delete the current nickname', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/forgeapps\/me/)
                .reply(204, '');

            const result = await this.client.deleteNickname();
            assert.strictEqual(result, '');
        });
    });

    describe('listEngines()', function() {
        it('should return a list of engines from a single page', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/engines/)
                .reply(200, { data: ['Autodesk.Revit+2020', 'Autodesk.AutoCAD+23'], paginationToken: null });

            const result = await this.client.listEngines();
            assert.deepStrictEqual(result, ['Autodesk.Revit+2020', 'Autodesk.AutoCAD+23']);
        });

        it('should collect all pages of engines', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/engines/)
                .reply(200, { data: ['engine1'], paginationToken: 'page2' });

            nock(HOST)
                .get(/\/da\/.*\/v3\/engines\?page=page2/)
                .reply(200, { data: ['engine2'], paginationToken: null });

            const result = await this.client.listEngines();
            assert.deepStrictEqual(result, ['engine1', 'engine2']);
        });
    });

    describe('getEngine()', function() {
        it('should return engine details', async function() {
            const engineData = { id: 'Autodesk.Revit+2020', productVersion: '2020', description: 'Revit', version: 1 };
            nock(HOST)
                .get(/\/da\/.*\/v3\/engines\/Autodesk\.Revit\+2020/)
                .reply(200, engineData);

            const result = await this.client.getEngine('Autodesk.Revit+2020');
            assert.deepStrictEqual(result, engineData);
        });
    });

    describe('listAppBundles()', function() {
        it('should return a list of app bundles', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles/)
                .reply(200, { data: ['Owner.Bundle1+alias', 'Owner.Bundle2+alias'], paginationToken: null });

            const result = await this.client.listAppBundles();
            assert.deepStrictEqual(result, ['Owner.Bundle1+alias', 'Owner.Bundle2+alias']);
        });
    });

    describe('getAppBundle()', function() {
        it('should return app bundle details', async function() {
            const bundleData = { id: 'TestBundle', engine: 'Autodesk.Revit+2020', version: 1, package: 'url' };
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\/TestBundle/)
                .reply(200, bundleData);

            const result = await this.client.getAppBundle('TestBundle');
            assert.deepStrictEqual(result, bundleData);
        });
    });

    describe('getAppBundleVersion()', function() {
        it('should return app bundle version details', async function() {
            const bundleData = { id: 'TestBundle', engine: 'Autodesk.Revit+2020', version: 2, package: 'url' };
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\/TestBundle\/versions\/2/)
                .reply(200, bundleData);

            const result = await this.client.getAppBundleVersion('TestBundle', 2);
            assert.deepStrictEqual(result, bundleData);
        });
    });

    describe('createAppBundle()', function() {
        it('should create a new app bundle', async function() {
            const response = { id: 'NewBundle', engine: 'Autodesk.Revit+2020', version: 1, uploadParameters: { formData: {}, endpointURL: 'https://upload.url' } };
            nock(HOST)
                .post(/\/da\/.*\/v3\/appbundles/, body => body.id === 'NewBundle' && body.engine === 'Autodesk.Revit+2020')
                .reply(200, response);

            const result = await this.client.createAppBundle('NewBundle', 'Autodesk.Revit+2020');
            assert.strictEqual(result.id, 'NewBundle');
        });

        it('should include settings and description when provided', async function() {
            nock(HOST)
                .post(/\/da\/.*\/v3\/appbundles/, body => body.settings && body.settings.key === 'val' && body.description === 'desc')
                .reply(200, { id: 'B', engine: 'E', version: 1, uploadParameters: { formData: {}, endpointURL: '' } });

            const result = await this.client.createAppBundle('B', 'E', { key: 'val' }, 'desc');
            assert.strictEqual(result.id, 'B');
        });
    });

    describe('updateAppBundle()', function() {
        it('should update an existing app bundle', async function() {
            nock(HOST)
                .post(/\/da\/.*\/v3\/appbundles\/MyBundle\/versions/, body => body.engine === 'Autodesk.Revit+2021')
                .reply(200, { id: 'MyBundle', engine: 'Autodesk.Revit+2021', version: 2, uploadParameters: { formData: {}, endpointURL: '' } });

            const result = await this.client.updateAppBundle('MyBundle', 'Autodesk.Revit+2021');
            assert.strictEqual(result.version, 2);
        });
    });

    describe('listAppBundleAliases()', function() {
        it('should return a list of app bundle aliases', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\/MyBundle\/aliases/)
                .reply(200, { data: [{ id: 'prod', version: 1 }], paginationToken: null });

            const result = await this.client.listAppBundleAliases('MyBundle');
            assert.deepStrictEqual(result, [{ id: 'prod', version: 1 }]);
        });
    });

    describe('listAppBundleVersions()', function() {
        it('should return a list of app bundle versions', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\/MyBundle\/versions/)
                .reply(200, { data: [1, 2, 3], paginationToken: null });

            const result = await this.client.listAppBundleVersions('MyBundle');
            assert.deepStrictEqual(result, [1, 2, 3]);
        });
    });

    describe('createAppBundleAlias()', function() {
        it('should create a new alias for an app bundle', async function() {
            nock(HOST)
                .post(/\/da\/.*\/v3\/appbundles\/MyBundle\/aliases/, { id: 'prod', version: 2 })
                .reply(200, { id: 'prod', version: 2 });

            const result = await this.client.createAppBundleAlias('MyBundle', 'prod', 2);
            assert.deepStrictEqual(result, { id: 'prod', version: 2 });
        });
    });

    describe('updateAppBundleAlias()', function() {
        it('should update an alias for an app bundle', async function() {
            nock(HOST)
                .patch(/\/da\/.*\/v3\/appbundles\/MyBundle\/aliases\/prod/, { version: 3 })
                .reply(200, { id: 'prod', version: 3 });

            const result = await this.client.updateAppBundleAlias('MyBundle', 'prod', 3);
            assert.deepStrictEqual(result, { id: 'prod', version: 3 });
        });
    });

    describe('deleteAppBundle()', function() {
        it('should delete an app bundle', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/appbundles\/MyBundle/)
                .reply(204, '');

            const result = await this.client.deleteAppBundle('MyBundle');
            assert.strictEqual(result, '');
        });
    });

    describe('deleteAppBundleAlias()', function() {
        it('should delete an app bundle alias', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/appbundles\/MyBundle\/aliases\/prod/)
                .reply(204, '');

            const result = await this.client.deleteAppBundleAlias('MyBundle', 'prod');
            assert.strictEqual(result, '');
        });
    });

    describe('deleteAppBundleVersion()', function() {
        it('should delete an app bundle version', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/appbundles\/MyBundle\/versions\/2/)
                .reply(204, '');

            const result = await this.client.deleteAppBundleVersion('MyBundle', 2);
            assert.strictEqual(result, '');
        });
    });

    describe('listActivities()', function() {
        it('should return a list of activities', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities/)
                .reply(200, { data: ['Owner.Activity1+alias'], paginationToken: null });

            const result = await this.client.listActivities();
            assert.deepStrictEqual(result, ['Owner.Activity1+alias']);
        });

        it('should collect all pages of activities', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities/)
                .reply(200, { data: ['activity1'], paginationToken: 'next' });

            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\?page=next/)
                .reply(200, { data: ['activity2'], paginationToken: null });

            const result = await this.client.listActivities();
            assert.deepStrictEqual(result, ['activity1', 'activity2']);
        });
    });

    describe('getActivity()', function() {
        it('should return activity details', async function() {
            const activityData = { id: 'MyActivity', engine: 'Autodesk.Revit+2020', commandLine: ['cmd'], version: 1 };
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\/MyActivity/)
                .reply(200, activityData);

            const result = await this.client.getActivity('MyActivity');
            assert.deepStrictEqual(result, activityData);
        });
    });

    describe('getActivityVersion()', function() {
        it('should return activity version details', async function() {
            const activityData = { id: 'MyActivity', engine: 'Autodesk.Revit+2020', commandLine: ['cmd'], version: 3 };
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\/MyActivity\/versions\/3/)
                .reply(200, activityData);

            const result = await this.client.getActivityVersion('MyActivity', 3);
            assert.deepStrictEqual(result, activityData);
        });
    });

    describe('createActivity()', function() {
        it('should create a new activity with single command', async function() {
            const clientWithAuth = new DesignAutomationClient({ client_id: 'id', client_secret: 'secret' });

            nock(HOST)
                .post('/authentication/v1/authenticate')
                .reply(200, { access_token: 'mock_token', expires_in: 3600 });

            nock(HOST)
                .post(/\/da\/.*\/v3\/activities/, body =>
                    body.id === 'TestAct' &&
                    body.engine === 'Autodesk.Revit+2020' &&
                    Array.isArray(body.commandLine) &&
                    body.commandLine[0] === 'run.bat'
                )
                .reply(200, { id: 'TestAct', engine: 'Autodesk.Revit+2020', commandLine: ['run.bat'], version: 1 });

            const result = await clientWithAuth.createActivity('TestAct', 'Autodesk.Revit+2020', 'run.bat');
            assert.strictEqual(result.id, 'TestAct');
        });

        it('should create an activity with multiple commands', async function() {
            const clientWithAuth = new DesignAutomationClient({ client_id: 'id', client_secret: 'secret' });

            nock(HOST)
                .post('/authentication/v1/authenticate')
                .reply(200, { access_token: 'mock_token', expires_in: 3600 });

            nock(HOST)
                .post(/\/da\/.*\/v3\/activities/, body =>
                    body.commandLine.length === 2 &&
                    body.commandLine[0] === 'cmd1' &&
                    body.commandLine[1] === 'cmd2'
                )
                .reply(200, { id: 'Act', engine: 'E', commandLine: ['cmd1', 'cmd2'], version: 1 });

            const result = await clientWithAuth.createActivity('Act', 'E', ['cmd1', 'cmd2']);
            assert.strictEqual(result.id, 'Act');
        });

        it('should throw when creating activity without client auth', async function() {
            const tokenClient = new DesignAutomationClient({ token: 'tok' });
            await assert.rejects(
                () => tokenClient.createActivity('A', 'E', 'cmd'),
                /Cannot create activity without client ID/
            );
        });
    });

    describe('updateActivity()', function() {
        it('should update an existing activity', async function() {
            const clientWithAuth = new DesignAutomationClient({ client_id: 'id', client_secret: 'secret' });

            nock(HOST)
                .post('/authentication/v1/authenticate')
                .reply(200, { access_token: 'mock_token', expires_in: 3600 });

            nock(HOST)
                .post(/\/da\/.*\/v3\/activities\/MyAct\/versions/, body =>
                    body.engine === 'Autodesk.Revit+2021' &&
                    body.commandLine[0] === 'new_cmd'
                )
                .reply(200, { id: 'MyAct', engine: 'Autodesk.Revit+2021', commandLine: ['new_cmd'], version: 2 });

            const result = await clientWithAuth.updateActivity('MyAct', 'Autodesk.Revit+2021', 'new_cmd');
            assert.strictEqual(result.version, 2);
        });
    });

    describe('listActivityAliases()', function() {
        it('should return a list of activity aliases', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\/MyAct\/aliases/)
                .reply(200, { data: [{ id: 'prod', version: 1 }], paginationToken: null });

            const result = await this.client.listActivityAliases('MyAct');
            assert.deepStrictEqual(result, [{ id: 'prod', version: 1 }]);
        });
    });

    describe('listActivityVersions()', function() {
        it('should return a list of activity versions', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\/MyAct\/versions/)
                .reply(200, { data: [1, 2], paginationToken: null });

            const result = await this.client.listActivityVersions('MyAct');
            assert.deepStrictEqual(result, [1, 2]);
        });
    });

    describe('createActivityAlias()', function() {
        it('should create a new activity alias', async function() {
            nock(HOST)
                .post(/\/da\/.*\/v3\/activities\/MyAct\/aliases/, { id: 'staging', version: 2 })
                .reply(200, { id: 'staging', version: 2 });

            const result = await this.client.createActivityAlias('MyAct', 'staging', 2);
            assert.deepStrictEqual(result, { id: 'staging', version: 2 });
        });
    });

    describe('updateActivityAlias()', function() {
        it('should update an existing activity alias', async function() {
            nock(HOST)
                .patch(/\/da\/.*\/v3\/activities\/MyAct\/aliases\/prod/, { version: 3 })
                .reply(200, { id: 'prod', version: 3 });

            const result = await this.client.updateActivityAlias('MyAct', 'prod', 3);
            assert.deepStrictEqual(result, { id: 'prod', version: 3 });
        });
    });

    describe('deleteActivity()', function() {
        it('should delete an activity', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/activities\/MyAct/)
                .reply(204, '');

            const result = await this.client.deleteActivity('MyAct');
            assert.strictEqual(result, '');
        });
    });

    describe('deleteActivityAlias()', function() {
        it('should delete an activity alias', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/activities\/MyAct\/aliases\/prod/)
                .reply(204, '');

            const result = await this.client.deleteActivityAlias('MyAct', 'prod');
            assert.strictEqual(result, '');
        });
    });

    describe('deleteActivityVersion()', function() {
        it('should delete an activity version', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/activities\/MyAct\/versions\/2/)
                .reply(204, '');

            const result = await this.client.deleteActivityVersion('MyAct', 2);
            assert.strictEqual(result, '');
        });
    });

    describe('getWorkItem()', function() {
        it('should return work item details', async function() {
            const workItemData = { id: 'wi123', status: 'success', progress: '100%', reportUrl: 'https://report', stats: {} };
            nock(HOST)
                .get(/\/da\/.*\/v3\/workitems\/wi123/)
                .reply(200, workItemData);

            const result = await this.client.getWorkItem('wi123');
            assert.deepStrictEqual(result, workItemData);
        });
    });

    describe('createWorkItem()', function() {
        it('should create a new work item', async function() {
            nock(HOST)
                .post(/\/da\/.*\/v3\/workitems/, body => body.activityId === 'Owner.Act+alias')
                .reply(200, { id: 'wi456', status: 'pending', progress: '0%', reportUrl: '', stats: {} });

            const result = await this.client.createWorkItem('Owner.Act+alias');
            assert.strictEqual(result.id, 'wi456');
        });

        it('should create a work item with arguments', async function() {
            const args = { input: { url: 'https://input.file', verb: 'get' }, output: { url: 'https://output.file', verb: 'put' } };
            nock(HOST)
                .post(/\/da\/.*\/v3\/workitems/, body => body.arguments && body.arguments.input.url === 'https://input.file')
                .reply(200, { id: 'wi789', status: 'pending', progress: '0%', reportUrl: '', stats: {} });

            const result = await this.client.createWorkItem('Owner.Act+alias', args);
            assert.strictEqual(result.id, 'wi789');
        });
    });

    describe('deleteWorkItem()', function() {
        it('should delete/cancel a work item', async function() {
            nock(HOST)
                .delete(/\/da\/.*\/v3\/workitems\/wi123/)
                .reply(204, '');

            const result = await this.client.deleteWorkItem('wi123');
            assert.strictEqual(result, '');
        });
    });

    describe('iterateEngines()', function() {
        it('should iterate over engine pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/engines/)
                .reply(200, { data: ['engine1', 'engine2'], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateEngines()) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 1);
            assert.deepStrictEqual(pages[0], ['engine1', 'engine2']);
        });
    });

    describe('iterateAppBundles()', function() {
        it('should iterate over app bundle pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles/)
                .reply(200, { data: ['bundle1'], paginationToken: 'p2' });
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\?page=p2/)
                .reply(200, { data: ['bundle2'], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateAppBundles()) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 2);
            assert.deepStrictEqual(pages[0], ['bundle1']);
            assert.deepStrictEqual(pages[1], ['bundle2']);
        });
    });

    describe('iterateActivities()', function() {
        it('should iterate over activity pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities/)
                .reply(200, { data: ['act1'], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateActivities()) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 1);
            assert.deepStrictEqual(pages[0], ['act1']);
        });
    });

    describe('iterateAppBundleAliases()', function() {
        it('should iterate over app bundle alias pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\/Bun\/aliases/)
                .reply(200, { data: [{ id: 'a', version: 1 }], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateAppBundleAliases('Bun')) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 1);
        });
    });

    describe('iterateAppBundleVersions()', function() {
        it('should iterate over app bundle version pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/appbundles\/Bun\/versions/)
                .reply(200, { data: [1, 2], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateAppBundleVersions('Bun')) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 1);
            assert.deepStrictEqual(pages[0], [1, 2]);
        });
    });

    describe('iterateActivityAliases()', function() {
        it('should iterate over activity alias pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\/Act\/aliases/)
                .reply(200, { data: [{ id: 'prod', version: 1 }], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateActivityAliases('Act')) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 1);
        });
    });

    describe('iterateActivityVersions()', function() {
        it('should iterate over activity version pages', async function() {
            nock(HOST)
                .get(/\/da\/.*\/v3\/activities\/Act\/versions/)
                .reply(200, { data: [1, 2, 3], paginationToken: null });

            const pages = [];
            for await (const page of this.client.iterateActivityVersions('Act')) {
                pages.push(page);
            }
            assert.strictEqual(pages.length, 1);
            assert.deepStrictEqual(pages[0], [1, 2, 3]);
        });
    });

    describe('constructor and reset', function() {
        it('should default to us-east region', function() {
            const client = new DesignAutomationClient({ token: 'tok' });
            assert(client);
        });

        it('should accept a custom region', function() {
            const { DesignAutomationRegion } = require('../dist/design-automation');
            const client = new DesignAutomationClient({ token: 'tok' }, undefined, undefined, DesignAutomationRegion.US_WEST);
            assert(client);
        });

        it('should reset with new region', function() {
            const { DesignAutomationRegion } = require('../dist/design-automation');
            const client = new DesignAutomationClient({ token: 'tok' });
            client.reset({ token: 'new_tok' }, undefined, undefined, DesignAutomationRegion.US_WEST);
            assert(client);
        });
    });
});
