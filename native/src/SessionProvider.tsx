import { useAuth, useClerk } from '@clerk/expo'
import { useIsRestoring, useQueryClient } from '@tanstack/react-query'
import * as SecureStore from 'expo-secure-store'
import { useEffect, useState, type ReactNode } from 'react'
import { savedCopy, setTokenReader } from './lib/client'
import { cookTimers } from './lib/cookTimers'
import { useOnline } from './lib/device'
import { resolveSession, type Session } from './lib/session'
import { SessionContext } from './lib/useSession'

const SAVED_USER_KEY = 'soupson-user'
/** The client Clerk makes up when it can't load and has nothing saved. */
const CLERK_STAND_IN = 'client_DUMMY_ID'

/** Works out who is signed in (lib/session.ts) and keeps the saved copy theirs. */
export function SessionProvider({ children }: { children: ReactNode }) {
    const { isLoaded, userId, getToken } = useAuth()
    const clerk = useClerk()
    const queryClient = useQueryClient()
    const restoring = useIsRestoring()
    const online = useOnline()
    const [savedUserId, setSavedUserId] = useState<string | null>()

    useEffect(() => {
        SecureStore.getItemAsync(SAVED_USER_KEY).then(setSavedUserId, () => setSavedUserId(null))
    }, [])

    const clerkUserId = (isLoaded && userId) || null
    const session: Session = restoring
        ? { status: 'starting' }
        : resolveSession({
              clerkReady: isLoaded && !!clerk.client && clerk.client.id !== CLERK_STAND_IN,
              clerkUserId,
              savedUserId,
              online,
          })
    const { status } = session
    const confirmed = session.status === 'signedIn' && session.confirmed

    useEffect(() => {
        setTokenReader(clerkUserId ? () => getToken() : null)
    }, [clerkUserId, getToken])

    useEffect(() => {
        if (status !== 'forget') return
        void (async () => {
            cookTimers.clear()
            await savedCopy.clear(queryClient)
            await SecureStore.deleteItemAsync(SAVED_USER_KEY)
            setSavedUserId(null)
        })()
    }, [status, queryClient])

    useEffect(() => {
        if (!confirmed || !clerkUserId) return
        if (savedUserId !== clerkUserId) {
            const saved = () => setSavedUserId(clerkUserId)
            SecureStore.setItemAsync(SAVED_USER_KEY, clerkUserId).then(saved, saved)
        }
        // Anything asked for before there was a token failed; ask again.
        void queryClient.resumePausedMutations()
        void queryClient.invalidateQueries()
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once per sign-in
    }, [confirmed, clerkUserId, queryClient])

    return <SessionContext value={session}>{children}</SessionContext>
}
