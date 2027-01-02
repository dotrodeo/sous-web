import AppIntents

/// What people can say. Every phrase needs the app's name, or iOS drops it.
struct SoupsonShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: AddToListIntent(),
      phrases: [
        "Add \(\.$item) to \(.applicationName)",
        "Add \(\.$item) to my \(.applicationName) list",
        "Put \(\.$item) on my \(.applicationName) list",
        "Add to \(.applicationName)",
        "Add something to \(.applicationName)",
        "Add to my \(.applicationName) list",
      ],
      shortTitle: "add to the list",
      systemImageName: "cart.badge.plus"
    )
  }
}
