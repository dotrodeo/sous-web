// The one API client and query cache. They live outside React so that unsent list
// changes know how to run before the saved copy is read back.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { QueryClient } from '@tanstack/react-query'
import { createApiClient, isClientError, type GetToken } from '@shared/api'
import { registerListChanges } from '@shared/offline'
import { API_BASE_URL } from '../config'
import { createSavedCopy } from './savedCopy'
import { SessionNotReadyError, tokenExpired } from './session'

let readToken: GetToken | null = null

/** Called by SessionProvider with Clerk's getToken, or null when signed out. */
export function setTokenReader(reader: GetToken | null) {
    readToken = reader
}

/** A token soupi will accept, or an error that means "try again later". */
export const getToken: GetToken = async () => {
    const token = await readToken?.()
    if (!token || tokenExpired(token)) throw new SessionNotReadyError()
    return token
}

export const api = createApiClient({ baseUrl: API_BASE_URL, getToken })

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // Keep everything in memory, so it's there to save.
            gcTime: Infinity,
            // A 4xx won't fix itself, and retrying a 429 makes it worse.
            retry: (count, error) => !isClientError(error) && count < 3,
        },
    },
})

registerListChanges(queryClient, api)

export const savedCopy = createSavedCopy(AsyncStorage)
