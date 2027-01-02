internal import ExpoAppIntents
internal import ExpoModulesCore

/// Connects the Siri commands in this folder to the app (src/lib/siri.ts). Expo finds it by
/// this name; don't change it.
final class AppIntentsSetup: Module {
  public func definition() -> ExpoModulesCore.ModuleDefinition {
    Name("AppIntentsSetup")

    OnCreate {
      Task {
        await AppIntentDispatcher.shared.setShortcutsRefreshHandler {
          SoupsonShortcuts.updateAppShortcutParameters()
        }
        SoupsonShortcuts.updateAppShortcutParameters()
      }
    }

    /// The app is running, signed in and has its pantry, so it can carry out a command.
    AsyncFunction("setListening") { (listening: Bool) in
      await SiriRequests.shared.setListening(listening)
    }

    /// The app has carried out a command; `sent` is false if it's waiting for a connection.
    AsyncFunction("finish") { (id: String, sent: Bool) in
      await SiriRequests.shared.finish(id, sent: sent)
    }
  }
}
