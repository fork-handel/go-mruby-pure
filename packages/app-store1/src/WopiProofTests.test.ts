// Ported from test/WopiProofTests.cpp of Collabora Online: the same known-good sample data, from
// https://github.com/microsoft/Office-Online-Test-Tools-and-Documentation, and the same checks of our own proof.
import crypto from 'node:crypto';
import {beforeAll, afterAll, describe, it} from 'jsr:@std/testing@^1.0.0/bdd';
import {expect} from 'jsr:@std/expect@^1.0.0';

import {proofKeyFile, startApp, type App} from './test/opencloud.ts';

let app: App;
beforeAll(async () => {
    app = await startApp({WOPI_PROOF_KEY: proofKeyFile()});
});
afterAll(() => {
    app.stop();
});

const bytes = (b64: string) => Buffer.from(b64, 'base64');

// verifySignature: the proof of the arguments, verified with the public key of the discovery (modulus, exponent).
function verifySignature(access: string, uri: string, ticks: bigint, discoveryModulus: string, discoveryExponent: string, msgProofStr: string) {
    const proof = app.wopi.proof.getProof(access, uri, ticks);
    const key = crypto.createPublicKey({
        key: {kty: 'RSA', n: bytes(discoveryModulus).toString('base64url'), e: bytes(discoveryExponent).toString('base64url')},
        format: 'jwk',
    });
    expect(crypto.verify("sha256", proof, key, bytes(msgProofStr))).toBe(true);
}

describe('WopiProofTests', {sanitizeOps: false, sanitizeResources: false}, () => {
    it('testCapiBlob', () => {
        const modulus = bytes('0HOWUPFFgmSYHbLZZzdWO/HUOr8YNfx5NAl7GUytooHZ7B9QxQKTJpj0NIJ4XEskQW8e4dLzRrPbNOOJ+KpWHttXz8HoQXkkZV/gYNxaNHJ8/pRXGMZzfVM5vchhx/2C7ULPTrpBsSpmfWQ6ShaVoQzfThFUd0MsBvIN7HVtqzPx9jbSV04wAqyNjcro7F3iu9w7AEsMejHbFlWoN+J05dP5ixryF7+2U5RVmjMt7/dYUdCoiXvCMt2CaVr0XEG6udHU4iDKVKZjmUBc7cTWRzhqEL7lZ1yQfylp38Nd2xxVJ0sSU7OkC1bBDlePcYGaF3JjJgsmp/H5BNnlW9gSxQ==');
        const exponent = bytes('AQAB');

        const capiBlob = app.wopi.proof.rsa2CapiBlob(modulus, exponent);

        const capiEncoded = Buffer.from(capiBlob).toString('base64');
        expect(capiEncoded).toBe('BgIAAACkAABSU0ExAAgAAAEAAQDFEthb5dkE+fGnJgsmY3IXmoFxj1cOwVYLpLNTEksnVRzbXcPfaSl/kFxn5b4QajhH1sTtXECZY6ZUyiDi1NG5ukFc9Fppgt0ywnuJqNBRWPfvLTOaVZRTtr8X8hqL+dPldOI3qFUW2zF6DEsAO9y74l3s6MqNjawCME5X0jb28TOrbXXsDfIGLEN3VBFO3wyhlRZKOmR9ZiqxQbpOz0Ltgv3HYci9OVN9c8YYV5T+fHI0Wtxg4F9lJHlB6MHPV9seVqr4ieM027NG89LhHm9BJEtceII09JgmkwLFUB/s2YGirUwZewk0efw1GL861PE7Vjdn2bIdmGSCRfFQlnPQ');
    });

    it('testExistingProof', () => {
        verifySignature(
            'yZhdN1qgywcOQWhyEMVpB6NE3pvBksvcLXsrFKXNtBeDTPW%2fu62g2t%2fOCWSlb3jUGaz1zc%2fzOzbNgAredLdhQI1Q7sPPqUv2owO78olmN74DV%2fv52OZIkBG%2b8jqjwmUobcjXVIC1BG9g%2fynMN0itZklL2x27Z2imCF6xELcQUuGdkoXBj%2bI%2bTlKM', // access token
            'https://contoso.com/wopi/files/vHxYyRGM8VfmSGwGYDBMIQPzuE+sSC6kw+zWZw2Nyg?access_token=yZhdN1qgywcOQWhyEMVpB6NE3pvBksvcLXsrFKXNtBeDTPW%2fu62g2t%2fOCWSlb3jUGaz1zc%2fzOzbNgAredLdhQI1Q7sPPqUv2owO78olmN74DV%2fv52OZIkBG%2b8jqjwmUobcjXVIC1BG9g%2fynMN0itZklL2x27Z2imCF6xELcQUuGdkoXBj%2bI%2bTlKM', // uri
            635655897610773532n, // ticks
            '0HOWUPFFgmSYHbLZZzdWO/HUOr8YNfx5NAl7GUytooHZ7B9QxQKTJpj0NIJ4XEskQW8e4dLzRrPbNOOJ+KpWHttXz8HoQXkkZV/gYNxaNHJ8/pRXGMZzfVM5vchhx/2C7ULPTrpBsSpmfWQ6ShaVoQzfThFUd0MsBvIN7HVtqzPx9jbSV04wAqyNjcro7F3iu9w7AEsMejHbFlWoN+J05dP5ixryF7+2U5RVmjMt7/dYUdCoiXvCMt2CaVr0XEG6udHU4iDKVKZjmUBc7cTWRzhqEL7lZ1yQfylp38Nd2xxVJ0sSU7OkC1bBDlePcYGaF3JjJgsmp/H5BNnlW9gSxQ==', // modulus
            'AQAB', // exponent
            'IflL8OWCOCmws5qnDD5kYMraMGI3o+T+hojoDREbjZSkxbbx7XIS1Av85lohPKjyksocpeVwqEYm9nVWfnq05uhDNGp2MsNyhPO9unZ6w25Rjs1hDFM0dmvYx8wlQBNZ/CFPaz3inCMaaP4PtU85YepaDccAjNc1gikdy3kSMeG1XZuaDixHvMKzF/60DMfLMBIu5xP4Nt8i8Gi2oZs4REuxi6yxOv2vQJQ5+8Wu2Olm8qZvT4FEIQT9oZAXebn/CxyvyQv+RVpoU2gb4BreXAdfKthWF67GpJyhr+ibEVDoIIolUvviycyEtjsaEBpOf6Ne/OLRNu98un7WNDzMTQ==', // message proof
        );
    });

    it('testOurProof', () => {
        const gen = app.wopi.proof;

        const discovery = Object.entries(gen.getProofKeyAttributes()) as [string, string][];
        let len = discovery.length;
        expect(len).toBe(6);
        expect(discovery[0][0]).toBe('value');
        expect(discovery[1][0]).toBe('modulus');
        const modulus = discovery[1][1];
        expect(discovery[2][0]).toBe('exponent');
        const exponent = discovery[2][1];
        expect(discovery[3][0]).toBe('oldvalue');
        expect(discovery[4][0]).toBe('oldmodulus');
        expect(discovery[5][0]).toBe('oldexponent');

        let accessToken = '!££$%£^$-!---~@@{}OP';
        let uri = 'https://user@short.com:12345/blah?query_string=foo';
        let pairs = Object.entries(gen.getProofHeaders(accessToken, uri)) as [string, string][];
        len = pairs.length;
        expect(len).toBe(3);
        expect(pairs[0][0]).toBe('X-WOPI-TimeStamp');
        let timestamp = pairs[0][1];
        expect(pairs[1][0]).toBe('X-WOPI-Proof');
        let proof = pairs[1][1];
        expect(pairs[2][0]).toBe('X-WOPI-ProofOld');
        let proofOld = pairs[2][1];

        let ticks = BigInt(timestamp);
        verifySignature(accessToken, uri, ticks, modulus, exponent, proof);
        verifySignature(accessToken, uri, ticks, modulus, exponent, proofOld);

        // tdf#134041: test another data

        accessToken = '~!@#$%^&*()_+`1234567890-=';
        uri = 'https://user2@short.com:12345/blah?query_string=bar';
        pairs = Object.entries(gen.getProofHeaders(accessToken, uri)) as [string, string][];
        len = pairs.length;
        expect(len).toBe(3);
        expect(pairs[0][0]).toBe('X-WOPI-TimeStamp');
        timestamp = pairs[0][1];
        expect(pairs[1][0]).toBe('X-WOPI-Proof');
        proof = pairs[1][1];
        expect(pairs[2][0]).toBe('X-WOPI-ProofOld');
        proofOld = pairs[2][1];

        ticks = BigInt(timestamp);
        verifySignature(accessToken, uri, ticks, modulus, exponent, proof);
        verifySignature(accessToken, uri, ticks, modulus, exponent, proofOld);
    });
});
