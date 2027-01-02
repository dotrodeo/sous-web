import AppIntents
internal import ExpoAppIntents

/// "Add milk to Soupson."
struct AddToListIntent: AppIntent {
  static let title: LocalizedStringResource = "add to the shopping list"
  static let description = IntentDescription("puts something on your household’s shopping list.")

  /// Runs without opening the app, unless the app has to be opened to do it.
  @available(iOS 26.0, *)
  static var supportedModes: IntentModes {
    [.background, .foreground(.dynamic)]
  }

  @Parameter(title: "item", requestValueDialog: "what should i add?")
  var item: ListItemEntity

  static var parameterSummary: some ParameterSummary {
    Summary("add \(\.$item) to the shopping list")
  }

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let request = await AppIntentDispatcher.shared.dispatch(
      name: "addToList",
      params: ["name": .string(item.id)]
    )
    if let sent = await SiriRequests.shared.result(of: request, within: 8) {
      let dialog: IntentDialog = sent
        ? "added \(item.id) to your list"
        : "added \(item.id). it’ll sync when you’re back online"
      return .result(dialog: dialog)
    }
    // The request is saved, and the app carries it out as soon as it opens.
    if #available(iOS 26.0, *) {
      try await continueInForeground(alwaysConfirm: false)
      return .result(dialog: "adding \(item.id) to your list")
    }
    return .result(dialog: "i’ll add \(item.id) the next time you open soupson")
  }
}
