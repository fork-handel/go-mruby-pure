import Foundation
import OSLog
import Security

/// Server URL + OIDC tokens, shared with the app. The extension refreshes the
/// access token itself so Files.app keeps working while the app is not
/// running.
///
/// Keep this identifier in sync with `com.apple.security.application-groups`
/// in `app.json` and `APP_GROUP` in `src/state/fileProvider.ts`.

let appGroup = "group.fm.plaat.app"

/// The session's tokens, written by the app through expo-secure-store
/// (`src/state/session.ts`). Keep both in sync with `KEYCHAIN_ACCESS_GROUP`
/// in `src/constants.ts` and the `keychain-access-groups` entitlement.
let keychainAccessGroup = "A79KWU5V46.fm.plaat.shared"
let keychainService = "plaat-session"

/// expo-secure-store suffixes the service name with ":no-auth" or ":auth" and
/// searches both plus the bare name, so match that rather than depend on
/// which one it happened to write.
enum SharedKeychain {
    private static let services = [
        "\(keychainService):no-auth",
        "\(keychainService):auth",
        keychainService,
    ]

    private static func base(_ service: String, _ key: String) -> [String: Any] {
        let encodedKey = Data(key.utf8)
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrGeneric as String: encodedKey,
            kSecAttrAccount as String: encodedKey,
            kSecAttrAccessGroup as String: keychainAccessGroup,
        ]
    }

    static func string(forKey key: String) -> String? {
        var statuses: [String] = []
        for service in services {
            var query = base(service, key)
            query[kSecReturnData as String] = true
            query[kSecMatchLimit as String] = kSecMatchLimitOne

            var item: CFTypeRef?
            let status = SecItemCopyMatching(query as CFDictionary, &item)
            statuses.append("\(service)=\(status)")
            if status == errSecSuccess, let data = item as? Data,
               let value = String(data: data, encoding: .utf8) {
                return value
            }
        }
        // -25300 is errSecItemNotFound (nothing under that service/account);
        // -34018 is a missing entitlement, which is a different bug entirely.
        log.error("plaat-fp keychain miss for \(key, privacy: .public) group=\(keychainAccessGroup, privacy: .public) [\(statuses.joined(separator: " "), privacy: .public)]")
        return nil
    }

    static func set(_ value: String, forKey key: String) {
        let query = base(services[0], key)
        SecItemDelete(query as CFDictionary)

        var insert = query
        insert[kSecValueData as String] = Data(value.utf8)
        insert[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(insert as CFDictionary, nil)
    }
}

struct Credentials {
    var server: String
    var accessToken: String
    var refreshToken: String
    /// Epoch ms, matching `Session.expiresAt` in JS.
    var expiresAt: Double
    var clientId: String
}

enum SessionError: Error { case signedOut }

/// Failures log at `.error`; everything else at `.debug`, which os_log does
/// not persist and does not emit unless something is listening -- so the
/// browsing trail costs nothing and leaks nothing when nobody is watching.
///
/// Values are `%{public}` on purpose: os_log redacts interpolations by
/// default, and a redacted diagnostic is no diagnostic. Watch with
/// idevicesyslog and grep for "plaat-fp" (see the expo-dev skill).
let log = Logger(subsystem: "fm.plaat.app.file-provider", category: "plaat-fp")

/// One per account. The system runs an extension instance per domain and the
/// domain identifier *is* the account (OCVault.h: "File provider domain
/// matching the bookmark's UUID"), so a shared singleton would serve whichever
/// server the app happened to be on rather than the one being browsed.
actor Session {
    let accountId: String

    private static let registry = Registry()
    private let defaults = UserDefaults(suiteName: appGroup)
    private var tokenEndpoint: URL?

    init(accountId: String) {
        self.accountId = accountId
    }

    /// Reused per account so the refresh single-flight and the rotation
    /// double-check still mean something.
    static func instance(for accountId: String) async -> Session {
        await registry.session(for: accountId)
    }

    private actor Registry {
        private var sessions: [String: Session] = [:]
        func session(for id: String) -> Session {
            if let existing = sessions[id] { return existing }
            let made = Session(accountId: id)
            sessions[id] = made
            return made
        }
    }

    /// The App Group's plist carries only what is not secret, so URL building
    /// stays synchronous and the tokens stay in the keychain. Keyed per
    /// account, since each server has its own URL.
    nonisolated static func server(for accountId: String) throws -> String {
        let d = UserDefaults(suiteName: appGroup)
        guard let s = d?.string(forKey: "server:\(accountId)"), !s.isEmpty else {
            // %{public}: os_log redacts interpolations by default, and a
            // redacted diagnostic is no diagnostic -- see the expo-dev skill.
            log.error("no server for account \(accountId, privacy: .public); keys present: \(d?.dictionaryRepresentation().keys.sorted().joined(separator: ",") ?? "<no suite>", privacy: .public)")
            throw SessionError.signedOut
        }
        return s
    }

    /// `accessToken` is stored as the JSON blob `src/state/session.ts` writes.
    private var credentials: Credentials {
        get throws {
            guard let d = defaults else { throw SessionError.signedOut }
            let id = accountId

            var accessToken = ""
            var expiresAt: Double = 0
            if let raw = SharedKeychain.string(forKey: "accessToken.\(id)")?.data(using: .utf8),
               let json = try? JSONSerialization.jsonObject(with: raw) as? [String: Any] {
                accessToken = json["accessToken"] as? String ?? ""
                expiresAt = json["expiresAt"] as? Double ?? 0
            }

            return Credentials(
                server: try Session.server(for: accountId),
                accessToken: accessToken,
                refreshToken: SharedKeychain.string(forKey: "refreshToken.\(id)") ?? "",
                expiresAt: expiresAt,
                clientId: d.string(forKey: "clientId") ?? "plaat-fm-ios"
            )
        }
    }

    /// A token good for at least another two minutes, refreshing if needed.
    /// The margin matches OA2RefreshSafetyMarginInSeconds in OpenCloud's iOS
    /// SDK, and `src/api/client.ts`.
    func token(forceRefresh: Bool = false) async throws -> String {
        let c = try credentials
        let fresh = c.expiresAt > Date().timeIntervalSince1970 * 1000 + 120_000
        if !forceRefresh && fresh && !c.accessToken.isEmpty { return c.accessToken }
        return try await refresh(c)
    }

    private func refresh(_ c: Credentials) async throws -> String {
        guard !c.refreshToken.isEmpty else {
            log.error("plaat-fp no refresh token for \(self.accountId, privacy: .public); server=\(c.server, privacy: .public) accessToken=\(c.accessToken.isEmpty ? "empty" : "present", privacy: .public)")
            throw SessionError.signedOut
        }
        let id = accountId

        // Another process may have rotated it while we were getting here --
        // the same double-check the SDK does before spending a refresh token.
        let current = try credentials
        if current.accessToken != c.accessToken,
           current.expiresAt > Date().timeIntervalSince1970 * 1000 + 120_000 {
            return current.accessToken
        }

        var req = URLRequest(url: try await discoverTokenEndpoint(c.server))
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        req.httpBody = form([
            "grant_type": "refresh_token",
            "refresh_token": current.refreshToken,
            "client_id": c.clientId,
        ])
        let (data, response) = try await URLSession.shared.data(for: req)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let body = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let access = body["access_token"] as? String
        else { throw SessionError.signedOut }

        let ttl = (body["expires_in"] as? Double) ?? 300
        let expiresAt = Date().timeIntervalSince1970 * 1000 + ttl * 1000
        let blob: [String: Any] = [
            "accessToken": access,
            "expiresAt": expiresAt,
            "lifetimeMs": ttl * 1000,
        ]
        if let encoded = try? JSONSerialization.data(withJSONObject: blob),
           let json = String(data: encoded, encoding: .utf8) {
            SharedKeychain.set(json, forKey: "accessToken.\(id)")
        }
        // LibreGraph Connect rotates refresh tokens; hand the new one back to
        // the app through the same keychain.
        if let rotated = body["refresh_token"] as? String {
            SharedKeychain.set(rotated, forKey: "refreshToken.\(id)")
        }
        return access
    }

    private func discoverTokenEndpoint(_ server: String) async throws -> URL {
        if let cached = tokenEndpoint { return cached }
        guard let url = URL(string: server + "/.well-known/openid-configuration") else { throw SessionError.signedOut }
        let (data, _) = try await URLSession.shared.data(from: url)
        guard let doc = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let endpoint = (doc["token_endpoint"] as? String).flatMap(URL.init(string:))
        else { throw SessionError.signedOut }
        tokenEndpoint = endpoint
        return endpoint
    }

    private func form(_ fields: [String: String]) -> Data {
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        return fields
            .map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")" }
            .joined(separator: "&")
            .data(using: .utf8)!
    }
}
