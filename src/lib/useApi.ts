import { useMemo } from 'react'
import { useSession } from '../hooks/useSession'
import { createApiClient } from './api'

/**
 * Returns an API client bound to the current session: the Clerk session JWT, or
 * the demo token in demo mode (lib/demo.ts).
 */
export function useApi() {
    const { getToken } = useSession()
    return useMemo(() => createApiClient(getToken), [getToken])
}
