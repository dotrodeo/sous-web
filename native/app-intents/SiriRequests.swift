import Foundation

/// Lets a Siri command wait for the app's JavaScript to carry it out.
actor SiriRequests {
  static let shared = SiriRequests()

  private var isListening = false
  private var waiting: [String: CheckedContinuation<Bool?, Never>] = [:]
  /// Finished before anything waited for them.
  private var finished: [String: Bool] = [:]

  func setListening(_ listening: Bool) {
    isListening = listening
  }

  func finish(_ id: String, sent: Bool) {
    if let continuation = waiting.removeValue(forKey: id) {
      continuation.resume(returning: sent)
    } else {
      finished[id] = sent
    }
  }

  /// Whether the change reached the server, or nil if the app didn't carry it out: iOS
  /// starts a closed app in the background without its JavaScript.
  func result(of id: String, within seconds: Double) async -> Bool? {
    if let sent = finished.removeValue(forKey: id) {
      return sent
    }
    guard isListening else {
      return nil
    }
    return await withCheckedContinuation { continuation in
      waiting[id] = continuation
      Task {
        try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
        self.giveUp(on: id)
      }
    }
  }

  private func giveUp(on id: String) {
    waiting.removeValue(forKey: id)?.resume(returning: nil)
  }
}
