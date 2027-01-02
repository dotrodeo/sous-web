import AppIntents
internal import ExpoAppIntents
import Foundation

/// Something to put on the shopping list: an item the household has had before, or anything
/// else that's said. It's known by its name, which is how the app looks it up too.
struct ListItemEntity: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "item"
  static let defaultQuery = ListItemQuery()

  let id: String

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(id)")
  }
}

struct ListItemQuery: EntityStringQuery {
  func entities(for identifiers: [String]) async throws -> [ListItemEntity] {
    identifiers.map(ListItemEntity.init(id:))
  }

  /// The names Siri learns for "add milk to Soupson" (setEntityCatalogAsync in src/lib/siri.ts).
  func suggestedEntities() async throws -> [ListItemEntity] {
    try await AppIntentEntityStore.shared.entities(ofKind: "listItem")
      .map { ListItemEntity(id: $0.title) }
  }

  /// Exactly what was said. Offering "almond milk" for "milk" would mean a question each time.
  func entities(matching string: String) async throws -> [ListItemEntity] {
    let said = string.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !said.isEmpty else {
      return []
    }
    let known = (try? await suggestedEntities()) ?? []
    return [known.first { $0.id.caseInsensitiveCompare(said) == .orderedSame } ?? ListItemEntity(id: said)]
  }
}
