// Ported from test/FileServeWhiteBoxTests.cpp of Collabora Online: the parts that read what the host's form gives
// (ui_defaults and css_variables). The pre-processing of cool.html is the one thing an Expo page cannot do.
import {beforeAll, afterAll, describe, it} from 'jsr:@std/testing@^1.0.0/bdd';
import {expect} from 'jsr:@std/expect@^1.0.0';

import {startApp, type App} from './test/opencloud.ts';

let app: App;
beforeAll(async () => {
    app = await startApp();
});
afterAll(() => {
    app.stop();
});

describe('FileServeTests', {sanitizeOps: false, sanitizeResources: false}, () => {
    it('testUIDefaults', () => {
        const {uiDefaultsToJSON} = app.wopi.launch;

        let r = uiDefaultsToJSON('UIMode=classic;huh=bleh;');
        expect(r.json).toBe('{"uiMode":"classic"}');
        expect(r.uiMode).toBe('classic');

        r = uiDefaultsToJSON('TextRuler=true;SpreadsheetSidebar=false');
        expect(r.json).toBe('{"spreadsheet":{"ShowSidebar":"false"},"text":{"ShowRuler":"true"}}');
        expect(r.uiMode).toBe('');

        r = uiDefaultsToJSON(';;UIMode=notebookbar;;PresentationStatusbar=false;;TextRuler=true;;bah=ugh;;SpreadsheetSidebar=false');
        expect(r.json).toBe('{"presentation":{"ShowStatusbar":"false"},"spreadsheet":{"ShowSidebar":"false"},"text":{"ShowRuler":"true"},"uiMode":"notebookbar"}');

        r = uiDefaultsToJSON(';;UIMode=notebookbar;;PresentationStatusbar=false;;TextRuler=true;;bah=ugh;;SpreadsheetSidebar=false;;DrawingStatusbar=true');
        expect(r.json).toBe('{"drawing":{"ShowStatusbar":"true"},"presentation":{"ShowStatusbar":"false"},"spreadsheet":{"ShowSidebar":"false"},"text":{"ShowRuler":"true"},"uiMode":"notebookbar"}');

        expect(r.uiMode).toBe('notebookbar');
    });

    it('testCSSVars', () => {
        const {cssVarsToStyle} = app.wopi.launch;

        expect(cssVarsToStyle('--co-somestyle-text=#123456;--co-somestyle-size=15px;')).toBe('OnJvb3Qgey0tY28tc29tZXN0eWxlLXRleHQ6IzEyMzQ1NjstLWNvLXNvbWVzdHlsZS1zaXplOjE1cHg7fQ==');

        expect(cssVarsToStyle(';;--co-somestyle-text=#123456;;--co-somestyle-size=15px;;;')).toBe('OnJvb3Qgey0tY28tc29tZXN0eWxlLXRleHQ6IzEyMzQ1NjstLWNvLXNvbWVzdHlsZS1zaXplOjE1cHg7fQ==');

        expect(cssVarsToStyle('--co-somestyle-text=#123456;;--co-somestyle-size=15px;--co-sometext#324;;')).toBe('OnJvb3Qgey0tY28tc29tZXN0eWxlLXRleHQ6IzEyMzQ1NjstLWNvLXNvbWVzdHlsZS1zaXplOjE1cHg7fQ==');

        expect(cssVarsToStyle('--co-somestyle-text=#123456;;--some-val=3453--some-other-val=4536;;')).toBe('OnJvb3Qgey0tY28tc29tZXN0eWxlLXRleHQ6IzEyMzQ1Njt9');
    });
});
