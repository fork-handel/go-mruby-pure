import SwiftUI
import WatchConnectivity
import OSLog
import UIKit

private let watchLog = Logger(subsystem: "fm.plaat.app.watch", category: "plaat-watch")

struct WatchServer: Identifiable, Codable, Hashable {
    let id: String
    let name: String
}

struct WatchDrive: Identifiable, Codable, Hashable {
    let id: String
    let name: String
}

struct WatchEntry: Identifiable, Codable, Hashable {
    let name: String
    let path: String
    let isFolder: Bool
    let size: Int64
    let mime: String?
    let modified: String?
    let owner: String?
    let dimensions: String?
    let hasPreview: Bool?

    var id: String { path }
}

private func decodeItems<T: Decodable>(_ reply: [String: Any]) throws -> [T] {
    if let error = reply["error"] as? String, !error.isEmpty {
        throw NSError(domain: "watch", code: 1, userInfo: [NSLocalizedDescriptionKey: error])
    }
    if let packed = reply["packed"] as? Data {
        let data = try (packed as NSData).decompressed(using: .lzfse) as Data
        return try JSONDecoder().decode([T].self, from: data)
    }
    guard let items = reply["items"] else { return [] }
    let data = try JSONSerialization.data(withJSONObject: items)
    return try JSONDecoder().decode([T].self, from: data)
}

// File metadata only. Keep a bounded history and drop it on account removal.
private struct Listing: Codable {
    let server: String
    let drive: String?
    let path: String?
    let data: Data
    let fetchedAt: TimeInterval

    func matches(_ request: [String: String]) -> Bool {
        server == request["server"] && drive == request["drive"] && path == request["path"]
    }

    static var url: URL {
        URL.cachesDirectory.appending(path: "watch-listings.json")
    }

    static func read() -> [Listing] {
        guard let data = try? Data(contentsOf: url) else { return [] }
        return (try? JSONDecoder().decode([Listing].self, from: data)) ?? []
    }
}

final class WatchSession: NSObject, ObservableObject, WCSessionDelegate {
    static let shared = WatchSession()

    private var listings = Listing.read() {
        didSet {
            do {
                try JSONEncoder().encode(listings).write(to: Listing.url, options: [.atomic, .completeFileProtection])
            } catch {
                watchLog.error("plaat-watch could not save listings")
            }
        }
    }

    @Published private(set) var rootSync: TimeInterval = 0
    @Published var servers: [WatchServer] = WatchSession.loadServers()
    @Published var status: String = "Connecting to iPhone…"

    override private init() {
        super.init()
    }

    func activate() {
        guard WCSession.isSupported() else {
            status = "WatchConnectivity unavailable"
            return
        }
        let session = WCSession.default
        session.delegate = self
        session.activate()
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async {
            if let error {
                self.status = error.localizedDescription
            } else if activationState == .activated {
                self.status = session.isReachable ? "Connected" : "iPhone offline"
                self.apply(session.receivedApplicationContext)
            } else {
                self.status = "Not connected"
            }
        }
    }

    func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async {
            self.status = session.isReachable ? "Connected" : "iPhone not reachable"
        }
    }

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String : Any]) {
        DispatchQueue.main.async { self.apply(applicationContext) }
    }

    private func apply(_ context: [String: Any]) {
        guard let raw = context["servers"] else { return }
        do {
            let data = try JSONSerialization.data(withJSONObject: raw)
            let servers = try JSONDecoder().decode([WatchServer].self, from: data)
                .sorted { ($0.name, $0.id) < ($1.name, $1.id) }
            let ids = Set(servers.map(\.id))
            var saved = listings.filter { ids.contains($0.server) }
            if let fetchedAt = context["fetchedAt"] as? TimeInterval,
               let roots = context["listings"] as? [[String: Any]] {
                rootSync = fetchedAt
                for root in roots {
                    guard let server = root["server"] as? String, ids.contains(server),
                          let packed = root["data"] as? Data,
                          let data = try? (packed as NSData).decompressed(using: .lzfse) else { continue }
                    let drive = root["drive"] as? String
                    let path = drive == nil ? nil : "/"
                    let matches: (Listing) -> Bool = { $0.server == server && $0.drive == drive && $0.path == path }
                    if let old = saved.first(where: matches), old.fetchedAt >= fetchedAt { continue }
                    saved.removeAll(where: matches)
                    saved.insert(Listing(server: server, drive: drive, path: path, data: data as Data, fetchedAt: fetchedAt), at: 0)
                }
            }
            listings = Array(saved.prefix(48))
            self.servers = servers
            Self.saveServers(servers)
            self.status = servers.isEmpty ? "No signed-in servers" : "Connected"
            watchLog.info("plaat-watch servers=\(servers.count)")
        } catch {
            watchLog.error("plaat-watch bad server list")
        }
    }

    private static let serversKey = "watch.servers.json"

    private static func loadServers() -> [WatchServer] {
        guard let data = UserDefaults.standard.data(forKey: serversKey),
              let servers = try? JSONDecoder().decode([WatchServer].self, from: data) else { return [] }
        return servers
    }

    private static func saveServers(_ servers: [WatchServer]) {
        guard let data = try? JSONEncoder().encode(servers) else { return }
        UserDefaults.standard.set(data, forKey: serversKey)
    }

    @MainActor
    func cached<T: Decodable>(_ message: [String: String]) -> [T]? {
        guard let saved = listings.first(where: { $0.matches(message) }) else { return nil }
        return try? JSONDecoder().decode([T].self, from: saved.data)
    }

    @MainActor
    func request<T: Codable>(_ message: [String: String]) async throws -> [T] {
        var outgoing: [String: Any] = message
        outgoing["packed"] = true
        let reply = try await send(outgoing)
        let items: [T] = try decodeItems(reply)
        guard let server = message["server"], servers.contains(where: { $0.id == server }) else {
            throw CancellationError()
        }
        if let data = try? JSONEncoder().encode(items) {
            let entry = Listing(server: server, drive: message["drive"], path: message["path"], data: data, fetchedAt: Date().timeIntervalSince1970)
            listings = [entry] + listings.filter { !$0.matches(message) }.prefix(47)
        }
        return items
    }

    func send(_ message: [String: Any]) async throws -> [String: Any] {
        guard WCSession.isSupported() else {
            throw NSError(domain: "watch", code: 2, userInfo: [NSLocalizedDescriptionKey: "WatchConnectivity unavailable"])
        }
        let session = WCSession.default
        // Activation is asynchronous. Let sendMessage wake the companion in
        // the background even when the last reachability value is stale.
        for _ in 0..<30 where session.activationState != .activated {
            try await Task.sleep(for: .milliseconds(100))
        }
        guard session.activationState == .activated else {
            throw NSError(domain: "watch", code: 3, userInfo: [NSLocalizedDescriptionKey: "iPhone unavailable"])
        }
        return try await withCheckedThrowingContinuation { continuation in
            session.sendMessage(message, replyHandler: { reply in
                continuation.resume(returning: reply)
            }, errorHandler: { error in
                continuation.resume(throwing: error)
            })
        }
    }
}

struct ServersView: View {
    @ObservedObject var session: WatchSession

    var body: some View {
        List {
            if session.servers.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Text("No servers")
                    Text(session.status)
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            } else {
                ForEach(session.servers) { server in
                    NavigationLink(value: server) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(server.name)
                                .lineLimit(2)
                            Text(server.id)
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                    }
                }
            }
        }
        .navigationTitle("plaat.fm")
        .navigationDestination(for: WatchServer.self) { server in
            DrivesView(session: session, server: server)
        }
    }
}

struct DrivesView: View {
    @ObservedObject var session: WatchSession
    let server: WatchServer
    @State private var drives: [WatchDrive] = []
    @State private var error: String?
    @State private var loading = true

    var body: some View {
        List {
            if let error {
                Button { Task { await load() } } label: {
                    Label(error, systemImage: "arrow.clockwise").font(.caption2)
                }
            }
            if loading {
                ProgressView("Loading…")
            } else if drives.isEmpty && error == nil {
                Text("No drives").foregroundStyle(.secondary)
            } else {
                ForEach(drives) { drive in
                    NavigationLink {
                        FolderView(session: session, server: server, drive: drive, path: "/", title: drive.name)
                    } label: {
                        Label(drive.name, systemImage: "externaldrive")
                    }
                }
            }
        }
        .navigationTitle(server.name)
        .task(id: session.rootSync) { await load() }
    }

    private func load() async {
        let message = ["kind": "drives", "server": server.id]
        let saved: [WatchDrive]? = session.cached(message)
        if let saved { drives = saved }
        loading = saved == nil
        error = nil
        do {
            drives = try await session.request(message)
        } catch {
            guard !Task.isCancelled else { return }
            self.error = saved == nil ? "Couldn’t load. Retry" : "Saved list · Retry"
            watchLog.error("plaat-watch listing failed code=\((error as NSError).code)")
        }
        loading = false
    }
}

struct FolderView: View {
    @ObservedObject var session: WatchSession
    let server: WatchServer
    let drive: WatchDrive
    let path: String
    let title: String
    @State private var entries: [WatchEntry] = []
    @State private var error: String?
    @State private var loading = true

    var body: some View {
        List {
            if let error {
                Button { Task { await load() } } label: {
                    Label(error, systemImage: "arrow.clockwise").font(.caption2)
                }
            }
            if loading {
                ProgressView("Loading…")
            } else if entries.isEmpty && error == nil {
                Text("Empty folder").foregroundStyle(.secondary)
            } else {
                ForEach(entries) { entry in
                    if entry.isFolder {
                        NavigationLink {
                            FolderView(session: session, server: server, drive: drive, path: entry.path, title: entry.name)
                        } label: {
                            row(entry)
                        }
                    } else {
                        NavigationLink {
                            FileDetailsView(session: session, server: server, drive: drive, entry: entry)
                        } label: {
                            row(entry)
                        }
                    }
                }
            }
        }
        .navigationTitle(title)
        .task(id: session.rootSync) { await load() }
    }

    private func row(_ entry: WatchEntry) -> some View {
        HStack {
            Image(systemName: entry.isFolder ? "folder" : "doc")
            VStack(alignment: .leading) {
                Text(entry.name).lineLimit(2)
                if !entry.isFolder {
                    Text(bytes(entry.size))
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        }
    }

    private func bytes(_ value: Int64) -> String {
        let formatter = ByteCountFormatter()
        formatter.countStyle = .file
        return formatter.string(fromByteCount: max(0, value))
    }

    private func load() async {
        let message = ["kind": "list", "server": server.id, "drive": drive.id, "path": path]
        let saved: [WatchEntry]? = session.cached(message)
        if let saved { entries = saved }
        loading = saved == nil
        error = nil
        do {
            entries = try await session.request(message)
        } catch {
            guard !Task.isCancelled else { return }
            self.error = saved == nil ? "Couldn’t load. Retry" : "Saved list · Retry"
            watchLog.error("plaat-watch listing failed code=\((error as NSError).code)")
        }
        loading = false
    }
}

struct FileDetailsView: View {
    let session: WatchSession
    let server: WatchServer
    let drive: WatchDrive
    let entry: WatchEntry
    @State private var thumbnail: UIImage?
    @State private var opening = false
    @State private var openStatus: String?

    private var location: String {
        let parent = entry.path.split(separator: "/").dropLast().joined(separator: "/")
        return parent.isEmpty ? drive.name : drive.name + " / " + parent
    }

    private var modified: String? {
        guard let value = entry.modified, !value.isEmpty else { return nil }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "EEE, dd MMM yyyy HH:mm:ss zzz"
        return formatter.date(from: value)?.formatted(date: .abbreviated, time: .shortened) ?? value
    }

    var body: some View {
        List {
            VStack(spacing: 6) {
                if let thumbnail {
                    Image(uiImage: thumbnail)
                        .resizable()
                        .scaledToFit()
                        .frame(maxHeight: 132)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                } else {
                    Image(systemName: "doc")
                        .font(.largeTitle)
                        .foregroundStyle(.secondary)
                }
                Text(entry.name)
                    .font(.headline)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity)
            .listRowBackground(Color.clear)

            Button {
                Task { await openOnPhone() }
            } label: {
                Label("Open on iPhone", systemImage: "iphone")
                    .font(.footnote)
            }
            .disabled(opening)
            if let openStatus {
                Text(openStatus).font(.caption2).foregroundStyle(.secondary)
            }

            Section("Properties") {
                property("Kind", entry.mime?.isEmpty == false ? entry.mime : "File")
                property("Dimensions", entry.dimensions)
                property("Last modified", modified)
                property("Owner", entry.owner)
                property("Size", ByteCountFormatter.string(fromByteCount: entry.size, countStyle: .file))
                property("Location", location)
            }
        }
        .navigationTitle("Details")
        .task(id: entry.path) {
            guard entry.hasPreview != false, thumbnail == nil else { return }
            do {
                let reply = try await session.send([
                    "kind": "preview", "server": server.id, "drive": drive.id, "path": entry.path,
                ])
                guard !Task.isCancelled else { return }
                if let data = reply["data"] as? Data {
                    thumbnail = UIImage(data: data)
                } else {
                    watchLog.info("plaat-watch thumbnail unavailable")
                }
            } catch {
                watchLog.error("plaat-watch thumbnail request failed code=\((error as NSError).code)")
            }
        }
    }

    private func openOnPhone() async {
        opening = true
        defer { opening = false }
        do {
            let reply = try await session.send([
                "kind": "openFile", "server": server.id, "drive": drive.id, "path": entry.path,
            ])
            if reply["queued"] as? Bool == true {
                openStatus = "Sent. Open plaat.fm on your iPhone with this account."
            } else {
                openStatus = reply["error"] as? String ?? "Couldn’t send file to iPhone."
            }
        } catch {
            openStatus = "Open plaat.fm on your iPhone and try again."
        }
    }

    @ViewBuilder
    private func property(_ label: String, _ value: String?) -> some View {
        if let value, !value.isEmpty {
            VStack(alignment: .leading, spacing: 2) {
                Text(label).font(.caption2).foregroundStyle(.secondary)
                Text(value).font(.callout).fixedSize(horizontal: false, vertical: true)
            }
        }
    }
}

struct ContentView: View {
    @StateObject private var session = WatchSession.shared

    var body: some View {
        NavigationStack {
            ServersView(session: session)
        }
        .id(session.servers.map(\.id))
        .onAppear { session.activate() }
    }
}

#Preview {
    ContentView()
}
