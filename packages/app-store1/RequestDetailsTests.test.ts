// Ported from test/RequestDetailsTests.cpp of Collabora Online: testAuthorization, testAuthorizationExpiry,
// testAuthorizationIsValid. (The others parse the /cool/<url>/ws paths of Collabora's own endpoint.)
import {beforeAll, afterAll, describe, it} from 'jsr:@std/testing@^1.0.0/bdd';
import {expect} from 'jsr:@std/expect@^1.0.0';

import {startApp, type App} from './test/opencloud.ts';

let app: App;
let Authorization: any;
let Type: any;
beforeAll(async () => {
    app = await startApp();
    ({Authorization, Type} = app.wopi.authorization);
});
afterAll(() => {
    app.stop();
});

const now = () => Date.now();
const hours = (n: number) => n * 3_600_000;
const seconds = (n: number) => n * 1000;

describe('RequestDetailsTests', {sanitizeOps: false, sanitizeResources: false}, () => {
    it('testAuthorization', () => {
        const auth1 = new Authorization(Type.Token, 'abc', false);
        const uri1 = new URL('http://localhost');
        auth1.authorizeURI(uri1);
        expect(uri1.toString()).toBe('http://localhost/?access_token=abc');
        const req1: Record<string, string> = {};
        auth1.authorizeRequest(req1);
        expect(req1['Authorization']).toBe('Bearer abc');

        const auth1modify = new Authorization(Type.Token, 'modified', false);
        // still the same uri1, currently "http://localhost/?access_token=abc"
        auth1modify.authorizeURI(uri1);
        expect(uri1.toString()).toBe('http://localhost/?access_token=modified');

        const auth2 = new Authorization(Type.Header, 'def', false);
        const req2: Record<string, string> = {};
        auth2.authorizeRequest(req2);
        expect('Authorization' in req2).toBe(false);

        const auth3 = new Authorization(Type.Header, 'Authorization: Basic huhu== ', false);
        const uri2 = new URL('http://localhost');
        const before = uri2.toString();
        auth3.authorizeURI(uri2);
        // nothing added with the Authorization header approach
        expect(uri2.toString()).toBe(before);
        const req3: Record<string, string> = {};
        auth3.authorizeRequest(req3);
        expect(req3['Authorization']).toBe('Basic huhu==');

        const auth4 = new Authorization(Type.Header, '  Authorization: Basic blah== \n\rX-Something:   additional  ', false);
        const req4: Record<string, string> = {};
        auth4.authorizeRequest(req4);
        expect('Authorization' in req4).toBe(true); // Exected request to have Authorization header
        expect(req4['Authorization']).toBe('Basic blah==');
        expect('X-Something' in req4).toBe(true); // Exected request to have X-Something header
        expect(req4['X-Something']).toBe('additional');

        const auth5 = new Authorization(Type.Header, '  Authorization: Basic huh== \n\rX-Something-More:   else  \n\r', false);
        const req5: Record<string, string> = {};
        auth5.authorizeRequest(req5);
        expect(req5['Authorization']).toBe('Basic huh==');
        expect(req5['X-Something-More']).toBe('else');

        const auth6 = new Authorization(Type.None, 'Authorization: basic huh==', false);
        const req6: Record<string, string> = {};
        auth6.authorizeRequest(req6); // CPPUNIT_ASSERT_NO_THROW

        {
            const WorkingDocumentURI =
                'https://example.com:8443/rest/files/wopi/files/' +
                '8ac75551de4d89e60002?access_header=Authorization%3A%2520Bearer%25201hpoiuytrewq%' +
                '250D%250A%250D%250AX-Requested-With%3A%2520XMLHttpRequest&reuse_cookies=lang%3Den-' +
                'us%3A_xx_%3DGS1.1.%3APublicToken%' +
                '3DeyJzdWIiOiJhZG1pbiIsImV4cCI6MTU4ODkxNzc3NCwiaWF0IjoxNTg4OTE2ODc0LCJqdGkiOiI4OGZhN2' +
                'E3ZC1lMzU5LTQ2OWEtYjg3Zi02NmFhNzI0ZGFkNTcifQ%3AZNPCQ003-32383700%3De9c71c3b%' +
                '3AJSESSIONID%3Dnode019djohorurnaf1eo6f57ejhg0520.node0&permission=edit';

            const AuthorizationParam = 'Bearer 1hpoiuytrewq';

            const auth = Authorization.create(WorkingDocumentURI);
            const req: Record<string, string> = {};
            auth.authorizeRequest(req);
            expect(req['Authorization']).toBe(AuthorizationParam);
            expect(req['X-Requested-With']).toBe('XMLHttpRequest');
        }

        {
            const URI =
                'https://example.com:8443/rest/files/wopi/files/' +
                '24e3f0a17230cca5017230fb6861000c?access_header=Authorization%3A%20Bearer%' +
                '201hpoiuytrewq%0D%0A%0D%0AX-Requested-With%3A%20XMLHttpRequest';
            const AuthorizationParam = 'Bearer 1hpoiuytrewq';

            const auth7 = Authorization.create(URI);
            const req7: Record<string, string> = {};
            auth7.authorizeRequest(req7);
            expect(req7['Authorization']).toBe(AuthorizationParam);
            expect(req7['X-Requested-With']).toBe('XMLHttpRequest');
        }

        {
            const URI =
                'https://example.com:8443/rest/files/wopi/files/' +
                '8ac75551de4d89e60002?reuse_cookies=lang%3Den-us%3A_xx_%3DGS1.1.%3APublicToken%' +
                '3DeyJzdWIiOiJhZG1pbiIsImV4cCI6MTU4ODkxNzc3NCwiaWF0IjoxNTg4OTE2ODc0LCJqdGkiOiI4OGZhN2' +
                'E3ZC1lMzU5LTQ2OWEtYjg3Zi02NmFhNzI0ZGFkNTcifQ%3AZNPCQ003-32383700%3De9c71c3b%' +
                '3AJSESSIONID%3Dnode019djohorurnaf1eo6f57ejhg0520.node0&permission=edit';

            const auth7 = Authorization.create(URI);
            const req: Record<string, string> = {};
            auth7.authorizeRequest(req);
        }
    });

    it('testAuthorizationExpiry', () => {
        // A token with no expiry should not be expired.
        {
            const auth = new Authorization(Type.Token, 'tok1', false);
            expect(auth.isExpired()).toBe(false);
            expect(auth.needTokenRefresh()).toBe(false);
        }

        // A token with a far-future expiry should not be expired.
        {
            const auth = new Authorization(Type.Token, 'tok2', false);
            auth.setExpiryEpoch(now() + hours(1));
            expect(auth.isExpired()).toBe(false);
            expect(auth.needTokenRefresh()).toBe(false);
        }

        // A token with a past expiry should be expired.
        {
            const auth = new Authorization(Type.Token, 'tok3', false);
            auth.setExpiryEpoch(now() - seconds(1));
            expect(auth.isExpired()).toBe(true);
            expect(auth.needTokenRefresh()).toBe(true);
            // Regression: a naturally-expired Token (startTokenRefresh never called) must
            // not report a refresh-wait timeout, otherwise the poll-loop kills the session.
            expect(auth.isRefreshingToken()).toBe(false);
            expect(auth.isTokenRefreshTimedOut()).toBe(false);
        }

        // expire() should mark as expired regardless of TTL.
        {
            const auth = new Authorization(Type.Token, 'tok4', false);
            expect(auth.isExpired()).toBe(false);
            auth.expire();
            expect(auth.isExpired()).toBe(true);
        }

        // resetAccessToken should clear expired state.
        {
            const auth = new Authorization(Type.Token, 'tok5', false);
            auth.expire();
            expect(auth.isExpired()).toBe(true);
            auth.resetAccessToken('tok5_new', now() + hours(1));
            expect(auth.isExpired()).toBe(false);
            expect(auth.needTokenRefresh()).toBe(false);
        }

        // resetAccessToken with a past expiry should be expired.
        {
            const auth = new Authorization(Type.Token, 'tok6', false);
            auth.resetAccessToken('tok6_new', now() - seconds(1));
            expect(auth.isExpired()).toBe(true);
        }

        // Authorization::create with access_token_ttl should set expiry.
        {
            const uri = `http://host/wopi/files/0?access_token=secret&access_token_ttl=${now() + hours(1)}`;
            const auth = Authorization.create(uri);
            expect(auth.isExpired()).toBe(false);
        }

        // Authorization::create with past access_token_ttl should be expired.
        {
            const uri = `http://host/wopi/files/0?access_token=secret&access_token_ttl=${now() - seconds(1)}`;
            const auth = Authorization.create(uri);
            expect(auth.isExpired()).toBe(true);
        }

        // Token refresh: startTokenRefresh, isRefreshingToken, isTokenRefreshTimedOut.
        {
            const auth = new Authorization(Type.Token, 'tok7', false);
            expect(auth.isRefreshingToken()).toBe(false);
            auth.startTokenRefresh(seconds(1));
            expect(auth.isRefreshingToken()).toBe(true);
            expect(auth.needTokenRefresh()).toBe(true);
            // Should not have timed out yet.
            expect(auth.isTokenRefreshTimedOut()).toBe(false);
            // Reset should clear the refreshing state.
            auth.resetAccessToken('tok7_new', now() + hours(1));
            expect(auth.isRefreshingToken()).toBe(false);
            expect(auth.needTokenRefresh()).toBe(false);
        }

        // Type::None should not be expired.
        {
            const auth = new Authorization(Type.None, '', false);
            expect(auth.isExpired()).toBe(false);
            expect(auth.needTokenRefresh()).toBe(false);
        }
    });

    it('testAuthorizationIsValid', () => {
        // Type::Token with no expiry is valid.
        expect(new Authorization(Type.Token, 'tok', false).isValid()).toBe(true);

        // Type::Header is valid.
        expect(new Authorization(Type.Header, 'Authorization: Basic abc==', false).isValid()).toBe(true);

        // Type::None is valid (no credentials to use).
        expect(new Authorization(Type.None, '', false).isValid()).toBe(true);

        // Type::Expired is not valid.
        {
            const auth = new Authorization(Type.Token, 'tok', false);
            auth.expire();
            expect(auth.isValid()).toBe(false);
        }

        // Token with past expiry is not valid.
        {
            const auth = new Authorization(Type.Token, 'tok', false);
            auth.setExpiryEpoch(now() - seconds(1));
            expect(auth.isValid()).toBe(false);
        }

        // Token with future expiry is valid.
        {
            const auth = new Authorization(Type.Token, 'tok', false);
            auth.setExpiryEpoch(now() + hours(1));
            expect(auth.isValid()).toBe(true);
        }

        // TokenRefresh state is not valid (mid-refresh, can't use for WOPI calls).
        {
            const auth = new Authorization(Type.Token, 'tok', false);
            auth.startTokenRefresh(seconds(30));
            expect(auth.isValid()).toBe(false);
        }

        // After resetAccessToken, should be valid again.
        {
            const auth = new Authorization(Type.Token, 'tok', false);
            auth.expire();
            expect(auth.isValid()).toBe(false);
            auth.resetAccessToken('newtok', now() + hours(1));
            expect(auth.isValid()).toBe(true);
        }

        // create() with access_token produces a valid auth.
        expect(Authorization.create('http://host/wopi/files/0?access_token=secret').isValid()).toBe(true);

        // create() without access_token produces Type::None.
        expect(Authorization.create('http://host/wopi/files/0').isValid()).toBe(true);
    });
});
