// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {documentTitleForPage, titleForPath} from '@/lib/page_title';

describe('titleForPath', () => {
    it('falls back to the site title at the root', () => {
        expect(titleForPath('/')).toBe('plaat.fm');
        expect(titleForPath('')).toBe('plaat.fm');
    });

    it('names the section for a top-level page', () => {
        expect(titleForPath('/login')).toBe('Log in · plaat.fm');
        expect(titleForPath('/files')).toBe('Files · plaat.fm');
        expect(titleForPath('/files/favorites')).toBe('Favorites · plaat.fm');
        expect(titleForPath('/account')).toBe('Account · plaat.fm');
        expect(titleForPath('/account/index')).toBe('Account · plaat.fm');
    });

    it('names the folder inside files, not the section', () => {
        expect(titleForPath('/files/spaces/personal')).toBe('Personal · plaat.fm');
        expect(titleForPath('/files/spaces/personal/My%20Docs')).toBe('My Docs · plaat.fm');
        expect(titleForPath('/files/trash')).toBe('Trash · plaat.fm');
        expect(titleForPath('/files/trash/overview')).toBe('Overview · plaat.fm');
    });

    it("uses the app's own labels for shares", () => {
        expect(titleForPath('/files/shares/with-me')).toBe('Shared with me · plaat.fm');
        expect(titleForPath('/files/shares/with-others')).toBe('Shared with others · plaat.fm');
        expect(titleForPath('/files/shares/via-link')).toBe('Shared via link · plaat.fm');
        expect(titleForPath('/files/shares')).toBe('Shares · plaat.fm');
    });

    it('keeps file names verbatim', () => {
        expect(titleForPath('/preview/personal/report.pdf')).toBe('report.pdf · plaat.fm');
        expect(titleForPath('/o/some-token/path/to/shared.txt')).toBe('shared.txt · plaat.fm');
        expect(titleForPath('/files/link/personal/my-report-final.pdf')).toBe('my-report-final.pdf · plaat.fm');
    });

    it('names regular apps and their views', () => {
        expect(titleForPath('/a/contacts')).toBe('Contacts · plaat.fm');
        expect(titleForPath('/a/contacts/people')).toBe('People · Contacts · plaat.fm');
    });

    it('names admin and account sub-pages by their slug', () => {
        expect(titleForPath('/admin-settings')).toBe('Admin settings · plaat.fm');
        expect(titleForPath('/admin-settings/users')).toBe('Users · plaat.fm');
        expect(titleForPath('/account/extension')).toBe('Extension · plaat.fm');
    });

    it('titles dialogs and search by what they do', () => {
        expect(titleForPath('/files/rename')).toBe('Rename · plaat.fm');
        expect(titleForPath('/search/list/2')).toBe('Search · plaat.fm');
        expect(titleForPath('/files/search/list')).toBe('Search · plaat.fm');
    });

    it('ignores query strings and hashes', () => {
        expect(titleForPath('/files/favorites?selected=1#top')).toBe('Favorites · plaat.fm');
    });
});

describe('documentTitleForPage', () => {
    it('suffixes the site title', () => {
        expect(documentTitleForPage('My File.pdf')).toBe('My File.pdf · plaat.fm');
    });

    it('falls back to the site title when there is no page', () => {
        expect(documentTitleForPage(undefined)).toBe('plaat.fm');
        expect(documentTitleForPage(null)).toBe('plaat.fm');
        expect(documentTitleForPage('  ')).toBe('plaat.fm');
    });
});
