import { useCallback } from 'react'
import { useAuth } from '@clerk/clerk-react'
import { getDemoSession, useDemoSession } from '../lib/demo'

export interface Session {
    isLoaded: boolean
    isSignedIn: boolean
    /** In the demo (lib/demo.ts) rather than a Clerk account. */
    isDemo: boolean
    userId: string | null
    getToken: () => Promise<string | null>
}

/**
 * Who's using the app: the demo session when there is one, otherwise Clerk's.
 * Use this, not Clerk's useAuth(), wherever the app needs the signed-in user or
 * a token for soupi.
 */
export function useSession(): Session {
    const demo = useDemoSession()
    const { isLoaded, isSignedIn, userId, getToken } = useAuth()
    const getDemoToken = useCallback(async () => getDemoSession()?.token ?? null, [])
    const getClerkToken = useCallback(() => getToken(), [getToken])

    if (demo) {
        return {
            isLoaded: true,
            isSignedIn: true,
            isDemo: true,
            userId: demo.userId,
            getToken: getDemoToken,
        }
    }
    return {
        isLoaded,
        isSignedIn: isSignedIn === true,
        isDemo: false,
        userId: userId ?? null,
        getToken: getClerkToken,
    }
}
