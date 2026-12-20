import {
    registerApp,
    setAppExtensions,
    loadExternalAppConfig,
    isAppEnabled,
    extensionOf,
    openWithClaims,
    defaultAppFor,
    claimLabel,
    creatableClaims,
    getAppInfo,
    getAppsState,
} from '@/store/apps_store';

describe('apps_store', () => {
    it('registers an app and its extensions', () => {
        registerApp({
            id: 'text-a',
            name: 'Text',
            extensions: [{extension: 'md', routeName: 'text-editor', label: 'Markdown'}],
        });

        expect(isAppEnabled('text-a')).toBe(true);
        expect(getAppInfo('text-a')?.name).toBe('Text');
        const claims = getAppsState().fileExtensions.filter((e) => e.app === 'text-a');
        expect(claims).toHaveLength(1);
        expect(claims[0].app).toBe('text-a');
    });

    it('re-registering replaces claims for the same app', () => {
        registerApp({id: 'text-b', extensions: [{extension: 'md', routeName: 'text-editor'}]});
        registerApp({id: 'text-b', extensions: [{extension: 'txt', routeName: 'text-editor'}]});

        const exts = getAppsState().fileExtensions.filter((e) => e.app === 'text-b');
        expect(exts.map((e) => e.extension)).toEqual(['txt']);
    });

    it('setAppExtensions adds claims only for a known app', () => {
        registerApp({id: 'office-c', name: 'Office'});

        setAppExtensions('missing-c', [{extension: 'docx', routeName: 'office'}]);
        expect(getAppsState().fileExtensions.filter((e) => e.app === 'missing-c')).toHaveLength(0);

        setAppExtensions('office-c', [{extension: 'docx', routeName: 'office', hasPriority: true}]);
        expect(getAppsState().fileExtensions.find((e) => e.app === 'office-c')).toMatchObject({
            app: 'office-c',
            extension: 'docx',
            hasPriority: true,
        });
    });

    it('resolves openWith claims by extension and priority', () => {
        registerApp({
            id: 'a-d',
            name: 'A',
            extensions: [{extension: 'zz', routeName: 'a'}],
        });
        registerApp({
            id: 'b-d',
            name: 'B',
            extensions: [{extension: 'zz', routeName: 'b', hasPriority: true}],
        });

        const resource = {
            name: 'notes.zz',
            path: '/notes.zz',
            mime: 'text/markdown',
            type: 'file',
            permissions: '',
        } as any;
        const claims = openWithClaims(resource);
        expect(claims.map((c) => c.app)).toEqual(['b-d', 'a-d']);
        expect(defaultAppFor(resource)?.app).toBe('b-d');
        expect(claimLabel(claims[0])).toBe('B');
    });

    it('derives creatable extensions', () => {
        registerApp({
            id: 'text-e',
            extensions: [{extension: 'qq', routeName: 'text-editor', newFileMenu: {menuTitle: () => 'Markdown'}}],
        });
        expect(creatableClaims().map((c) => c.extension)).toContain('qq');
    });

    it('extensionOf returns lower-cased extension', () => {
        expect(extensionOf('Photo.PNG')).toBe('png');
        expect(extensionOf('README')).toBe('');
    });

    it('stores external app config', () => {
        loadExternalAppConfig('office-f', {priorityExtensions: ['docx']});
        expect(getAppsState().externalAppConfig['office-f']).toEqual({priorityExtensions: ['docx']});
    });
});
