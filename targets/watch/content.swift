import SwiftUI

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
    let updatedAt: Date?

    static func load() -> WatchSnapshot {
        let defaults = UserDefaults(suiteName: "group.fm.plaat.app")
        let serverDisplayName = defaults?.string(forKey: "watch.serverDisplayName") ?? ""
        let used = defaults?.object(forKey: "watch.quotaUsed") as? NSNumber
        let total = defaults?.object(forKey: "watch.quotaTotal") as? NSNumber
        let updatedAtSeconds = defaults?.object(forKey: "watch.updatedAt") as? NSNumber

        let rawNotifications = defaults?.array(forKey: "watch.notifications") as? [[String: Any]] ?? []
        let notifications = rawNotifications.compactMap { entry -> WatchNotification? in
            guard let id = entry["notification_id"] as? String else { return nil }
            return WatchNotification(
                id: id,
                subject: (entry["subject"] as? String) ?? "",
                message: (entry["message"] as? String) ?? "",
                datetime: (entry["datetime"] as? String) ?? ""
            )
        }

        func validQuota(_ number: NSNumber?) -> Double? {
            guard let value = number?.doubleValue, value.isFinite, value >= 0 else { return nil }
            return value
        }

        return WatchSnapshot(
            serverDisplayName: serverDisplayName,
            quotaUsed: validQuota(used),
            quotaTotal: validQuota(total),
            notifications: notifications,
            updatedAt: updatedAtSeconds.map { Date(timeIntervalSince1970: $0.doubleValue) }
        )
    }
}

private struct StatusView: View {
    let snapshot: WatchSnapshot

    var body: some View {
        List {
            Section("Account") {
                if snapshot.serverDisplayName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    Text("Signed out")
                    Text("Sign in on your iPhone.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                } else {
                    Text(snapshot.serverDisplayName)
                }
            }

            Section("Storage") {
                if let used = snapshot.quotaUsed, let total = snapshot.quotaTotal, total > 0 {
                    ProgressView(value: min(used / total, 1)) {
                        Text("\(bytes(used)) of \(bytes(total))")
                            .font(.caption)
                    }
                } else {
                    Text("No storage info yet")
                        .foregroundStyle(.secondary)
                }
            }

            Section("Notifications") {
                Text("\(snapshot.notifications.count) unread")
                if let updatedAt = snapshot.updatedAt {
                    Text("Updated \(updatedAt, style: .relative) ago")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                } else {
                    Text("Open plaat.fm on iPhone to sync")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle("plaat.fm")
    }

    private func bytes(_ value: Double) -> String {
        let formatter = ByteCountFormatter()
        formatter.countStyle = .file
        let clamped = max(0, min(value, Double(Int64.max - 1)))
        return formatter.string(fromByteCount: Int64(clamped))
    }
}

private struct NotificationsView: View {
    let notifications: [WatchNotification]

    var body: some View {
        List {
            if notifications.isEmpty {
                Text("No notifications")
                    .foregroundStyle(.secondary)
            } else {
                ForEach(notifications) { notification in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(notification.subject.isEmpty ? "Notification" : notification.subject)
                            .font(.headline)
                            .lineLimit(2)
                        if !notification.message.isEmpty {
                            Text(notification.message)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .lineLimit(3)
                        }
                        if !notification.datetime.isEmpty {
                            Text(notification.datetime)
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(.vertical, 2)
                }
            }
        }
        .navigationTitle("Notifications")
    }
}

struct ContentView: View {
    @State private var snapshot = WatchSnapshot.load()
    @Environment(\.scenePhase) private var scenePhase

    private let timer = Timer.publish(every: 30, on: .main, in: .common).autoconnect()

    var body: some View {
        TabView {
            NavigationStack {
                StatusView(snapshot: snapshot)
            }
            NavigationStack {
                NotificationsView(notifications: snapshot.notifications)
            }
        }
        .onAppear { snapshot = WatchSnapshot.load() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active {
                snapshot = WatchSnapshot.load()
            }
        }
        .onReceive(timer) { _ in
            snapshot = WatchSnapshot.load()
        }
    }
}

#Preview {
    ContentView()
}
