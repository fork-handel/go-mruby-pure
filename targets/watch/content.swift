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

    var id: String { path }
}

private func decodeItems<T: Decodable>(_ reply: [String: Any]) throws -> [T] {
    if let error = reply["error"] as? String, !error.isEmpty {
        throw NSError(domain: "watch", code: 1, userInfo: [NSLocalizedDescriptionKey: error])
    }
    guard let items = reply["items"] else { return [] }
    let data = try JSONSerialization.data(withJSONObject: items)
    return try JSONDecoder().decode([T].self, from: data)
}

final class WatchSession: NSObject, ObservableObject, WCSessionDelegate {
    static let shared = WatchSession()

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
                self.status = session.isReachable ? "Connected" : "Open plaat.fm on iPhone"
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

    func request<T: Decodable>(_ message: [String: Any]) async throws -> [T] {
        guard WCSession.isSupported() else {
            throw NSError(domain: "watch", code: 2, userInfo: [NSLocalizedDescriptionKey: "WatchConnectivity unavailable"])
        }
        let session = WCSession.default
        guard session.activationState == .activated else {
            throw NSError(domain: "watch", code: 3, userInfo: [NSLocalizedDescriptionKey: "Not connected to iPhone"])
        }
        guard session.isReachable else {
            throw NSError(domain: "watch", code: 4, userInfo: [NSLocalizedDescriptionKey: "Open plaat.fm on your iPhone"])
        }
        return try await withCheckedThrowingContinuation { continuation in
            session.sendMessage(message, replyHandler: { reply in
                do {
                    let items: [T] = try decodeItems(reply)
                    continuation.resume(returning: items)
                } catch {
                    continuation.resume(throwing: error)
                }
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
            if loading {
                ProgressView("Loading…")
            } else if let error {
                Text(error).foregroundStyle(.secondary)
            } else if drives.isEmpty {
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
        .task { await load() }
    }

    private func load() async {
        loading = true
        error = nil
        do {
            drives = try await session.request(["kind": "drives", "server": server.id])
        } catch {
            self.error = error.localizedDescription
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
            if loading {
                ProgressView("Loading…")
            } else if let error {
                Text(error).foregroundStyle(.secondary)
                Button("Retry") { Task { await load() } }
            } else if entries.isEmpty {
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
                            PreviewView(session: session, server: server, drive: drive, entry: entry)
                        } label: {
                            row(entry)
                        }
                    }
                }
            }
        }
        .navigationTitle(title)
        .task { await load() }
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
        loading = true
        error = nil
        do {
            entries = try await session.request(["kind": "list", "server": server.id, "drive": drive.id, "path": path])
        } catch {
            self.error = error.localizedDescription
        }
        loading = false
    }
}

struct PreviewView: View {
    @ObservedObject var session: WatchSession
    let server: WatchServer
    let drive: WatchDrive
    let entry: WatchEntry
    @State private var imageData: Data?
    @State private var error: String?
    @State private var loading = true

    var body: some View {
        ScrollView {
            if loading {
                ProgressView("Loading preview…")
                    .frame(maxWidth: .infinity, minHeight: 80)
            } else if let imageData, let image = UIImage(data: imageData) {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFit()
                    .frame(maxWidth: .infinity)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            } else if let error {
                VStack(spacing: 8) {
                    Image(systemName: "doc")
                        .font(.title2)
                    Text(entry.name)
                        .font(.caption2)
                        .multilineTextAlignment(.center)
                    Text(error)
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
            } else {
                VStack(spacing: 8) {
                    Image(systemName: "doc")
                        .font(.title2)
                    Text("No preview")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .navigationTitle(entry.name)
        .task { await load() }
    }

    private func load() async {
        loading = true
        error = nil
        do {
            let reply: [String: Any] = try await withCheckedThrowingContinuation { continuation in
                guard WCSession.isSupported() else {
                    continuation.resume(throwing: NSError(domain: "watch", code: 2, userInfo: [NSLocalizedDescriptionKey: "WatchConnectivity unavailable"]))
                    return
                }
                let wc = WCSession.default
                guard wc.activationState == .activated, wc.isReachable else {
                    continuation.resume(throwing: NSError(domain: "watch", code: 4, userInfo: [NSLocalizedDescriptionKey: "Open plaat.fm on your iPhone"]))
                    return
                }
                wc.sendMessage([
                    "kind": "preview",
                    "server": server.id,
                    "drive": drive.id,
                    "path": entry.path,
                    "name": entry.name,
                ], replyHandler: { reply in
                    continuation.resume(returning: reply)
                }, errorHandler: { err in
                    continuation.resume(throwing: err)
                })
            }
            if let message = reply["error"] as? String, !message.isEmpty {
                throw NSError(domain: "watch", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
            }
            guard let data = reply["data"] as? Data, !data.isEmpty else {
                throw NSError(domain: "watch", code: 5, userInfo: [NSLocalizedDescriptionKey: "No preview available"])
            }
            imageData = data
        } catch {
            self.error = error.localizedDescription
        }
        loading = false
    }
}

struct ContentView: View {
    @StateObject private var session = WatchSession.shared

    var body: some View {
        NavigationStack {
            ServersView(session: session)
        }
        .onAppear { session.activate() }
    }
}

#Preview {
    ContentView()
}
