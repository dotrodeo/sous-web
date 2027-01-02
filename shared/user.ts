import { ApiError, type ApiClient } from './api'
import type { Household, User } from './types'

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

/** How the apps look: as the device does, or always light or dark. Saved on the account. */
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export const normalizeTheme = (value: string | null | undefined): ThemePreference =>
    value === 'light' || value === 'dark' ? value : 'system'

export const saveTheme = (api: ApiClient, themePreference: ThemePreference) =>
    api.post<User>('/user', { themePreference })

/** How many others are in a household, or undefined when soupi doesn't say. */
export function othersIn(household: Household): number | undefined {
    const members = household._count?.members
    return members && members - 1
}

/** Whether there's anywhere to go: someone alone in their only household can't leave it. */
export function canLeave(user: User, household: Household): boolean {
    const others = othersIn(household)
    return others !== undefined && (others > 0 || user.households.length > 1)
}
