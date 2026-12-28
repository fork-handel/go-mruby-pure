import ExpoModulesCore
import FileProvider
import UIKit
import WatchConnectivity
import OSLog

private let diagnostics = Logger(subsystem: "fm.plaat.app", category: "companions")

// WatchConnectivity may launch us before Metro or the React tree is ready.
public final class WatchAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication,
                          didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    WatchSender.shared.activate()
    return true
  }
}

// Keep only the newest snapshot, including an explicit empty one on logout.
// All mutations run on the main queue. Background delivery needs no reachability.
private final class WatchSender: NSObject, WCSessionDelegate {
  static let shared = WatchSender()
  private var latest: [String: Any]?
  private var activating = false
  private var prefetch: Task<Void, Never>?
  // A Watch message can wake iOS in the background. Consume it only in the
  // foreground, under the same signed-in server, and only once.
  var notifyOpen: (() -> Void)?
  private var pending: (server: String, drive: String, path: String, expires: Date)?

  func takeOpen(server: String) -> [String: String]? {
    guard let pending, pending.server == server else { return nil }
    self.pending = nil
    guard pending.expires > Date() else { return nil }
    return ["drive": pending.drive, "path": pending.path]
  }

  func publish(_ snapshot: [String: Any]) {
    // An iOS background launch while locked cannot read the sign-in keychain.
    // Do not mistake missing credentials for a logout.
    if !UIApplication.shared.isProtectedDataAvailable, snapshot["watch.signOut"] == nil,
       (snapshot["servers"] as? [Any])?.isEmpty == true { return }
    if let pending, !hasServer(pending.server, in: snapshot) { self.pending = nil }
    prefetch?.cancel()
    latest = snapshot
    latest?["watch.snapshotID"] = UUID().uuidString
    activate()
  }

  func activate() {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    session.delegate = self
    if session.activationState == .activated {
      send(session)
    } else if !activating {
      activating = true
      session.activate()
    }
  }

  private func hasServer(_ server: String, in snapshot: [String: Any]?) -> Bool {
    (snapshot?["servers"] as? [[String: Any]])?.contains { $0["id"] as? String == server } == true
  }

  private func send(_ session: WCSession) {
    guard let latest, session.activationState == .activated else { return }
    diagnostics.info("plaat-watch paired=\(session.isPaired) installed=\(session.isWatchAppInstalled)")
    guard session.isPaired, session.isWatchAppInstalled else { return }
    do {
      try session.updateApplicationContext(latest)
      diagnostics.info("plaat-watch context submitted")
      prefetch?.cancel()
      prefetch = Task { @MainActor in
        await self.sendRoots(session, snapshot: latest)
      }
    } catch {
      diagnostics.error("plaat-watch submission failed code=\((error as NSError).code)")
    }
  }

  // Seed offline browsing while credentials are available. Only include
  // whole listings that fit in a single application context.
  @MainActor
  private func sendRoots(_ session: WCSession, snapshot: [String: Any]) async {
    var remaining = 48_000
    var listings = [[String: Any]]()
    let started = Date().timeIntervalSince1970
    func append(_ data: Data, server: String, drive: String? = nil) {
      guard data.count + 512 <= remaining else { return }
      remaining -= data.count + 512
      var item: [String: Any] = ["server": server, "data": data]
      if let drive { item["drive"] = drive }
      listings.append(item)
    }
    for account in snapshot["servers"] as? [[String: Any]] ?? [] {
      guard !Task.isCancelled, let server = account["id"] as? String,
            let drives = try? await WatchBrowse.drives(server: server),
            let data = try? WatchBrowse.pack(drives) else { continue }
      append(data, server: server)
      for drive in drives.prefix(8) {
        guard !Task.isCancelled, remaining > 512 else { break }
        if let entries = try? await WatchBrowse.list(server: server, drive: drive.id, path: "/"),
           let data = try? WatchBrowse.pack(entries) {
          append(data, server: server, drive: drive.id)
        }
      }
    }
    guard !Task.isCancelled, !listings.isEmpty else { return }
    var context = snapshot
    context["listings"] = listings
    context["fetchedAt"] = started
    do {
      try session.updateApplicationContext(context)
    } catch {
      diagnostics.error("plaat-watch root sync failed code=\((error as NSError).code)")
    }
  }

  func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
    DispatchQueue.main.async {
      self.activating = false
      diagnostics.info("plaat-watch activation=\(state.rawValue) error=\((error as NSError?)?.code ?? 0)")
      self.send(session)
    }
  }

  func session(_ session: WCSession, didReceiveApplicationContext context: [String: Any]) {
    guard let id = context["receivedID"] as? String else { return }
    DispatchQueue.main.async {
      let current = id == self.latest?["watch.snapshotID"] as? String
      let storage = context["storage"] as? Bool ?? false
      let count = context["notifications"] as? Int ?? 0
      diagnostics.info("plaat-watch acknowledged latest=\(current) storage=\(storage) notifications=\(count)")
    }
  }

  func session(_ session: WCSession, didReceiveMessage message: [String : Any], replyHandler: @escaping ([String : Any]) -> Void) {
    Task {
      do {
        let kind = message["kind"] as? String ?? ""
        let server = (message["server"] as? String) ?? ""
        diagnostics.info("plaat-watch browse kind=\(kind, privacy: .public)")
        switch kind {
        case "drives":
          let drives = try await WatchBrowse.drives(server: server)
          let items = drives.map { ["id": $0.id, "name": $0.name] }
          replyHandler(["items": items])
        case "list":
          let drive = (message["drive"] as? String) ?? ""
          let path = (message["path"] as? String) ?? "/"
          let entries = try await WatchBrowse.list(server: server, drive: drive, path: path)
          if message["packed"] as? Bool == true {
            let packed = try WatchBrowse.pack(entries)
            guard packed.count < 60_000 else {
              replyHandler(["error": "Folder too large for Watch"])
              return
            }
            replyHandler(["packed": packed])
            return
          }
          let items = entries.map { entry -> [String: Any] in
            var item: [String: Any] = ["name": entry.name, "path": entry.path,
                                      "isFolder": entry.isFolder, "size": entry.size]
            if !entry.isFolder {
              item["mime"] = entry.mime
              item["modified"] = entry.modified
              item["owner"] = entry.owner
              item["hasPreview"] = entry.hasPreview
              if !entry.dimensions.isEmpty { item["dimensions"] = entry.dimensions }
            }
            return item
          }
          replyHandler(["items": items])
        case "openFile":
          DispatchQueue.main.async {
            guard self.hasServer(server, in: self.latest ?? session.applicationContext),
                  let drive = message["drive"] as? String, !drive.isEmpty,
                  let path = message["path"] as? String, path.hasPrefix("/") else {
              replyHandler(["error": "Open the account on your iPhone first."])
              return
            }
            self.pending = (server, drive, path, Date().addingTimeInterval(120))
            self.notifyOpen?()
            replyHandler(["queued": true])
          }
        case "preview":
          let drive = message["drive"] as? String ?? ""
          let path = message["path"] as? String ?? "/"
          if let data = try await WatchBrowse.thumbnail(server: server, drive: drive, path: path) {
            replyHandler(["data": data])
          } else {
            replyHandler([:])
          }
        default:
          replyHandler(["error": "unknown request"])
        }
      } catch {
        diagnostics.error("plaat-watch browse failed error=\((error as NSError).code)")
        replyHandler(["error": (error as NSError).localizedDescription])
      }
    }
  }

  func sessionWatchStateDidChange(_ session: WCSession) {
    DispatchQueue.main.async { self.send(session) }
  }
  func sessionDidBecomeInactive(_ session: WCSession) {}
  func sessionDidDeactivate(_ session: WCSession) {
    DispatchQueue.main.async { session.activate() }
  }
}

/// A replicated File Provider extension only appears in the Files app once the
/// containing app registers a domain for it — that call is unavailable from the
/// extension itself, hence this module.
public class FileProviderDomainModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FileProviderDomain")
    Events("watchOpenFile")

    OnCreate { [weak self] in
      DispatchQueue.main.async { [weak self] in
        WatchSender.shared.notifyOpen = { [weak self] in self?.sendEvent("watchOpenFile", [:]) }
      }
    }

    AsyncFunction("takeWatchOpen") { (server: String) -> [String: String]? in
      WatchSender.shared.takeOpen(server: server)
    }.runOnQueue(.main)

    Function("publishWatch") { (snapshot: [String: Any]) in
      DispatchQueue.main.async { WatchSender.shared.publish(snapshot) }
    }

    AsyncFunction("resume") { (identifier: String) in
      guard #available(iOS 16.0, *) else { return }
      let domain = NSFileProviderDomain(identifier: .init(rawValue: identifier), displayName: identifier)
      guard let manager = NSFileProviderManager(for: domain) else {
        diagnostics.error("plaat-fp manager unavailable")
        return
      }
      try await manager.signalErrorResolved(NSFileProviderError(.notAuthenticated))
      try await manager.signalEnumerator(for: .rootContainer)
      try await manager.signalEnumerator(for: .workingSet)
      diagnostics.info("plaat-fp resumed domain and signalled root")
    }

    AsyncFunction("add") { (identifier: String, displayName: String) in
      guard #available(iOS 16.0, *) else { return }
      let domain = NSFileProviderDomain(
        identifier: NSFileProviderDomainIdentifier(rawValue: identifier),
        displayName: displayName
      )
      try await NSFileProviderManager.add(domain)
      diagnostics.info("plaat-fp registered domain")
    }

    /// What the system actually has, so the app reconciles against reality
    /// rather than against what this process happens to remember.
    AsyncFunction("list") { () -> [[String: String]] in
      guard #available(iOS 16.0, *) else { return [] }
      return try await NSFileProviderManager.domains().map {
        ["identifier": $0.identifier.rawValue, "displayName": $0.displayName]
      }
    }

    AsyncFunction("remove") { (identifier: String) in
      guard #available(iOS 16.0, *) else { return }
      for domain in try await NSFileProviderManager.domains()
      where domain.identifier.rawValue == identifier {
        try await NSFileProviderManager.remove(domain)
      }
    }
  }
}
