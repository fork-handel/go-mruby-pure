import SwiftUI
import WatchConnectivity

private struct WatchNotification: Identifiable {
    let id: String
    let subject: String
    let message: String
    let datetime: String
}

private struct WatchSnapshot {
    let serverDisplayName: String
    let quotaUsed: Double?
    let quotaTotal: Double?
    let notifications: [WatchNotification]
    let updatedAt: Date

    init?(context: [String: Any]) {
        guard let serverDisplayName = context["serverDisplayName"] as? String,
              let updatedAt = context["updatedAt"] as? NSNumber,
              updatedAt.doubleValue.isFinite,
              let entries = context["notifications"] as? [[String: Any]] else { return nil }

        self.serverDisplayName = serverDisplayName
        self.updatedAt = Date(timeIntervalSince1970: updatedAt.doubleValue)
        self.quotaUsed = (context["quotaUsed"] as? NSNumber)?.doubleValue
        self.quotaTotal = (context["quotaTotal"] as? NSNumber)?.doubleValue
        self.notifications = entries.compactMap { entry in
            guard let id = entry["notification_id"] as? String,
                  let subject = entry["subject"] as? String,
                  let message = entry["message"] as? String,
                  let datetime = entry["datetime"] as? String else { return nil }
            return WatchNotification(id: id, subject: subject, message: message, datetime: datetime)
        }
    }
}

private final class WatchSnapshotStore: NSObject, ObservableObject, WCSessionDelegate {
    @Published fileprivate var snapshot: WatchSnapshot?
    private let storageKey = "watchSnapshot"

    override init() {
        super.init()
        if let context = UserDefaults.standard.dictionary(forKey: storageKey) {
            snapshot = WatchSnapshot(context: context)
        }
        if WCSession.isSupported() {
            let session = WCSession.default
            session.delegate = self
            session.activate()
        }
    }

    private func receive(_ context: [String: Any]) {
        guard let incoming = WatchSnapshot(context: context) else { return }
        DispatchQueue.main.async {
            // An older activation context must not replace a more recent update.
            if let current = self.snapshot, incoming.updatedAt < current.updatedAt { return }
            UserDefaults.standard.set(context, forKey: self.storageKey)
            self.snapshot = incoming
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        if activationState == .activated, !session.receivedApplicationContext.isEmpty {
            receive(session.receivedApplicationContext)
        }
    }

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        receive(applicationContext)
    }
}

struct ContentView: View {
    @StateObject private var store = WatchSnapshotStore()

    var body: some View {
        NavigationStack {
            Group {
                if let snapshot = store.snapshot {
                    if snapshot.serverDisplayName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                        VStack {
                            Image(systemName: "person.crop.circle.badge.exclamationmark")
                            Text("Signed out")
                            Text("Sign in on your iPhone.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    } else {
                        snapshotView(snapshot)
                    }
                } else {
                    VStack {
                        Image(systemName: "iphone")
                        Text("Waiting for iPhone")
                        Text("Open plaat.fm on your iPhone to sync.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .navigationTitle("plaat.fm")
        }
    }

    private func snapshotView(_ snapshot: WatchSnapshot) -> some View {
        List {
            Section("Status") {
                Text(snapshot.serverDisplayName)
                if let used = snapshot.quotaUsed, let total = snapshot.quotaTotal,
                   used.isFinite, total.isFinite, used >= 0, total > 0 {
                    Text("Storage")
                    Text("\(ByteCountFormatter.string(fromByteCount: safeByteCount(used), countStyle: .file)) / \(ByteCountFormatter.string(fromByteCount: safeByteCount(total), countStyle: .file))")
                        .font(.caption)
                    ProgressView(value: min(used / total, 1))
                }
                VStack(alignment: .leading) {
                    Text("Last updated")
                    Text(snapshot.updatedAt, style: .relative)
                        .foregroundStyle(.secondary)
                    if Date().timeIntervalSince(snapshot.updatedAt) > 3600 {
                        Text("May be out of date")
                            .foregroundStyle(.orange)
                    }
                }
                .font(.caption)
            }
            Section("Notifications") {
                if snapshot.notifications.isEmpty {
                    Text("No notifications")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(snapshot.notifications) { notification in
                        VStack(alignment: .leading, spacing: 3) {
                            Text(notification.subject).font(.headline)
                            if !notification.message.isEmpty {
                                Text(notification.message).font(.caption)
                            }
                            if !notification.datetime.isEmpty {
                                Text(notification.datetime)
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
        }
    }

    private func safeByteCount(_ value: Double) -> Int64 {
        // Int64.max rounds up as a Double, so clamp below the conversion boundary.
        Int64(min(value, Double(Int64.max).nextDown))
    }
}

#Preview {
    ContentView()
}
