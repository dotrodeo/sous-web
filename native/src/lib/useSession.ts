import { createContext, useContext } from 'react'
import type { Session } from './session'

/** Provided by SessionProvider. */
export const SessionContext = createContext<Session>({ status: 'starting' })

export function useSession() {
    return useContext(SessionContext)
}
