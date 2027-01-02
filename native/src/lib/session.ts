// Who is signed in, decided without waiting for the network. Clerk can take a while
// to load, or not manage it at all in a shop with no signal, so the app remembers the
// last person who signed in and opens with their saved data straight away.

export interface SessionInputs {
    /** Clerk has loaded something real, rather than the empty stand-in it falls back
     *  to when it can't reach its server and has nothing saved. */
    clerkReady: boolean
    /** Clerk's signed-in user, once loaded. */
    clerkUserId: string | null
    /** Who was signed in last time; undefined while that's being read. */
    savedUserId: string | null | undefined
    /** Undefined until the phone has said. */
    online: boolean | undefined
}

export type Session =
    | { status: 'starting' }
    | { status: 'signedOut' }
    /** Clerk confirms it once it has loaded; until then requests wait. */
    | { status: 'signedIn'; userId: string; confirmed: boolean }
    /** The saved data belongs to someone no longer signed in: clear it first. */
    | { status: 'forget' }

export function resolveSession(inputs: SessionInputs): Session {
    const { clerkReady, clerkUserId, savedUserId, online } = inputs
    if (savedUserId === undefined) return { status: 'starting' }
    if (clerkUserId) {
        if (savedUserId && savedUserId !== clerkUserId) return { status: 'forget' }
        return { status: 'signedIn', userId: clerkUserId, confirmed: true }
    }
    if (savedUserId) {
        // Only believe "signed out" from a Clerk that could have asked its server.
        // Clearing the saved copy loses any changes still waiting to sync.
        if (clerkReady && online) return { status: 'forget' }
        return { status: 'signedIn', userId: savedUserId, confirmed: false }
    }
    return { status: 'signedOut' }
}

/** Whether a session token (JWT) has run out. Clerk hands back its last one when it
 *  can't refresh it. */
export function tokenExpired(token: string, now = Date.now()): boolean {
    try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        const { exp } = JSON.parse(atob(payload)) as { exp?: number }
        return typeof exp === 'number' && exp * 1000 <= now
    } catch {
        // Not a token we can read; let soupi decide.
        return false
    }
}

/** No usable token yet. Deliberately not an ApiError: queued changes are retried after
 *  this, but dropped after a 401. */
export class SessionNotReadyError extends Error {
    constructor() {
        super('Not signed in yet')
        this.name = 'SessionNotReadyError'
    }
}
