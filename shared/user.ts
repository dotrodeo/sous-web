import { ApiError, type ApiClient } from './api'
import type { User } from './types'

/**
 * Fetches the backend user, creating it on first sign-in: GET /user, and if it's a
 * 404 (no user yet), POST /user/sync.
 *
 * Only a 404 triggers the sync. Falling back on *any* error is dangerous:
 * /user/sync broadcasts a user_update SSE event, which invalidates ['user']
 * and refetches — so a transient failure (429 rate-limit, 401, 5xx) would
 * spin GET → sync → SSE → refetch → GET into a request storm that trips the
 * backend rate limiter and sustains itself.
 */
export async function fetchUser(api: ApiClient): Promise<User> {
    try {
        return await api.get<User>('/user')
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            return await api.post<User>('/user/sync')
        }
        throw err
    }
}

/** The household the user is working in. */
export function resolveHousehold(user: User | undefined) {
    if (!user) return undefined
    return user.households.find((h) => h.id === user.defaultHouseholdId) ?? user.households[0]
}
