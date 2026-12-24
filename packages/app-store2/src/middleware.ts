// @ts-nocheck
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import dns from 'node:dns/promises';
import net from 'node:net';
import http from 'node:http';
import process from 'node:process';

const __dirname = import.meta.dirname!;

// ---- WOPI client host: ported from Collabora Online (see comments per section) ----
const authorization_ = (() => {
    // WOPI Authorization, from common/Authorization.{hpp,cpp} of Collabora Online: the access_token or access_header
    // of a session, whether it is still good, and the state of a token refresh.

    const Type = {
        None: 'None', // Unlike Expired, this implies no Authorization needed.
        Token: 'Token', // Valid access_token -> "Authorization: Bearer ..." header.
        Header: 'Header', // Valid access_header -> custom header(s).
        TokenRefresh: 'TokenRefresh', // Pending a token refresh from the host.
        Expired: 'Expired', // The storage is rejecting the current authorization.
    };

    // storage.wopi.access_token.default_lifetime_mins: 0 (an access_token_ttl of 0 is no expiry).
    const DEFAULT_LIFETIME_MINS = 0;

    class Authorization {
        constructor(type = Type.None, data = '', noHeader = false) {
            this.type = type;
            this.data = data;
            this.noHeader = noHeader;
            this.expiryEpoch = 0; // Milliseconds from the epoch when the access_token will expire.
            this.tokenRefreshStartTime = 0; // Only when refreshing.
            this.tokenRefreshTimeout = 0; // Maximum milliseconds to wait for the token refresh.
        }

        /** From the query parameters of a URI: access_token (preferred) or access_header. */
        static create(uriOrString) {
            const uri = typeof uriOrString === 'string' ? new URL(uriOrString) : uriOrString;
            // Poco's getQueryParameters decodes once, and Authorization::create decodes the value again (Uri::decode).
            const decode = (value) => {
                try {
                    return decodeURIComponent(value);
                } catch {
                    return value;
                }
            };
            let noHeader = false;
            let rawExpiryEpoch = 0;
            let type = Type.None;
            let decoded = '';
            for (const [name, value] of uri.searchParams) {
                // prefer the access_token
                if (name === 'access_token') {
                    decoded = decode(value);
                    type = Type.Token;
                } else if (name === 'access_header' && type === Type.None) {
                    decoded = decode(value);
                    type = Type.Header;
                } else if (name === 'no_auth_header') {
                    if (decode(value) === '1' || decode(value) === 'true') {
                        noHeader = true;
                    }
                } else if (name === 'access_token_ttl') {
                    rawExpiryEpoch = Number.parseInt(value, 10) || 0;
                }
            }

            if (!decoded) return new Authorization();

            const auth = new Authorization(type, decoded, noHeader);
            if (type === Type.Token) {
                const adjusted = Authorization.adjustExpiryEpoch(rawExpiryEpoch);
                if (adjusted > 0) auth.setExpiryEpoch(adjusted);
            } else if (rawExpiryEpoch > 0) {
                console.warn(`Ignoring invalid access_token_ttl with [${type}] authorization type in uri [${uri}]`);
            }
            return auth;
        }

        resetAccessToken(accessToken, expiryEpoch) {
            this.type = Type.Token;
            this.data = accessToken;
            this.expiryEpoch = expiryEpoch;
        }

        /** True iff the type is Token and the expiry-epoch has passed, or we are refreshing already. */
        needTokenRefresh() {
            return (
                this.type === Type.TokenRefresh ||
                (this.type === Type.Token && this.expiryEpoch > 0 && Date.now() > this.expiryEpoch)
            );
        }

        /** Start waiting for a token refresh. */
        startTokenRefresh(timeoutMs) {
            this.type = Type.TokenRefresh;
            this.tokenRefreshStartTime = Date.now();
            this.tokenRefreshTimeout = timeoutMs;
        }

        isRefreshingToken() {
            return this.type === Type.TokenRefresh;
        }

        /** True if the timeout has elapsed without a refresh. */
        isTokenRefreshTimedOut(now = Date.now()) {
            return this.isRefreshingToken() && now - this.tokenRefreshStartTime >= this.tokenRefreshTimeout;
        }

        /** Config adjustments (default lifetime) to a raw TTL value: the expiry epoch in milliseconds, or zero for no expiry. */
        static adjustExpiryEpoch(rawExpiryEpoch) {
            if (rawExpiryEpoch === 0 && DEFAULT_LIFETIME_MINS > 0) {
                return Date.now() + DEFAULT_LIFETIME_MINS * 60_000;
            }
            return rawExpiryEpoch;
        }

        setExpiryEpoch(epochMs) {
            this.expiryEpoch = epochMs;
        }

        /** Expire the Authorization data. */
        expire() {
            this.type = Type.Expired;
        }

        /** True if the type is Expired or the expiry-epoch has passed. */
        isExpired() {
            return this.type === Type.Expired || (this.expiryEpoch > 0 && Date.now() > this.expiryEpoch);
        }

        /** True iff neither expired nor refreshing. */
        isValid() {
            if (this.type === Type.Expired || this.type === Type.TokenRefresh) {
                return false;
            }
            // Check TTL-based expiry only for tokens with a known expiry.
            return this.expiryEpoch <= 0 || Date.now() < this.expiryEpoch;
        }

        /** Set the access_token parameter of the URI. */
        authorizeURI(uri) {
            if (this.type === Type.Token) {
                uri.searchParams.set('access_token', this.data);
            }
        }

        /** Set the Authorization: header(s) of the request. */
        authorizeRequest(headers) {
            switch (this.type) {
                case Type.Token:
                    if (!this.noHeader) headers['Authorization'] = `Bearer ${this.data}`;
                    break;
                case Type.Header:
                    // there might be more headers in here, like
                    //   Authorization: Basic ....
                    //   X-Something-Custom: Huh
                    for (const line of this.data.split(/[\n\r]+/)) {
                        const separator = line.indexOf(':');
                        if (separator === -1) continue;
                        const name = line.slice(0, separator).trim();
                        const value = line.slice(separator + 1).trim();
                        if (name && value) headers[name] = value;
                    }
                    break;
                default:
                    console.error(
                        'No HTTP Authorization type detected. Assuming no authorization needed. Specify access_token to set the Authorization Bearer header.',
                    );
            }
        }
    }

    return {Authorization, Type};
})();
const proof_ = (() => {
    // WOPI proof, from wsd/ProofKey.cpp of Collabora Online: the host verifies that a call came from the app it
    // discovered by the signature of access_token, URL and time in X-WOPI-Proof, against the proof-key of discovery.
    // The key is an RSA key in PEM (Collabora: <configdir>/proof_key); without one there is no proof-key in discovery
    // and no proof header.

    const TICKS_AT_UNIX_EPOCH = 621355968000000000n;

    function loadKey() {
        const path = process.env.WOPI_PROOF_KEY;
        if (!path) return null;
        try {
            return crypto.createPrivateKey(fs.readFileSync(path));
        } catch (e) {
            console.warn(
                `${e.message}\nNo proof-key will be present in discovery. Generate an RSA key with: ssh-keygen -t rsa -N "" -m PEM -f "${path}"`,
            );
            return null;
        }
    }

    const key = loadKey();
    const toBase64 = (bytes) => Buffer.from(bytes).toString('base64');
    const fromBase64Url = (s) => Buffer.from(s, 'base64url');

    // https://docs.microsoft.com/en-us/openspecs/windows_protocols/ms-mqqb/ade9efde-3ec8-4e47-9ae9-34b64d8081bb
    function rsa2CapiBlob(modulus, exponent) {
        // Exponent might have arbitrary length in OpenSSL; we need exactly 4
        if (exponent.length > 4) {
            throw new Error('Proof key public exponent is longer than 4 bytes.');
        }
        const exponent32LE = Buffer.alloc(4);
        Buffer.from(exponent).reverse().copy(exponent32LE);
        const bitLen = Buffer.alloc(4);
        bitLen.writeUInt32LE(modulus.length * 8);
        return Buffer.concat([
            Buffer.from([0x06, 0x02, 0x00, 0x00, 0x00, 0xa4, 0x00, 0x00, 0x52, 0x53, 0x41, 0x31]),
            bitLen,
            exponent32LE,
            Buffer.from(modulus).reverse(),
        ]);
    }

    // Returns .Net tick (=100ns) count since 0001-01-01 00:00:00 Z
    const dotNetTicks = (ms) => BigInt(ms) * 10000n + TICKS_AT_UNIX_EPOCH;

    const int32 = (n) => {
        const b = Buffer.alloc(4);
        b.writeInt32BE(n);
        return b;
    };

    function getProof(accessToken, uri, ticks) {
        const token = Buffer.from(accessToken);
        const uriUpper = Buffer.from(uri.replace(/[a-z]/g, (c) => c.toUpperCase()));
        const ticksBytes = Buffer.alloc(8);
        ticksBytes.writeBigInt64BE(ticks);
        return Buffer.concat([
            int32(token.length),
            token,
            int32(uriUpper.length),
            uriUpper,
            int32(ticksBytes.length),
            ticksBytes,
        ]);
    }

    /** X-WOPI-TimeStamp, X-WOPI-Proof and X-WOPI-ProofOld (for now the same, as Collabora's rotation is not implemented). */
    function getProofHeaders(accessToken, uri) {
        if (!key) return {};
        const ticks = dotNetTicks(Date.now());
        const proof = toBase64(crypto.sign('sha256', getProof(accessToken, uri, ticks), key));
        return {
            'X-WOPI-TimeStamp': ticks.toString(),
            'X-WOPI-Proof': proof,
            'X-WOPI-ProofOld': proof,
        };
    }

    /** The proof-key element of discovery: value (CAPI blob), modulus and exponent, and the old ones (the same). */
    function getProofKeyAttributes() {
        if (!key) return {};
        const jwk = crypto.createPublicKey(key).export({format: 'jwk'});
        const modulus = fromBase64Url(jwk.n);
        const exponent = fromBase64Url(jwk.e);
        const value = toBase64(rsa2CapiBlob(modulus, exponent));
        const m = toBase64(modulus);
        const e = toBase64(exponent);
        return {
            value,
            modulus: m,
            exponent: e,
            oldvalue: value,
            oldmodulus: m,
            oldexponent: e,
        };
    }

    return {
        getProofHeaders,
        getProofKeyAttributes,
        getProof,
        rsa2CapiBlob,
        dotNetTicks,
    };
})();
const hosts_ = (() => {
    // Which WOPI hosts this app talks to, from wsd/HostUtil.cpp and Storage.cpp (StorageBase::validate) of Collabora
    // Online. storage.wopi.host entries are regexes that allow, or (with a leading "!") deny, a host name. With none
    // configured the first host seen is the one allowed (alias_groups mode "first"). A host on this machine is always
    // allowed.

    const allow = [];
    const deny = [];
    /** HostUtil::parseAlias: a plain URI becomes the regex of its host name, a regex stays one, an invalid one is empty. */
    function parseAlias(aliasPattern) {
        try {
            new RegExp(aliasPattern);
        } catch {
            return '';
        }
        // check if it is plain uri, then convert to a strict regex for this uri if needed
        // Must be a full match.
        const match =
            /^(https?:\/\/)?(?<hostname>([a-z0-9\-]+)(\.[a-z0-9\-]+)+)(:[0-9]{1,5})?(\/[a-z0-9\-&?_]*)*$/i.exec(
                aliasPattern,
            );
        if (match) {
            // make the hostname a regex matching itself
            return match.groups.hostname.replaceAll('.', '\\.');
        }
        // this is a regex
        return aliasPattern;
    }

    for (const entry of (process.env.WOPI_HOSTS ?? '')
        .split(',')
        .map((e) => e.trim())
        .filter(Boolean)) {
        const denied = entry.startsWith('!');
        const alias = parseAlias(denied ? entry.slice(1) : entry);
        if (!alias) continue;
        (denied ? deny : allow).push(new RegExp(`^(?:${alias})$`, 'i'));
    }

    let firstHost = '';
    const isWopiHostsEmpty = () => allow.length === 0 && deny.length === 0;

    /** RegexListMatcher: allowed by a pattern and denied by none. */
    const allowedWopiHost = (host) => allow.some((re) => re.test(host)) && !deny.some((re) => re.test(host));

    const isLoopback = (address) => address === '::1' || address.startsWith('127.');

    async function isLocalhost(host) {
        if (host === 'localhost' || (net.isIP(host) && isLoopback(host))) {
            return true;
        }
        try {
            return (await dns.lookup(host, {all: true})).some(({address}) => isLoopback(address));
        } catch {
            return false;
        }
    }

    /** Whether the WOPI host of this URI is one this app may talk to: StorageType::Wopi, else Unauthorized. */
    async function validate(uri) {
        const host = uri.hostname;
        if (isWopiHostsEmpty() && !firstHost) firstHost = host;
        if (isWopiHostsEmpty() ? host === firstHost : allowedWopiHost(host)) {
            return true;
        }
        if (await isLocalhost(host)) return true;
        // check if the IP address is in the list of allowed hosts
        try {
            return (await dns.lookup(host, {all: true})).some(({address}) => allowedWopiHost(address));
        } catch {
            return false;
        }
    }

    return {validate, parseAlias};
})();
const storage_ = (() => {
    // The calls a WOPI client makes to its host, from wsd/wopi/{StorageConnectionManager,CheckFileInfo,WopiStorage}.cpp
    // and wsd/Storage.cpp of Collabora Online: CheckFileInfo, GetFile, Lock/Unlock, PutFile, PutRelativeFile and
    // RenameFile. Every call carries the session's Authorization twice -- as the access_token of the URL
    // (authorizeURI) and as "Authorization: Bearer" (authorizeRequest) -- and the proof headers.

    const {Authorization} = authorization_;
    const {getProofHeaders} = proof_;

    const HTTP_REDIRECTION_LIMIT = 21;
    const AGENT = 'COOLWSD HTTP Agent app-store';
    const SERVER_ID = crypto.randomBytes(8).toString('hex').slice(0, 8);
    const REDIRECTS = new Set([301, 302, 307, 308]);

    /** The result of a call to the host: Collabora's UploadResult and LockUpdateResult statuses. */
    const Result = {
        OK: 'OK',
        FAILED: 'FAILED',
        UNAUTHORIZED: 'UNAUTHORIZED',
        TOO_LARGE: 'TOO_LARGE',
        CONFLICT: 'CONFLICT',
    };

    // The ms-wopi specs recognize 401 and 404 for invalid token and file unknown/user unauthorized, respectively.
    // We also handle 403 that some implementations use.
    const isUnauthorized = (status) => status === 401 || status === 403 || status === 404;

    /** StorageConnectionManager::createHttpRequest: the common headers of every call. */
    function createHttpRequest(uri, auth, headers = {}) {
        const request = {'User-Agent': AGENT};
        auth.authorizeRequest(request);
        const token = uri.searchParams.get('access_token');
        if (token !== null) {
            Object.assign(request, getProofHeaders(token, uri.toString()));
        }
        // Helps wrt. debugging cluster cases from the logs
        request['X-COOL-WOPI-ServerId'] = SERVER_ID;
        return {...request, ...headers};
    }

    async function send(uri, auth, {method = 'GET', headers, body} = {}) {
        // Every call carries the token the Authorization holds, as the access_token of its URL.
        const authorized = new URL(uri);
        auth.authorizeURI(authorized);
        return fetch(authorized, {
            method,
            headers: createHttpRequest(authorized, auth, headers),
            body,
            redirect: 'manual',
        });
    }

    /** The URI Collabora's client puts the document at: the WOPISrc with the launch's parameters. */
    function documentUri(wopiSrc, {accessToken, accessTokenTtl, noAuthHeader, accessHeader, permission}) {
        const uri = new URL(wopiSrc);
        // browser/src/main.js: the token and its ttl (and no_auth_header), or else the access_header, or nothing.
        // The values are encoded once more than a plain query has them, as Authorization::create decodes them once more.
        if (accessToken) {
            uri.searchParams.append('access_token', encodeURIComponent(accessToken));
            uri.searchParams.append('access_token_ttl', accessTokenTtl);
            if (noAuthHeader === '1' || noAuthHeader === 'true') {
                uri.searchParams.append('no_auth_header', noAuthHeader);
            }
        } else if (accessHeader) {
            uri.searchParams.append('access_header', encodeURIComponent(accessHeader));
        }
        if (permission) uri.searchParams.append('permission', permission);
        return uri;
    }

    /** RequestDetails::sanitizeURI of a redirect: the access_token was encoded for embedding, decode it. */
    function sanitize(location, base) {
        const uri = new URL(location, base);
        const token = uri.searchParams.get('access_token');
        if (token !== null) {
            uri.searchParams.set('access_token', decodeURIComponent(token));
        }
        return uri;
    }

    /**
     * CheckFileInfo::checkFileInfo. A redirect is followed with the authorization of the URI it leads to. 401, 403 and
     * 404 are Unauthorized; any other failure, or a body that is no JSON with a BaseFileName, is Fail.
     */
    async function checkFileInfo(uri, auth = Authorization.create(uri), redirectLimit = HTTP_REDIRECTION_LIMIT) {
        const res = await send(uri, auth);
        if (REDIRECTS.has(res.status) && redirectLimit !== 0) {
            // The document is now at the URI it was redirected to, with the authorization of that URI.
            const redirected = sanitize(res.headers.get('location'), uri);
            return checkFileInfo(redirected, Authorization.create(redirected), redirectLimit - 1);
        }
        const text = await res.text();
        if (res.status !== 200) {
            return {
                state: isUnauthorized(res.status) ? 'Unauthorized' : 'Fail',
                status: res.status,
                body: text,
                uri,
                auth,
            };
        }
        let info;
        try {
            info = JSON.parse(text);
        } catch {
            return {state: 'Fail', status: res.status, body: text};
        }
        const name = info?.BaseFileName;
        if (
            typeof info !== 'object' ||
            info === null ||
            typeof name !== 'string' ||
            name === '' ||
            name.includes('/')
        ) {
            return {state: 'Fail', status: res.status, body: text};
        }
        return {state: 'Pass', info, uri, auth};
    }

    /** WopiStorage::downloadDocument: the redirect is followed with the same authorization. */
    async function downloadDocument(uri, auth, redirectLimit = HTTP_REDIRECTION_LIMIT) {
        const res = await send(uri, auth);
        if (res.status === 200) return Buffer.from(await res.arrayBuffer());
        if (REDIRECTS.has(res.status)) {
            if (redirectLimit) {
                return downloadDocument(new URL(res.headers.get('location')), auth, redirectLimit - 1);
            }
            throw new Error('WOPI::GetFile failed: redirected too many times');
        }
        throw new Error(`WOPI::GetFile failed: ${res.status} ${await res.text()}`);
    }

    /** WopiStorage::downloadStorageFileToLocal: the FileUrl if the host gave one, else <WOPISrc>/contents. */
    async function getFile(session) {
        const {fileUrl} = session.fileInfo;
        if (fileUrl) {
            try {
                return await downloadDocument(new URL(fileUrl), session.auth);
            } catch (e) {
                console.error(
                    `Could not download document from WOPI FileUrl. Will use default URL. Error: ${e.message}`,
                );
            }
        }
        const uri = new URL(session.uri);
        uri.pathname += '/contents';
        session.auth.authorizeURI(uri);
        return downloadDocument(uri, session.auth);
    }

    /** WopiStorage::updateLockState: LOCK also refreshes, with the same token. */
    async function updateLockState(session, lock) {
        const uri = new URL(session.uri);
        session.auth.authorizeURI(uri);
        const res = await send(uri, session.auth, {
            method: 'POST',
            headers: {'X-WOPI-Override': lock, 'X-WOPI-Lock': session.lock.token},
        });
        if (res.status === 200) return {status: Result.OK};
        const reason = res.headers.get('X-WOPI-LockFailureReason') ?? '';
        return {
            status: isUnauthorized(res.status) ? Result.UNAUTHORIZED : Result.FAILED,
            reason,
        };
    }

    /** WopiStorage::uploadLocalFileToStorageAsync and handleUploadToStorageResponse: PutFile, PutRelativeFile or RenameFile. */
    async function upload(
        session,
        {content, saveAs = '', rename = '', autosave, exitSave, modifiedByUser, extendedData},
    ) {
        const isSaveAs = Boolean(saveAs);
        const isRename = Boolean(rename);
        const uri = new URL(session.uri);
        if (!isSaveAs && !isRename) uri.pathname += '/contents';
        session.auth.authorizeURI(uri);

        const headers = {};
        // must include this header except for SaveAs
        if (!isSaveAs && session.lock.supportsLocks) {
            headers['X-WOPI-Lock'] = session.lock.token;
        }
        if (!isSaveAs && !isRename) {
            // normal save
            headers['X-WOPI-Override'] = 'PUT';
            headers['X-COOL-WOPI-IsModifiedByUser'] = modifiedByUser ? 'true' : 'false';
            headers['X-COOL-WOPI-IsAutosave'] = autosave ? 'true' : 'false';
            headers['X-COOL-WOPI-IsExitSave'] = exitSave ? 'true' : 'false';
            if (extendedData) headers['X-COOL-WOPI-ExtendedData'] = extendedData;
            // Request WOPI host to not overwrite if timestamps mismatch
            if (session.lastModified) {
                headers['X-COOL-WOPI-Timestamp'] = session.lastModified;
            }
        } else if (isRename) {
            headers['X-WOPI-Override'] = 'RENAME_FILE';
            headers['X-WOPI-RequestedName'] = utf7(rename);
        } else {
            headers['X-WOPI-Override'] = 'PUT_RELATIVE';
            headers['X-WOPI-Size'] = String(content.length);
            headers['X-WOPI-SuggestedTarget'] = utf7(saveAs);
        }
        headers['Content-Type'] = 'application/octet-stream';

        let res;
        try {
            res = await send(uri, session.auth, {
                method: 'POST',
                headers,
                body: content,
            });
        } catch (e) {
            return {status: Result.FAILED, body: String(e)};
        }
        const text = await res.text();
        if (res.status === 200) {
            let json;
            try {
                json = JSON.parse(text);
            } catch {
                console.warn(
                    'Invalid or missing JSON in HTTP_OK response. Expected json object with a LastModifiedTime value',
                );
            }
            if (json) {
                // Only the document itself has the time: a copy or a new name leaves the one of the session as it is.
                if (!isSaveAs && !isRename) {
                    session.lastModified = json.LastModifiedTime ?? '';
                }
                return {
                    status: Result.OK,
                    lastModified: session.lastModified,
                    name: json.Name,
                    url: json.Url,
                };
            }
            return {status: Result.OK};
        }
        if (res.status === 413) return {status: Result.TOO_LARGE, body: text};
        if (isUnauthorized(res.status)) {
            return {status: Result.UNAUTHORIZED, body: text};
        }
        if (res.status === 409) return {status: Result.CONFLICT, body: text};
        return {status: Result.FAILED, body: text};
    }

    // X-WOPI-SuggestedTarget and X-WOPI-RequestedName are UTF-7, as iconv("UTF-8", "UTF-7") writes it: letters, digits and
    // '(),-./:? and white space as they are, the rest as modified base64 of UTF-16BE, closed by '-' unless a character that
    // cannot be base64 follows.
    function utf7(str) {
        const direct = /^[A-Za-z0-9'(),\-./:? \t\r\n]$/;
        const base64 = /^[A-Za-z0-9+/-]$/;
        let out = '';
        let run = '';
        const flush = (next) => {
            if (!run) return;
            const buf = Buffer.alloc(run.length * 2);
            for (let i = 0; i < run.length; i++) {
                buf.writeUInt16BE(run.charCodeAt(i), i * 2);
            }
            out += '+' + buf.toString('base64').replace(/=+$/, '');
            if (next === undefined || base64.test(next)) out += '-';
            run = '';
        };
        for (const ch of str) {
            if (direct.test(ch)) {
                flush(ch);
                out += ch;
            } else if (ch === '+' && !run) {
                out += '+-';
            } else run += ch;
        }
        flush(undefined);
        return out;
    }

    return {
        Result,
        documentUri,
        checkFileInfo,
        getFile,
        updateLockState,
        upload,
        utf7,
    };
})();
const session_ = (() => {
    // What the host handed over for one launch, kept here and given to the route that is the app. Collabora keeps this
    // in its ClientSession and DocumentBroker; its page carries only the token, which the browser connects back with.
    // An Expo Router page cannot be templated, so the launch's redirect carries an id that only it knows.

    const {Authorization} = authorization_;

    const SESSION_TTL = 24 * 60 * 60 * 1000;
    const SESSIONS = new Map();

    // storage.wopi.access_token.refresh_timeout_secs, and DocumentBroker's cap on refreshes per upload.
    const REFRESH_TIMEOUT = Number(process.env.WOPI_TOKEN_REFRESH_TIMEOUT_SECS ?? '60') * 1000;
    const MAX_TOKEN_REFRESH_ATTEMPTS = 3;
    // storage.wopi.locking.refresh: how often, in seconds, the lock of a document is refreshed (0: never).
    const LOCK_REFRESH_SECS = Number(process.env.WOPI_LOCKING_REFRESH ?? '900');

    /** LockContext: the lock token of the document, "cool-lock" and eight hex digits, once the host supports locks. */
    function lockContext(supportsLocks) {
        return {
            supportsLocks,
            token: supportsLocks ? `cool-lock${crypto.randomBytes(8).toString('hex').slice(0, 8)}` : '',
            locked: false,
        };
    }

    function createSession(data) {
        const now = Date.now();
        for (const [id, session] of SESSIONS) {
            if (now - session.at > SESSION_TTL) SESSIONS.delete(id);
        }
        const id = crypto.randomUUID();
        const session = {
            id,
            at: now,
            auth: new Authorization(),
            lock: lockContext(false),
            lastModified: '',
            lastUploadSuccessful: true,
            tokenRefreshAttempts: 0,
            ...data,
        };
        SESSIONS.set(id, session);
        return session;
    }

    const getSession = (id) => SESSIONS.get(id);
    const removeSession = (id) => {
        clearTimeout(SESSIONS.get(id)?.lockTimer);
        clearTimeout(SESSIONS.get(id)?.refreshTimer);
        return SESSIONS.delete(id);
    };

    return {
        createSession,
        getSession,
        removeSession,
        lockContext,
        REFRESH_TIMEOUT,
        MAX_TOKEN_REFRESH_ATTEMPTS,
        LOCK_REFRESH_SECS,
    };
})();
const launch_ = (() => {
    // The launch of an app, from wsd/FileServer.cpp (UserRequestVars, preprocessFile), RequestVettingStation and
    // DocumentBroker of Collabora Online: the host POSTs a form to the app's endpoint (WOPISrc and lang in the query
    // string) carrying access_token, access_token_ttl, ui_defaults, css_variables and optionally postmessage_origin /
    // permission / no_auth_header / access_header. The host is checked against the allowed ones, CheckFileInfo says
    // whether the token is good, an editing session locks the document, and the file is downloaded.

    const hosts = hosts_;
    const storage = storage_;
    const {Authorization} = authorization_;
    const {createSession, lockContext} = session_;

    const BASE = process.env.BASE_URL ?? `http://127.0.0.1:${process.env.PORT ?? '8081'}`;

    /** A boolean of CheckFileInfo as Poco reads it: true or "true" (any case) or 1, false for the others, `fallback` if absent. */
    const flag = (value, fallback = false) => {
        if (value === undefined || value === null) return fallback;
        if (typeof value === 'string') {
            return ['true', '1'].includes(value.trim().toLowerCase());
        }
        return Boolean(value);
    };

    /** StringVector::tokenize: the non-empty tokens between the delimiters, without the spaces around them. */
    const tokenize = (str, delimiter) =>
        str
            .split(delimiter)
            .map((token) => token.trim())
            .filter(Boolean);

    /** FileServerRequestHandler::uiDefaultsToJSON: the ui_defaults of the form (`UIMode=classic;TextRuler=false`) as JSON. */
    function uiDefaultsToJSON(uiDefaults) {
        const json = {};
        const text = {};
        const spreadsheet = {};
        const presentation = {};
        const drawing = {};
        let uiMode = '';
        let uiTheme = 'light';
        let savedUIState = 'true';
        for (const token of tokenize(uiDefaults, ';')) {
            const keyValue = tokenize(token, '=');
            let currentDef;
            let key = '';

            // detect the UIMode or component
            if (keyValue[0] === 'UIMode') {
                if (keyValue[1] === 'compact' || keyValue[1] === 'classic') {
                    json.uiMode = 'classic';
                    uiMode = 'classic';
                } else if (keyValue[1] === 'tabbed' || keyValue[1] === 'notebookbar') {
                    json.uiMode = 'notebookbar';
                    uiMode = 'notebookbar';
                } else console.error(`unknown UIMode value ${keyValue[1]}`);
                continue;
            }

            // detect the UITheme default, light or dark
            if (keyValue[0] === 'UITheme') {
                json.darkTheme = keyValue[1] === 'dark' ? 'true' : 'false';
                uiTheme = keyValue[1] ?? '';
                continue;
            }
            if (keyValue[0] === 'SavedUIState') {
                if (keyValue[1] === 'false') savedUIState = 'false';
                else {
                    if (keyValue[1] !== 'true') {
                        console.error(`unknown SavedUIState value ${keyValue[1]}`);
                    }
                    savedUIState = 'true';
                }
            }
            if (keyValue[0] === 'SaveAsMode') {
                if (keyValue[1] === 'group') json.saveAsMode = 'group';
                continue;
            }
            if (keyValue[0] === 'TouchscreenHint') {
                json.touchscreenHint = keyValue[1];
                continue;
            }
            if (keyValue[0] === 'OnscreenKeyboardHint') {
                json.onscreenKeyboardHint = keyValue[1];
                continue;
            }
            if (keyValue[0]?.startsWith('Text')) {
                currentDef = text;
                key = keyValue[0].slice(4);
            } else if (keyValue[0]?.startsWith('Spreadsheet')) {
                currentDef = spreadsheet;
                key = keyValue[0].slice(11);
            } else if (keyValue[0]?.startsWith('Presentation')) {
                currentDef = presentation;
                key = keyValue[0].slice(12);
            } else if (keyValue[0]?.startsWith('Drawing')) {
                currentDef = drawing;
                key = keyValue[0].slice(7);
            } else {
                console.error(`unknown UI default's component ${keyValue[0]}`);
                continue;
            }

            // detect the actual UI widget we want to hide or show
            if (key === 'Ruler' || key === 'Sidebar' || key === 'Statusbar' || key === 'Toolbar') {
                currentDef[`Show${key}`] = ['false', 'False', '0'].includes(keyValue[1]) ? 'false' : 'true';
            } else {
                console.error(`unknown UI default ${keyValue[0]}`);
            }
        }

        if (Object.keys(text).length) json.text = text;
        if (Object.keys(spreadsheet).length) json.spreadsheet = spreadsheet;
        if (Object.keys(presentation).length) json.presentation = presentation;
        if (Object.keys(drawing).length) json.drawing = drawing;

        // Poco's JSON objects keep their keys sorted.
        const sorted = (value) =>
            value && typeof value === 'object'
                ? Object.fromEntries(
                      Object.keys(value)
                          .sort()
                          .map((k) => [k, sorted(value[k])]),
                  )
                : value;
        return {
            json: JSON.stringify(sorted(json)),
            uiMode,
            uiTheme,
            savedUIState,
        };
    }

    const FORBIDDEN_CSS = '<>{}&|\\"^`\'$[]';

    /** FileServerRequestHandler::cssVarsToStyle: css_variables of the form (`--co-a=#123;--co-b=15px`) as the base64 of a :root rule. */
    function cssVarsToStyle(cssVars) {
        let style = ':root {';
        for (const param of tokenize(cssVars, ';')) {
            const keyValue = tokenize(param, '=');
            if (keyValue.length < 2) {
                console.error(
                    `Skipping the token [${param}] since it ${param.endsWith('=') ? 'is empty' : "does not have '='"}`,
                );
                continue;
            }
            if (keyValue.length > 2) {
                console.error(`Skipping the token [${param}] since it has more than one '=' pair`);
                continue;
            }
            if ([...param].some((c) => c < ' ' || c >= '\x7f' || FORBIDDEN_CSS.includes(c))) {
                console.warn(`Skipping the token [${param}] since it contains forbidden characters`);
                continue;
            }
            style += `${keyValue[0]}:${keyValue[1]};`;
        }
        return Buffer.from(`${style}}`).toString('base64');
    }

    /** UserRequestVars: the fields of the form. access_token_ttl is milliseconds since the epoch, 0 without expiry. */
    function userRequestVars(form) {
        const accessToken = form.get('access_token') ?? '';
        const ttl = Number.parseInt(form.get('access_token_ttl') ?? '', 10);
        return {
            accessToken,
            accessTokenTtl: String(accessToken && ttl > 0 ? ttl : 0),
            noAuthHeader: form.get('no_auth_header') ?? '',
            accessHeader: form.get('access_header') ?? '',
            uiDefaults: form.get('ui_defaults') ?? '',
            cssVariables: form.get('css_variables') ?? '',
            postMessageOrigin: form.get('postmessage_origin') ?? '',
            permission: form.get('permission') ?? '',
        };
    }

    /** The frame ancestors of the app's page: this host and the WOPI host, who may embed it (CSP and the origin check). */
    function frameAncestors(wopiHost) {
        const uriHost = new URL(BASE).hostname;
        let ancestors = ` ${uriHost}:*`;
        if (wopiHost !== uriHost) ancestors += ` ${wopiHost}:*`;
        return ancestors;
    }

    class Refused extends Error {
        constructor(status, message) {
            super(message);
            this.status = status;
        }
    }

    /** Everything that ends a launch before there is a session: Unauthorized (401), or the host failing (502). */
    async function vet(wopiSrc, urv, regularApp) {
        let src;
        try {
            src = new URL(wopiSrc);
        } catch {
            throw new Refused(401, 'Not authorized: no WOPISrc. Open this file from the host app.');
        }
        if (!(await hosts.validate(src))) {
            throw new Refused(401, 'Not authorized: the WOPI host is not allowed.');
        }
        const first = storage.documentUri(wopiSrc, urv);
        const check = await storage.checkFileInfo(first);
        // After a redirect the document is at another URI, and the token is the one of that URI.
        const {uri, auth} = check;

        if (regularApp) {
            // A regular app has no file: the token has none behind it, so a token the host accepts answers "no such file".
            if (check.status === 401 || check.status === 403) {
                throw new Refused(401, `Not authorized: the host refused the access token (${check.status}).`);
            }
            if (check.status !== 404 && check.state !== 'Pass') {
                throw new Refused(502, `The host could not check the access token: ${check.status}.`);
            }
            return {uri, auth, src};
        }
        if (check.state === 'Unauthorized') {
            throw new Refused(401, `Not authorized: the host refused the access token (${check.status}).`);
        }
        if (check.state !== 'Pass') {
            throw new Refused(502, `CheckFileInfo failed: ${check.status} ${String(check.body).slice(0, 300)}`);
        }
        return {uri, auth, src, info: check.info};
    }

    /** The session of a launch, or the reason there is none. `app` is the app's entry of the host's config. */
    async function launch(app, wopiSrc, form) {
        const urv = userRequestVars(form);
        const regularApp = !app.extensions.length;
        const {uri, auth, src, info} = await vet(wopiSrc, urv, regularApp);
        const ancestors = frameAncestors(src.hostname);

        if (regularApp) {
            return createSession({
                appName: app.name,
                uri,
                auth,
                frameAncestors: ancestors,
                view: {
                    appName: app.name,
                    token: urv.accessToken,
                    tokenTtl: Number(urv.accessTokenTtl),
                    frameAncestors: ancestors,
                },
            });
        }

        // The session is read-only for permission=readonly, or a host that says UserCanWrite=false.
        let writable = flag(info.UserCanWrite) && urv.permission !== 'readonly';
        const lock = lockContext(flag(info.SupportsLocks));
        const session = {
            appName: app.name,
            uri,
            auth,
            lock,
            fileInfo: {fileUrl: info.FileUrl ?? ''},
            lastModified: info.LastModifiedTime ?? '',
        };

        // Lock before downloading, and only an editing session locks. If the host refuses, the document opens read-only.
        let lockFailure = '';
        if (writable && lock.supportsLocks) {
            const result = await storage.updateLockState(session, 'LOCK');
            if (result.status === storage.Result.OK) lock.locked = true;
            else {
                writable = false;
                lockFailure = result.reason || `lock failed`;
                if (result.status === storage.Result.UNAUTHORIZED) auth.expire();
            }
        }

        let content;
        try {
            content = await storage.getFile(session);
        } catch (e) {
            if (lock.locked) {
                await storage.updateLockState(session, 'UNLOCK').catch(() => {});
            }
            throw new Refused(502, `GetFile failed: ${e.message.slice(0, 300)}`);
        }

        return createSession({
            ...session,
            writable,
            lockFailure,
            frameAncestors: ancestors,
            view: {
                appName: app.name,
                encoding: 'base64',
                lang: form.get('lang') ?? 'en',
                fileName: info.BaseFileName ?? '',
                breadcrumbName: info.BreadcrumbDocName ?? info.BaseFileName ?? '',
                writable,
                lockFailure,
                content: content.toString('base64'),
                token: urv.accessToken,
                tokenTtl: Number(urv.accessTokenTtl),
                uiDefaults: urv.uiDefaults,
                cssVariables: urv.cssVariables,
                // As FileServer's preprocessFile embeds them in the page.
                ...(({json, uiMode, uiTheme, savedUIState}) => ({
                    uiDefaultsJson: json,
                    uiMode,
                    uiTheme,
                    savedUIState,
                }))(uiDefaultsToJSON(urv.uiDefaults)),
                cssStyle: cssVarsToStyle(urv.cssVariables),
                frameAncestors: ancestors,
                // Collabora's page starts at the form's value (or "*"), and CheckFileInfo's PostMessageOrigin replaces it.
                postMessageOrigin: info.PostMessageOrigin || urv.postMessageOrigin || '*',
                info: {
                    userCanNotWriteRelative: flag(info.UserCanNotWriteRelative, true),
                    supportsUpdate: flag(info.SupportsUpdate, true),
                    supportsRename: flag(info.SupportsRename),
                    userCanRename: flag(info.UserCanRename),
                    hideSaveOption: flag(info.HideSaveOption),
                    hidePrintOption: flag(info.HidePrintOption) || flag(info.DisablePrint),
                    hideExportOption: flag(info.HideExportOption),
                    disableCopy: flag(info.DisableCopy),
                    userFriendlyName: info.UserFriendlyName ?? '',
                    userId: info.UserId ?? '',
                    isAnonymousUser: flag(info.IsAnonymousUser),
                },
            },
        });
    }

    return {launch, Refused, uiDefaultsToJSON, cssVarsToStyle, tokenize};
})();
const operations_ = (() => {
    // What the app's page asks of its session once it is open, from wsd/DocumentBroker.cpp and ClientSession.cpp of
    // Collabora Online. The page never names the host or hands over a token: it names its session, and the call goes
    // to the WOPISrc of the launch with the session's own authorization.

    const storage = storage_;
    const {Authorization} = authorization_;
    const {removeSession, REFRESH_TIMEOUT, MAX_TOKEN_REFRESH_ATTEMPTS, LOCK_REFRESH_SECS} = session_;

    const {Result} = storage;
    const bytes = (d) => Buffer.from(d.content ?? '', d.encoding === 'base64' ? 'base64' : 'utf8');

    /** DocumentBroker::handleLockResult. */
    function handleLockResult(session, lock, result) {
        if (result.status === Result.OK) {
            session.lock.locked = lock === 'LOCK';
            return {ok: true, writable: session.writable};
        }
        if (result.status === Result.UNAUTHORIZED) {
            // Invalid or expired access token: this session will now be read-only.
            session.auth.expire();
            if (lock === 'LOCK') session.writable = false; // If we can't unlock, we don't want to set the document to read-only mode.
        }
        return {
            ok: false,
            reason: result.reason ?? '',
            writable: session.writable,
        };
    }

    /** DocumentBroker::refreshLock, when LockContext::needsRefresh: LOCK again with the same token, until one fails. */
    function scheduleLockRefresh(session) {
        clearTimeout(session.lockTimer);
        if (!session.lock.supportsLocks || !session.lock.locked || LOCK_REFRESH_SECS <= 0) return;
        session.lockTimer = setTimeout(async () => {
            if (!session.writable || !session.auth.isValid()) {
                return scheduleLockRefresh(session); // bumpTimer
            }
            const result = await updateLock(session, 'LOCK');
            // A lock that could not be refreshed is no longer held, and is not refreshed again.
            if (!result.ok) session.lock.locked = false;
            scheduleLockRefresh(session);
        }, LOCK_REFRESH_SECS * 1000);
        session.lockTimer.unref?.();
    }

    /** DocumentBroker::updateStorageLockState: LOCK again refreshes the lock. */
    async function updateLock(session, lock) {
        if (!session.auth.isValid()) {
            return {ok: false, reason: 'Expired authorization token'};
        }
        if (lock === 'LOCK' && !session.writable) {
            return {ok: false, reason: 'Readonly session'};
        }
        return handleLockResult(session, lock, await storage.updateLockState(session, lock));
    }

    /** DocumentBroker's handling of a PutFile: a refused token is refreshed up to three times, then the session loses it. */
    async function save(session, d) {
        const {auth} = session;
        // A read-only session (permission, a host that says UserCanWrite=false, or a lock that was refused) never uploads.
        if (!session.writable) {
            return {ok: false, kind: 'readonly', reason: 'Document is read-only'};
        }
        if (auth.isTokenRefreshTimedOut()) {
            auth.expire();
            return {
                ok: false,
                kind: 'saveunauthorized',
                reason: 'Invalid or expired access token',
            };
        }
        if (auth.isRefreshingToken()) {
            return {
                ok: false,
                kind: 'refreshing',
                reason: 'Waiting for the access token to be refreshed',
            };
        }
        if (!auth.isValid()) {
            return {
                ok: false,
                kind: 'saveunauthorized',
                reason: 'Invalid or expired access token',
            };
        }

        const result = await storage.upload(session, {...d, content: bytes(d)});
        session.lastUploadSuccessful = result.status === Result.OK;
        if (result.status === Result.OK) {
            session.tokenRefreshAttempts = 0;
            if (d.unlockAfter) await close(session);
            return {ok: true, lastModified: result.lastModified ?? ''};
        }
        if (result.status === Result.UNAUTHORIZED) {
            if (session.tokenRefreshAttempts < MAX_TOKEN_REFRESH_ATTEMPTS) {
                // Ask the host for a fresh token before giving up.
                session.tokenRefreshAttempts++;
                auth.startTokenRefresh(REFRESH_TIMEOUT);
                // The poll loop of DocumentBroker: isTokenRefreshTimedOut() expires the authorization, and saves are refused.
                clearTimeout(session.refreshTimer);
                session.refreshTimer = setTimeout(() => {
                    if (auth.isTokenRefreshTimedOut()) auth.expire();
                }, REFRESH_TIMEOUT);
                session.refreshTimer.unref?.();
                return {
                    ok: false,
                    kind: 'tokenexpired',
                    reason: 'Invalid or expired access token',
                };
            }
            auth.expire();
            return {
                ok: false,
                kind: 'saveunauthorized',
                reason: 'Invalid or expired access token',
            };
        }
        const reason = String(result.body ?? '').slice(0, 300);
        if (result.status === Result.TOO_LARGE) {
            // The document cannot be stored: every session goes read-only, error: cmd=storage kind=savetoolarge.
            session.writable = false;
            return {
                ok: false,
                kind: 'savetoolarge',
                status: 413,
                reason: 'Document is too large to be stored',
            };
        }
        if (result.status === Result.CONFLICT) {
            // COOLStatusCode 1010 (DOC_CHANGED): the document changed in storage, error: cmd=storage kind=documentconflict.
            let code = 0;
            try {
                code = JSON.parse(result.body).COOLStatusCode;
            } catch {}
            return {
                ok: false,
                kind: code === 1010 ? 'documentconflict' : 'conflict',
                status: 409,
                reason: code === 1010 ? 'Conflict: Document changed in storage' : reason,
            };
        }
        // FAILED: re-sync the timestamp of the file with the host (DocumentBroker's SyncFileTimestamp), so a retry is not a conflict.
        try {
            const check = await storage.checkFileInfo(session.uri, session.auth);
            if (check.state === 'Pass' && check.info?.LastModifiedTime) {
                session.lastModified = check.info.LastModifiedTime;
            }
        } catch {} // the host is not reachable either
        return {ok: false, kind: 'savefailed', status: 0, reason};
    }

    /** The session ends: the document is unlocked, as when the last session of a DocumentBroker is removed. */
    async function close(session) {
        if (session.lock.locked) await updateLock(session, 'UNLOCK');
        removeSession(session.id);
        return {ok: true};
    }

    /** RenameFile: the host answers with the name it gave. */
    async function rename(session, d) {
        const result = await storage.upload(session, {
            content: Buffer.alloc(0),
            rename: d.filename,
        });
        if (result.status !== Result.OK) {
            return {ok: false, reason: String(result.body ?? '').slice(0, 300)};
        }
        return {ok: true, Name: result.name};
    }

    /** PutRelativeFile, "suggested" flavour: the host picks a free name. */
    async function saveAs(session, d) {
        const result = await storage.upload(session, {
            content: bytes(d),
            saveAs: d.filename,
        });
        if (result.status !== Result.OK) {
            return {ok: false, reason: String(result.body ?? '').slice(0, 300)};
        }
        return {ok: true, Name: result.name, Url: result.url};
    }

    /** ClientSession's resetaccesstoken <token> [<expiryEpoch>], and the retry of the upload that was waiting for it. */
    function resetToken(session, d) {
        const rawExpiryEpoch = Number.parseInt(d.ttl ?? '0', 10) || 0;
        session.auth.resetAccessToken(d.token, Authorization.adjustExpiryEpoch(rawExpiryEpoch));
        clearTimeout(session.refreshTimer);
        return {ok: true, retry: !session.lastUploadSuccessful};
    }

    const OPERATIONS = {
        lock: (session) => updateLock(session, 'LOCK'),
        unlock: (session) => updateLock(session, 'UNLOCK'),
        save,
        saveas: saveAs,
        rename,
        token: resetToken,
        close,
    };

    return {OPERATIONS, scheduleLockRefresh};
})();
// A WOPI client host, as Collabora is one: it publishes a discovery document, OpenCloud's collaboration service
// launches into an app's endpoint, and it talks back over WOPI. Every app of the host is declared in
// public/config.json and is a route of the Expo Router project (src/app). An app that declares extensions is a file
// editor and is given the file; one that declares none is a regular app and is given the token.
//
// A Deno + Expo project: metro.config.js IS the server. `deno task serve` runs Expo, whose Metro bundles the routes,
// and `middleware` below adds the WOPI routes in front of Metro's own middleware.

const {getProofKeyAttributes} = proof_;
const {getSession} = session_;
const {launch, Refused} = launch_;
const {OPERATIONS} = operations_;

const PORT = Number(process.env.PORT ?? '8081');
const BASE = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

// The apps this host serves, as Collabora serves writer, calc and impress from one host. The declaration is
// public/config.json -- a public file, served as it is -- and the discovery document and the endpoints (`/<id>`)
// follow from it.
const CONFIG = fs.readFileSync(path.join(__dirname, '../public/config.json'), 'utf8');
const APPS = JSON.parse(CONFIG).apps.map(({appInfo}) => ({
    id: appInfo.id,
    name: appInfo.name,
    extensions: (appInfo.extensions ?? []).map((claim) => claim.extension),
}));
const appFor = (pathname) => APPS.find((app) => pathname === `/${app.id}`);

// Same shape as Collabora's own /hosting/discovery: one default `edit` action per extension, and the proof-key.
function discovery() {
    const apps = APPS.map((app) => {
        // An app with no file is listed where a file type would be, under its own id, so the collaboration service
        // finds its endpoint the way it finds a file's.
        const actions = (app.extensions.length ? app.extensions : [app.id])
            .map((ext) => `        <action default="true" ext="${ext}" name="edit" urlsrc="${BASE}/${app.id}?"/>`)
            .join('\n');
        return `    <app name="${app.name}" favIconUrl="${BASE}/icon.png">\n${actions}\n    </app>`;
    }).join('\n');
    const attributes = Object.entries(getProofKeyAttributes())
        .map(([name, value]) => `${name}="${value}"`)
        .join(' ');
    const proofKey = attributes ? `\n  <proof-key ${attributes}/>` : '';
    return `<?xml version="1.0" encoding="utf-8"?>
<wopi-discovery>
  <net-zone name="external-https">
${apps}
  </net-zone>${proofKey}
</wopi-discovery>`;
}

function reply(res, code, body, ctype = 'text/plain', extra = {}) {
    const buf = typeof body === 'string' ? Buffer.from(body) : body;
    res.writeHead(code, {
        'Content-Type': ctype,
        'Content-Length': buf.length,
        ...extra,
    });
    res.end(buf);
}

const json = (res, obj) =>
    reply(res, 200, JSON.stringify(obj), 'application/json', {
        'cache-control': 'no-store',
    });

function readBody(req) {
    return new Promise((resolve) => {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
}

/** The form of a launch: the query string, then the posted fields (urlencoded, or JSON from a client that is not a browser). */
async function readForm(req, url) {
    const form = new URLSearchParams(url.search);
    const body = await readBody(req);
    const posted = (req.headers['content-type'] ?? '').includes('json')
        ? new URLSearchParams(Object.entries(JSON.parse(body || '{}')).map(([k, v]) => [k, String(v)]))
        : new URLSearchParams(body);
    for (const [k, v] of posted) form.set(k, v);
    return form;
}

/** The headers of an app's page, from preprocessFile: who may embed it, and nothing leaks through the referrer. */
function pageHeaders(res, session) {
    res.setHeader('Content-Security-Policy', `frame-ancestors${session.frameAncestors}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'no-referrer');
}

async function openApp(res, app, url, form) {
    const session = await launch(app, url.searchParams.get('WOPISrc') ?? '', form).catch((e) => {
        if (e instanceof Refused) return e;
        throw e;
    });
    if (session instanceof Refused) {
        return reply(res, session.status, session.message);
    }
    operations_.scheduleLockRefresh(session);
    res.writeHead(303, {
        location: `/${app.id}?s=${session.id}`,
        'cache-control': 'no-store',
    });
    res.end();
}

async function operate(res, name, body) {
    const operation = OPERATIONS[name];
    if (!operation) return reply(res, 404, 'unknown op');
    const session = getSession(body.s ?? '');
    if (!session) return reply(res, 401, 'Not authorized: no such session.');
    return json(res, await operation(session, body));
}

// ---- Vikunja sign-in: this server is the OpenID provider Vikunja asks for the code ----
//
// OpenCloud's IdP only authorizes a browser with its login cookie, and Vikunja only opens a session from an authorization
// code that it redeems at the provider's token endpoint. So the app posts the access token it was launched with to
// /vikunja/session; we read who it is from that token, mint a one-time code, hand it to Vikunja's callback, and Vikunja
// asks /oidc/token for it back -- a signed ID token naming the user. What the app gets is Vikunja's own session token.
//
// The access token (services/collaboration/pkg/middleware/wopicontext.go): an HS256 JWT signed with the collaboration
// service's WOPI secret, whose `WopiContext.AccessToken` is the user's CS3 token, AES-CFB encrypted with the same secret
// (crypto.go). The CS3 token is an HS256 JWT signed with OpenCloud's JWT secret, and carries the user.
const oidc_ = (() => {
    const WOPI_SECRET = process.env.WOPI_SECRET ?? '';
    const JWT_SECRET = process.env.OC_JWT_SECRET ?? '';
    const CLIENT_ID = process.env.OIDC_CLIENT_ID ?? 'plaat';
    const CLIENT_SECRET = process.env.OIDC_CLIENT_SECRET ?? '';
    // Where Vikunja reaches us (it is on the host network), and the key of this provider in its config.
    const ISSUER = process.env.OIDC_ISSUER ?? `http://127.0.0.1:${process.env.PORT ?? '8081'}/oidc`;
    const VIKUNJA_URL = process.env.VIKUNJA_URL ?? 'http://127.0.0.1:18005';
    // Where the browser reaches Vikunja (it is cross-origin from the app: Vikunja's CORS names the app's origin).
    const VIKUNJA_PUBLIC_URL = process.env.VIKUNJA_PUBLIC_URL ?? 'https://vikunja.localhost';
    const VIKUNJA_PROVIDER = process.env.VIKUNJA_PROVIDER ?? 'plaat';
    const MATRIX_JWT_SECRET = process.env.MATRIX_JWT_SECRET ?? '';
    // The homeserver's name (the domain of its user ids): the app discovers the client API from it, at
    // https://<name>/.well-known/matrix/client.
    const MATRIX_SERVER_NAME = process.env.MATRIX_SERVER_NAME ?? 'matrix.localhost';
    // Stalwart (host network) reaches us on loopback, so its issuer is the loopback address. An
    // issuer is one exact string (Stalwart refuses a discovery document that names another), hence a provider of its own.
    const STALWART_ISSUER = process.env.STALWART_ISSUER ?? `http://127.0.0.1:${process.env.PORT ?? '18003'}/stalwart`;
    const STALWART_AUDIENCE = process.env.STALWART_AUDIENCE ?? 'stalwart';
    const STALWART_TOKEN_TTL = 10 * 60;
    // Operaton has no bearer-token login (its OAuth2 mode is a browser redirect flow), so its users are accounts of its own:
    // created on first sign-in with a password derived from OPERATON_USER_SECRET, which the app then presents as HTTP Basic.
    const OPERATON_URL = process.env.OPERATON_URL ?? 'http://127.0.0.1:18008';
    const OPERATON_ADMIN = process.env.OPERATON_ADMIN ?? '';
    const OPERATON_USER_SECRET = process.env.OPERATON_USER_SECRET ?? '';
    // Node-RED verifies the token itself (docker/node-red settings.js), with the secret they share.
    const NODE_RED_JWT_SECRET = process.env.NODE_RED_JWT_SECRET ?? '';
    const NODE_RED_TOKEN_TTL = 10 * 60;
    const STALWART_SCOPES = ['mail', 'contacts', 'calendars', 'files']
        .map((name) => `urn:ietf:params:oauth:scope:${name}`)
        .join(' ');
    const MATRIX_JWT_TTL = 60;
    const CODE_TTL = 60 * 1000;
    const ID_TOKEN_TTL = 60;

    const b64u = (data) => Buffer.from(data).toString('base64url');
    const unb64u = (text) => Buffer.from(text, 'base64url');

    // Regenerated at start: an ID token lives for seconds, and Vikunja reads the key set again for a key it has not seen.
    // A fixed key (docker/oidc-signing.key, dev only), so that the JWKS Vikunja and Stalwart cached stay valid across restarts.
    const KEY_FILE = process.env.OIDC_SIGNING_KEY_FILE;
    const {privateKey, publicKey} = KEY_FILE
        ? {
              privateKey: crypto.createPrivateKey(fs.readFileSync(KEY_FILE)),
              publicKey: crypto.createPublicKey(fs.readFileSync(KEY_FILE)),
          }
        : crypto.generateKeyPairSync('rsa', {modulusLength: 2048});
    const KID = crypto
        .createHash('sha256')
        .update(publicKey.export({type: 'spki', format: 'der'}))
        .digest('hex')
        .slice(0, 16);
    const JWKS = {
        keys: [
            {
                ...publicKey.export({format: 'jwk'}),
                kid: KID,
                use: 'sig',
                alg: 'RS256',
            },
        ],
    };

    const CODES = new Map();
    const ACCESS = new Map();

    /** keyPadding of crypto.go: zero-padded up to 16, 24 or 32 bytes, cut at 32. */
    function aesKey(secret) {
        const key = Buffer.from(secret);
        if (key.length > 32) return key.subarray(0, 32);
        const size = key.length <= 16 ? 16 : key.length <= 24 ? 24 : 32;
        return Buffer.concat([key, Buffer.alloc(size - key.length)]);
    }

    /**
     * DecryptAES of crypto.go: base64url(iv || AES-CFB ciphertext). CFB is built on the block cipher here, because Deno's
     * node:crypto has no CFB mode: each block is the ciphertext XOR the encryption of the one before it (the IV first).
     */
    function decrypt(secret, message) {
        const raw = unb64u(message);
        if (raw.length < 16) throw new Error('ciphertext block size is too short');
        const key = aesKey(secret);
        const ecb = crypto.createCipheriv(`aes-${key.length * 8}-ecb`, key, null);
        ecb.setAutoPadding(false);
        const out = Buffer.alloc(raw.length - 16);
        let previous = raw.subarray(0, 16);
        for (let at = 16; at < raw.length; at += 16) {
            const block = raw.subarray(at, Math.min(at + 16, raw.length));
            const stream = ecb.update(previous);
            for (let i = 0; i < block.length; i++) {
                out[at - 16 + i] = block[i] ^ stream[i];
            }
            previous = block;
        }
        return out.toString('utf8');
    }

    /** An HS256 JWT's claims, once its signature and expiry check out. */
    function verifyHS256(token, secret) {
        const parts = String(token).split('.');
        if (parts.length !== 3 || !secret) throw new Error('not a signed token');
        const header = JSON.parse(unb64u(parts[0]).toString('utf8'));
        if (header.alg !== 'HS256') {
            throw new Error(`unexpected signing method: ${header.alg}`);
        }
        const expected = crypto.createHmac('sha256', secret).update(`${parts[0]}.${parts[1]}`).digest();
        const given = unb64u(parts[2]);
        if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected))
            throw new Error('bad signature');
        const claims = JSON.parse(unb64u(parts[1]).toString('utf8'));
        if (claims.exp !== undefined && claims.exp * 1000 <= Date.now()) {
            throw new Error('token is expired');
        }
        return claims;
    }

    /** Who the access token is, or a throw: the host's WOPI token, then the CS3 token inside it. */
    function identify(accessToken) {
        const wopi = verifyHS256(accessToken, WOPI_SECRET);
        const cs3 = verifyHS256(decrypt(WOPI_SECRET, wopi.WopiContext.AccessToken), JWT_SECRET);
        if (!cs3.user?.id?.opaque_id) throw new Error('the token names no user');
        return cs3.user;
    }

    const sign = (claims) => {
        const head = b64u(JSON.stringify({alg: 'RS256', typ: 'JWT', kid: KID}));
        const body = b64u(JSON.stringify(claims));
        return `${head}.${body}.${b64u(crypto.sign('sha256', Buffer.from(`${head}.${body}`), privateKey))}`;
    };

    function mintCode(user, redirectUri, nonce) {
        const code = b64u(crypto.randomBytes(32));
        CODES.set(code, {
            user,
            redirectUri,
            nonce,
            expires: Date.now() + CODE_TTL,
        });
        return code;
    }

    const discovery = (issuer = ISSUER) => ({
        issuer,
        // Never visited: no browser takes part. The field is required of a provider.
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        userinfo_endpoint: `${issuer}/userinfo`,
        jwks_uri: `${issuer}/jwks.json`,
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
        token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post'],
        scopes_supported: ['openid', 'profile', 'email'],
        claims_supported: ['sub', 'iss', 'aud', 'exp', 'iat', 'email', 'preferred_username', 'name'],
    });

    const same = (a, b) => {
        const left = Buffer.from(String(a));
        const right = Buffer.from(String(b));
        return left.length === right.length && crypto.timingSafeEqual(left, right);
    };

    /** The token endpoint, as Vikunja calls it: client credentials in the Authorization header or the body. */
    function token(req, form) {
        let id = form.get('client_id') ?? '';
        let secret = form.get('client_secret') ?? '';
        const basic = /^Basic (.+)$/i.exec(req.headers.authorization ?? '');
        if (basic) {
            const [user, ...rest] = Buffer.from(basic[1], 'base64').toString('utf8').split(':');
            id = decodeURIComponent(user);
            secret = decodeURIComponent(rest.join(':'));
        }
        if (!CLIENT_SECRET || !same(id, CLIENT_ID) || !same(secret, CLIENT_SECRET))
            return [401, {error: 'invalid_client'}];
        if (form.get('grant_type') !== 'authorization_code') {
            return [400, {error: 'unsupported_grant_type'}];
        }

        // One use, whatever follows: a code that fails a check is spent.
        const entry = CODES.get(form.get('code') ?? '');
        CODES.delete(form.get('code') ?? '');
        if (!entry || entry.expires <= Date.now() || entry.redirectUri !== form.get('redirect_uri'))
            return [400, {error: 'invalid_grant'}];

        const now = Math.floor(Date.now() / 1000);
        const {user} = entry;
        const idToken = sign({
            iss: ISSUER,
            aud: CLIENT_ID,
            iat: now,
            exp: now + ID_TOKEN_TTL,
            ...(entry.nonce ? {nonce: entry.nonce} : {}),
            ...claimsOf(user),
        });
        // Vikunja asks for the user's profile too whenever the ID token lacks one of its fields (a picture, always).
        const accessToken = b64u(crypto.randomBytes(24));
        ACCESS.set(accessToken, {
            user,
            expires: Date.now() + ID_TOKEN_TTL * 1000,
        });
        return [
            200,
            {
                access_token: accessToken,
                token_type: 'Bearer',
                expires_in: ID_TOKEN_TTL,
                id_token: idToken,
            },
        ];
    }

    const claimsOf = (user) => {
        const [given, ...rest] = String(user.display_name ?? user.username ?? '')
            .trim()
            .split(/\s+/);
        return {
            sub: user.id.opaque_id,
            preferred_username: user.username,
            email: user.mail,
            email_verified: true,
            name: user.display_name,
            given_name: given || user.username,
            family_name: rest.join(' '),
            groups: ['operaton-admin'],
        };
    };

    /** The userinfo endpoint: the profile of the user an access token of /token was issued for. */
    function userinfo(req) {
        const accessToken = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1] ?? '';
        const entry = ACCESS.get(accessToken);
        if (!entry || entry.expires <= Date.now()) {
            return [401, {error: 'invalid_token'}];
        }
        return [200, claimsOf(entry.user)];
    }

    /** The app's sign-in to Vikunja: the access token in, Vikunja's session token out. */
    async function vikunja(accessToken) {
        let user;
        try {
            user = identify(accessToken);
        } catch (err) {
            return [401, {error: `Not authorized: ${err.message}`}];
        }
        const redirectUri = `${ISSUER}/callback`;
        const response = await fetch(`${VIKUNJA_URL}/api/v2/auth/openid/${VIKUNJA_PROVIDER}/callback`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                accept: 'application/json',
            },
            body: JSON.stringify({
                code: mintCode(user, redirectUri),
                redirect_url: redirectUri,
            }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok || !body.token) {
            return [
                502,
                {
                    error: 'Vikunja refused the sign-in',
                    status: response.status,
                    detail: body,
                },
            ];
        }
        const {exp} = JSON.parse(unb64u(body.token.split('.')[1]).toString('utf8'));
        return [
            200,
            {
                token: body.token,
                url: VIKUNJA_PUBLIC_URL,
                expires_at: exp * 1000,
            },
        ];
    }

    /**
     * The app's sign-in to Tuwunel: the access token in, a short HS256 JWT out, which the app posts to the homeserver's
     * /_matrix/client/v3/login as an org.matrix.login.jwt. The homeserver takes the Matrix user from `sub` (the localpart
     * of the MXID, lowercased), and checks the signature against the secret it shares with us. The `sub` is the OpenCloud
     * username, so the account is @alice:matrix.localhost. A username a Matrix localpart cannot hold is refused, never
     * rewritten: a rewrite could make two people one account.
     */
    function matrix(accessToken) {
        if (!MATRIX_JWT_SECRET) {
            return [503, {error: 'Matrix sign-in is not configured'}];
        }
        let user;
        try {
            user = identify(accessToken);
        } catch (err) {
            return [401, {error: `Not authorized: ${err.message}`}];
        }
        const localpart = String(user.username ?? '').toLowerCase();
        if (!/^[a-z0-9._=\-/+]+$/.test(localpart)) {
            return [
                422,
                {
                    error: `The username "${user.username}" cannot be a Matrix user id`,
                },
            ];
        }
        const now = Math.floor(Date.now() / 1000);
        const head = b64u(JSON.stringify({alg: 'HS256', typ: 'JWT'}));
        const body = b64u(JSON.stringify({sub: localpart, iat: now, exp: now + MATRIX_JWT_TTL}));
        const signature = b64u(crypto.createHmac('sha256', MATRIX_JWT_SECRET).update(`${head}.${body}`).digest());
        return [
            200,
            {
                token: `${head}.${body}.${signature}`,
                user_id_localpart: localpart,
                server_name: MATRIX_SERVER_NAME,
                expires_at: (now + MATRIX_JWT_TTL) * 1000,
            },
        ];
    }

    /**
     * The app's sign-in to Stalwart: the access token in, an access token of ours out, which the app presents to the mail
     * server as a bearer token (JMAP, or OAUTHBEARER on IMAP and SMTP). Stalwart's OIDC directory verifies its RS256
     * signature against /stalwart/jwks.json, and takes the mailbox from the `preferred_username` claim: its OIDC directory
     * turns a bare username into username@<usernameDomain>, so the mail domain is Stalwart's to configure, not OpenCloud's.
     */
    function stalwart(accessToken) {
        let user;
        try {
            user = identify(accessToken);
        } catch (err) {
            return [401, {error: `Not authorized: ${err.message}`}];
        }
        const now = Math.floor(Date.now() / 1000);
        const head = b64u(JSON.stringify({alg: 'RS256', typ: 'at+jwt', kid: KID}));
        const body = b64u(
            JSON.stringify({
                iss: STALWART_ISSUER,
                aud: STALWART_AUDIENCE,
                azp: CLIENT_ID,
                sub: user.id.opaque_id,
                preferred_username: user.username,
                name: user.display_name,
                scope: STALWART_SCOPES,
                iat: now,
                exp: now + STALWART_TOKEN_TTL,
            }),
        );
        const signature = b64u(crypto.sign('sha256', Buffer.from(`${head}.${body}`), privateKey));
        return [
            200,
            {
                token: `${head}.${body}.${signature}`,
                username: user.username,
                expires_at: (now + STALWART_TOKEN_TTL) * 1000,
            },
        ];
    }

    /** The app's sign-in to Operaton: its user, created on first use, and the Basic credentials of it. */
    async function operaton(accessToken) {
        if (!OPERATON_ADMIN || !OPERATON_USER_SECRET) {
            return [503, {error: 'Operaton sign-in is not configured'}];
        }
        let user;
        try {
            user = identify(accessToken);
        } catch (err) {
            return [401, {error: `Not authorized: ${err.message}`}];
        }
        const id = String(user.username ?? '');
        if (!/^[A-Za-z0-9._-]+$/.test(id)) {
            return [422, {error: `The user "${id}" cannot be an Operaton user id`}];
        }
        // The one account that is not somebody's (it creates the others).
        if (id === OPERATON_ADMIN.split(':')[0]) {
            return [422, {error: `"${id}" is Operaton's own administrator`}];
        }
        // The "Aa1-" prefix satisfies Operaton's password policy (upper, lower, digit, special) whatever the digest holds.
        const password = `Aa1-${b64u(crypto.createHmac('sha256', OPERATON_USER_SECRET).update(id).digest())}`;
        const admin = {
            authorization: `Basic ${Buffer.from(OPERATON_ADMIN).toString('base64')}`,
            'content-type': 'application/json',
        };
        const exists = await fetch(`${OPERATON_URL}/engine-rest/user/${encodeURIComponent(id)}/profile`, {
            headers: admin,
        });
        if (exists.status === 404) {
            const [first, ...rest] = String(user.display_name ?? id).split(' ');
            const created = await fetch(`${OPERATON_URL}/engine-rest/user/create`, {
                method: 'POST',
                headers: admin,
                body: JSON.stringify({
                    profile: {
                        id,
                        firstName: first || id,
                        lastName: rest.join(' ') || id,
                        email: user.mail ?? '',
                    },
                    credentials: {password},
                }),
            });
            if (!created.ok) {
                return [
                    502,
                    {
                        error: `Operaton refused to create "${id}": ${created.status} ${await created.text()}`,
                    },
                ];
            }
        } else if (!exists.ok) {
            return [502, {error: `Operaton answered ${exists.status}`}];
        }
        return [
            200,
            {
                user: id,
                authorization: `Basic ${Buffer.from(`${id}:${password}`).toString('base64')}`,
            },
        ];
    }

    /** The app's sign-in to Node-RED: an HS256 token its settings.js verifies (adminAuth.tokens). */
    function nodeRed(accessToken) {
        if (!NODE_RED_JWT_SECRET) {
            return [503, {error: 'Node-RED sign-in is not configured'}];
        }
        let user;
        try {
            user = identify(accessToken);
        } catch (err) {
            return [401, {error: `Not authorized: ${err.message}`}];
        }
        const now = Math.floor(Date.now() / 1000);
        const head = b64u(JSON.stringify({alg: 'HS256', typ: 'JWT'}));
        const body = b64u(
            JSON.stringify({
                sub: user.username,
                iat: now,
                exp: now + NODE_RED_TOKEN_TTL,
            }),
        );
        const signature = b64u(crypto.createHmac('sha256', NODE_RED_JWT_SECRET).update(`${head}.${body}`).digest());
        return [
            200,
            {
                token: `${head}.${body}.${signature}`,
                username: user.username,
                expires_at: (now + NODE_RED_TOKEN_TTL) * 1000,
            },
        ];
    }

    setInterval(() => {
        for (const [code, entry] of CODES) {
            if (entry.expires <= Date.now()) CODES.delete(code);
        }
        for (const [token, entry] of ACCESS) {
            if (entry.expires <= Date.now()) ACCESS.delete(token);
        }
    }, 30 * 1000).unref();

    return {
        discovery,
        JWKS,
        token,
        userinfo,
        vikunja,
        matrix,
        stalwart,
        operaton,
        nodeRed,
        STALWART_ISSUER,
        identify,
        mintCode,
        ISSUER,
        CLIENT_ID,
    };
})();

// ---- Proxied apps: Operaton, Node-RED and Stalwart behind this host ----
//
// An app of its own for each: a bare page that frames the service, which a reverse proxy here signs in. Their own UIs cannot
// sign in from a frame (Node-RED keeps a token in localStorage, Operaton's webapps log in with a session cookie, Stalwart's
// admin takes Basic), and they refuse to be framed at all; so each is served from a host of its own (operaton.<domain>,
// nodered.<domain>, mail.<domain>: Caddy sends them here), where paths stay as the service has them. The app page enters
// the proxy with its launch (`/__enter?s=<launch id>`): the proxy signs the launch's user in, remembers the launch in a
// cookie, and from then on forwards everything with the credentials the service wants. Only the users named in
// PROXY_ADMINS may enter: these are administrative UIs.
const proxy_ = (() => {
    const COOKIE = 'plaat_proxy';
    const DOMAIN = process.env.PROXY_DOMAIN ?? 'localhost';
    const OPERATON_URL = process.env.OPERATON_URL ?? 'http://127.0.0.1:18008';
    const OPERATON_ADMIN = process.env.OPERATON_ADMIN ?? '';
    const NODE_RED_URL = process.env.NODE_RED_URL ?? 'http://127.0.0.1:18009';
    const STALWART_URL = process.env.STALWART_URL ?? 'http://127.0.0.1:18107';
    // The recovery administrator of Stalwart (STALWART_RECOVERY_ADMIN in docker-compose.yaml), as user:password.
    const STALWART_ADMIN = process.env.STALWART_ADMIN ?? '';

    const basic = (credentials) => `Basic ${Buffer.from(credentials).toString('base64')}`;
    const sessionOf = (id) => session_.getSession(id ?? '');
    const user = (session) => oidc_.identify(session.view.token);

    /** Cookies of a Set-Cookie list as the proxy's own host keeps them: the page is framed, so cross-site and partitioned. */
    const asFramed = (cookie) =>
        `${cookie
            .split(';')
            .filter((part, i) => i === 0 || !/^\s*(domain|samesite|secure|partitioned)\b/i.test(part))
            .join(';')}; Secure; SameSite=None; Partitioned`;

    /** The cookies of a response as a name=value jar, merged over `jar`. */
    const collect = (jar, response) => {
        for (const line of response.headers.getSetCookie()) {
            const [pair] = line.split(';');
            const at = pair.indexOf('=');
            jar.set(pair.slice(0, at).trim(), {pair: pair.trim(), raw: line});
        }
        return jar;
    };
    const jarHeader = (jar) => [...jar.values()].map((cookie) => cookie.pair).join('; ');

    const SERVICES = {
        operaton: {
            label: 'operaton',
            url: OPERATON_URL,
            start: '/operaton/app/',
            async enter(session) {
                user(session);
                return {};
            },
            inject: () => ({}),
            async intercept(req, res, url, session) {
                if (url.pathname !== '/oauth2/authorization/plaat') return false;
                const cookies = forwardedCookies(req);
                const start = await fetch(`${OPERATON_URL}${url.pathname}${url.search}`, {
                    redirect: 'manual',
                    headers: cookies ? {cookie: cookies} : undefined,
                });
                const location = start.headers.get('location');
                if (!location) {
                    reply(res, 502, `Operaton returned ${start.status} without redirect`);
                    return true;
                }
                const authUrl = new URL(location);
                const redirectUri = authUrl.searchParams.get('redirect_uri') ?? '';
                const state = authUrl.searchParams.get('state') ?? '';
                const nonce = authUrl.searchParams.get('nonce') ?? undefined;
                const code = oidc_.mintCode(user(session), redirectUri, nonce);
                const callback = new URL(redirectUri);
                callback.searchParams.set('code', code);
                callback.searchParams.set('state', state);
                const headers = {
                    location: `${callback.pathname}${callback.search}`,
                    'cache-control': 'no-store',
                };
                const setCookies = start.headers.getSetCookie().map(asFramed);
                if (setCookies.length) headers['set-cookie'] = setCookies;
                res.writeHead(302, headers);
                res.end();
                return true;
            },
        },
        nodered: {
            label: 'nodered',
            url: NODE_RED_URL,
            start: '/',
            /** The editor keeps its token in localStorage and shows its login form without one: so this page puts ours there first. */
            async enter(session) {
                const [code, body] = oidc_.nodeRed(session.view.token);
                if (code !== 200) throw new Error(body.error);
                const tokens = JSON.stringify({
                    access_token: body.token,
                    expires_in: Math.max(1, Math.floor((body.expires_at - Date.now()) / 1000)),
                    token_type: 'Bearer',
                });
                return {
                    html: `<!doctype html><meta charset="utf-8"><script>localStorage.setItem("auth-tokens", ${JSON.stringify(
                        tokens,
                    )});location.replace("/");</script>`,
                };
            },
            // Every request carries a fresh token, so the editor keeps working after the one it holds has expired.
            inject: (session) => ({
                authorization: `Bearer ${oidc_.nodeRed(session.view.token)[1].token}`,
            }),
        },
        stalwart: {
            label: 'mail',
            url: STALWART_URL,
            start: '/admin/',
            open: /^\/branding$/,
            async enter() {
                if (!STALWART_ADMIN) {
                    throw new Error('Stalwart is not configured for the proxy (STALWART_ADMIN)');
                }
                return {};
            },
            inject: () => ({}),
            /**
             * The UI opens on a form of its own that asks for the account name, then sends the browser to the authorization
             * request; this fills in the administrator's and continues, so that nobody is asked anything.
             */
            page: () => {
                const account = STALWART_ADMIN.split(':')[0];
                return `<script>addEventListener("load",function(){var n=0,t=setInterval(function(){var i=document.querySelector("input"),b=[].find.call(document.querySelectorAll("button"),function(x){return /continue/i.test(x.textContent)});if(++n>100)clearInterval(t);if(!i||!b||location.pathname.slice(-6)!=="/login")return;clearInterval(t);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,${JSON.stringify(
                    account,
                )});i.dispatchEvent(new Event("input",{bubbles:true}));setTimeout(function(){b.click()},150)},100)})</script>`;
            },
            /**
             * The web UI signs in with OAuth against Stalwart itself, its login page asking for an account and a password; and
             * the directory is OIDC, so nobody has one but the recovery administrator. The authorization request the UI makes
             * (`/login?client_id=...`) is answered here with the login page's own call (`POST /api/auth`, type authCode) made as that
             * administrator, and the redirect it gives back: the UI finishes its flow as if somebody had typed the credentials.
             */
            async intercept(req, res, url) {
                if (url.pathname !== '/login' || !url.searchParams.has('client_id')) {
                    return false;
                }
                const [account, ...secret] = STALWART_ADMIN.split(':');
                const login = await fetch(`${STALWART_URL}/api/auth`, {
                    method: 'POST',
                    headers: {
                        'content-type': 'application/json',
                        accept: 'application/json',
                    },
                    body: JSON.stringify({
                        type: 'authCode',
                        accountName: account,
                        accountSecret: secret.join(':'),
                        query: url.search.slice(1),
                    }),
                });
                const body = await login.json().catch(() => ({}));
                if (body.type !== 'authenticated' && body.type !== 'redirect') {
                    reply(res, 502, `Stalwart refused the sign-in: ${body.reason ?? body.error ?? login.status}`);
                    return true;
                }
                res.writeHead(302, {
                    location: body.location,
                    'set-cookie': login.headers.getSetCookie().map(asFramed),
                    'cache-control': 'no-store',
                });
                res.end();
                return true;
            },
        },
    };
    const BY_HOST = new Map(Object.values(SERVICES).map((service) => [`${service.label}.${DOMAIN}`, service]));

    /** The service a request is for, by the host it came to; the port is the proxy's own. */
    const serviceFor = (host) =>
        BY_HOST.get(
            String(host ?? '')
                .replace(/:\d+$/, '')
                .toLowerCase(),
        );

    const cookieOf = (req, name) => {
        for (const part of String(req.headers.cookie ?? '').split(';')) {
            const at = part.indexOf('=');
            if (part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
        }
        return undefined;
    };
    /** The browser's cookies for the service: all but the proxy's own. */
    const forwardedCookies = (req) =>
        String(req.headers.cookie ?? '')
            .split(';')
            .map((part) => part.trim())
            .filter((part) => part && !part.startsWith(`${COOKIE}=`))
            .join('; ');

    const HOST_BASE = process.env.BASE_URL ?? `http://127.0.0.1:${process.env.PORT ?? '8081'}`;
    // Who may frame the proxied page: the app page (this host) and whoever may frame that.
    const ancestors = (session) => `frame-ancestors${session.frameAncestors} ${new URL(HOST_BASE).host}`;

    /** The service's own response headers, made for a page that is framed: its refusal of that is replaced by ours. */
    function responseHeaders(service, upstream, session) {
        const headers = {...upstream};
        delete headers['x-frame-options'];
        const csp = [headers['content-security-policy']]
            .flat()
            .filter(Boolean)
            .flatMap((value) => value.split(';'))
            .map((d) => d.trim())
            .filter((d) => d && !/^frame-ancestors\b/i.test(d));
        headers['content-security-policy'] = [...csp, ancestors(session)].join('; ');
        if (headers['set-cookie']) {
            headers['set-cookie'] = headers['set-cookie'].map(asFramed);
        }
        if (headers.location?.startsWith(service.url)) {
            headers.location = headers.location.slice(service.url.length) || '/';
        }
        return headers;
    }

    async function enter(service, req, res, url) {
        const session = sessionOf(url.searchParams.get('s'));
        if (!session) {
            return reply(res, 401, 'Not authorized: no such launch. Open this app from the host.');
        }
        try {
            const entered = await service.enter(session);
            const cookies = [
                `${COOKIE}=${session.id}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned`,
                ...(entered.cookies ?? []).map(asFramed),
            ];
            const headers = {
                'set-cookie': cookies,
                'cache-control': 'no-store',
                'content-security-policy': ancestors(session),
            };
            if (entered.html) {
                res.writeHead(200, {...headers, 'content-type': 'text/html'});
                return res.end(entered.html);
            }
            res.writeHead(303, {...headers, location: service.start});
            return res.end();
        } catch (err) {
            return reply(res, 502, String(err?.message ?? err));
        }
    }

    async function handle(service, req, res) {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (url.pathname === '/__enter') return enter(service, req, res, url);
        const session = sessionOf(cookieOf(req, COOKIE));
        // Paths the service's page fetches without credentials, and that hold nothing private (Stalwart's branding).
        const open = service.open?.test(url.pathname) === true;
        if (!session && !open) {
            return reply(res, 401, 'Not authorized: open this app from the host.');
        }
        if (session && (await service.intercept?.(req, res, url, session))) return;

        // Caddy renames the root (Expo's dev server would answer it).
        const path = url.pathname === '/__index' ? `/${url.search}` : req.url;
        const target = new URL(path, service.url);
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
            // accept-encoding is left to fetch: a header set here makes it skip decompression (Stalwart gzips even for identity).
            if (
                v === undefined ||
                k === 'host' ||
                k === 'origin' ||
                k === 'referer' ||
                k === 'cookie' ||
                k === 'content-length' ||
                k === 'accept-encoding'
            )
                continue;
            headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
        }
        if (session) {
            for (const [k, v] of Object.entries(service.inject(session))) {
                headers.set(k, String(v));
            }
        }
        const cookies = forwardedCookies(req);
        if (cookies) headers.set('cookie', cookies);
        try {
            const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
            const body = hasBody ? await readBody(req) : undefined;
            const response = await fetch(target, {
                method: req.method,
                headers,
                body,
                redirect: 'manual',
            });
            const upstreamHeaders = {};
            for (const [k, v] of response.headers.entries()) {
                if (k === 'set-cookie' || k === 'content-encoding' || k === 'transfer-encoding') continue;
                upstreamHeaders[k] = v;
            }
            const setCookies = response.headers.getSetCookie();
            if (setCookies.length) upstreamHeaders['set-cookie'] = setCookies;
            const out = responseHeaders(service, upstreamHeaders, session ?? {frameAncestors: ''});
            if (service.page && /^text\/html/i.test(String(out['content-type'] ?? ''))) {
                const html = (await response.text()).replace('</head>', `${service.page()}</head>`);
                delete out['content-length'];
                res.writeHead(response.status, {
                    ...out,
                    'content-length': Buffer.byteLength(html),
                });
                res.end(html);
                return;
            }
            const buf = Buffer.from(await response.arrayBuffer());
            delete out['content-length'];
            res.writeHead(response.status, {...out, 'content-length': buf.length});
            res.end(buf);
        } catch (err) {
            if (!res.headersSent) {
                reply(res, 502, `${service.label} is not reachable: ${err.message}`);
            }
        }
    }

    /** A WebSocket (Node-RED's comms channel): the request is replayed to the service with its credentials, then bytes go both ways. */
    function upgrade(req, socket, head) {
        const service = serviceFor(req.headers.host);
        if (!service) return;
        const session = sessionOf(cookieOf(req, COOKIE));
        if (!session) {
            return socket.end('HTTP/1.1 401 Unauthorized\r\nconnection: close\r\n\r\n');
        }
        const target = new URL(service.url);
        const headers = {
            ...req.headers,
            ...service.inject(session),
            host: target.host,
        };
        delete headers.origin;
        headers.cookie = forwardedCookies(req);
        if (!headers.cookie) delete headers.cookie;
        const upstream = net.connect(Number(target.port), target.hostname, () => {
            upstream.write(
                `${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(headers)
                    .map(([name, value]) => `${name}: ${value}`)
                    .join('\r\n')}\r\n\r\n`,
            );
            if (head?.length) upstream.write(head);
            socket.pipe(upstream).pipe(socket);
        });
        upstream.on('error', () => socket.destroy());
        socket.on('error', () => upstream.destroy());
    }

    const attached = new WeakSet();
    /**
     * Metro hands over no server, only requests: the first one gives the socket's server its upgrade handling. The upgrades
     * of a proxied host are ours alone: Expo's own handlers (its HMR socket) refuse any path that is not theirs, and would
     * close the socket the proxy is about to use.
     */
    function attach(req) {
        const server = req.socket.server;
        if (!server || attached.has(server)) return;
        attached.add(server);
        const emit = server.emit.bind(server);
        server.emit = (event, request, ...rest) => {
            if (event === 'upgrade' && serviceFor(request.headers.host)) {
                upgrade(request, ...rest);
                return true;
            }
            return emit(event, request, ...rest);
        };
    }

    return {serviceFor, handle, attach, SERVICES};
})();

const middleware = (metroMiddleware) => async (req, res, next) => {
    try {
        proxy_.attach(req);
        const proxied = proxy_.serviceFor(req.headers.host);
        if (proxied) return await proxy_.handle(proxied, req, res);
        const url = new URL(req.url ?? '/', 'http://localhost');
        const pathname = url.pathname;

        if (pathname === '/healthz') return reply(res, 200, 'ok');
        if (pathname === '/config.json') {
            // The public config, as it is: free of user data, fetched cross-origin by the client.
            return reply(res, 200, CONFIG, 'application/json', {
                'access-control-allow-origin': '*',
            });
        }
        if (pathname === '/oidc/.well-known/openid-configuration') {
            return json(res, oidc_.discovery());
        }
        if (pathname === '/oidc/jwks.json') return json(res, oidc_.JWKS);
        if (pathname === '/oidc/token' && req.method === 'POST') {
            const [code, body] = oidc_.token(req, new URLSearchParams(await readBody(req)));
            return reply(res, code, JSON.stringify(body), 'application/json', {
                'cache-control': 'no-store',
            });
        }
        if (pathname === '/oidc/userinfo') {
            const [code, body] = oidc_.userinfo(req);
            return reply(res, code, JSON.stringify(body), 'application/json', {
                'cache-control': 'no-store',
            });
        }
        if (pathname === '/stalwart/.well-known/openid-configuration') {
            return json(res, oidc_.discovery(oidc_.STALWART_ISSUER));
        }
        if (pathname === '/stalwart/jwks.json') return json(res, oidc_.JWKS);
        const SESSIONS = [
            '/vikunja/session',
            '/matrix/session',
            '/stalwart/session',
            '/operaton/session',
            '/nodered/session',
        ];
        if (SESSIONS.includes(pathname) && req.method === 'POST') {
            // Same origin only (no CORS header): the app signs in with the token it was launched with.
            const form = await readForm(req, url);
            const bearer = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1];
            const accessToken = bearer ?? form.get('access_token') ?? '';
            const [code, body] = await {
                '/vikunja/session': oidc_.vikunja,
                '/matrix/session': oidc_.matrix,
                '/stalwart/session': oidc_.stalwart,
                '/operaton/session': oidc_.operaton,
                '/nodered/session': oidc_.nodeRed,
            }[pathname](accessToken);
            return reply(res, code, JSON.stringify(body), 'application/json', {
                'cache-control': 'no-store',
            });
        }
        if (pathname.startsWith('/hosting/discovery')) {
            return reply(res, 200, discovery(), 'application/xml');
        }
        if (pathname.startsWith('/session/')) {
            // Same origin only (no CORS header): this is the file and the token.
            const session = getSession(decodeURIComponent(pathname.slice('/session/'.length)));
            if (!session) return reply(res, 401, 'Not authorized: no such session.');
            return reply(res, 200, JSON.stringify(session.view), 'application/json', {
                'cache-control': 'no-store',
            });
        }
        const app = appFor(pathname);
        if (app) {
            // An app's endpoint, as Collabora's: only for a launch that carries a token. The launch posts the token form
            // here; the page the redirect leads to is the app, and it needs the session the launch made.
            if (req.method === 'POST') {
                return await openApp(res, app, url, await readForm(req, url));
            }
            const session = getSession(url.searchParams.get('s') ?? '');
            if (!session) {
                return reply(res, 401, 'Not authorized: no access token. Open this file from the host app.');
            }
            pageHeaders(res, session);
        }
        if (pathname.startsWith('/wopi/') && req.method === 'POST') {
            // Same origin only (no CORS header): these act with the session's WOPI token.
            return await operate(res, pathname.slice('/wopi/'.length), JSON.parse((await readBody(req)) || '{}'));
        }
    } catch (err) {
        return reply(res, 500, String(err?.stack ?? err));
    }
    // Everything else (bundles, assets, status) is Metro's.
    return metroMiddleware(req, res, next);
};

export {middleware, proxy_};
export const wopi = {
    authorization: authorization_,
    proof: proof_,
    hosts: hosts_,
    storage: storage_,
    session: session_,
    launch: launch_,
    operations: operations_,
};
