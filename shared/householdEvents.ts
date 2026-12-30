// soupi's live updates (GET /events/:householdId, Server-Sent Events) and the
// cached queries each one makes stale. The apps open the stream themselves.

export type SSEMessageType =
    | 'recipe_update'
    | 'recipe_delete'
    | 'pantry_update'
    | 'category_update'
    | 'user_update'

export interface SSEEvent {
    type: SSEMessageType | null
    from: string | null
    message: string | null
}

/** The query keys to refresh for an event. Add a case when soupi gains an event type. */
export function staleQueryKeys(event: SSEEvent, householdId: number): (string | number)[][] {
    const household = (...resources: string[]) => resources.map((r) => [r, householdId])
    switch (event.type) {
        case 'recipe_update':
        case 'recipe_delete':
            // Plan days embed recipes, so refresh the plan too.
            return household('recipes', 'recipe', 'recipeTags', 'plan')
        case 'pantry_update':
            // Ingredient links (#39) and swap groups change with pantry_update too.
            return household('pantry', 'ingredientLinks', 'swapGroups')
        case 'category_update':
            return household('pantry', 'categories')
        case 'user_update':
            return [['user']]
        default:
            return []
    }
}
