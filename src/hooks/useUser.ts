import { useQuery } from '@tanstack/react-query'
import { fetchUser, resolveHousehold } from '@shared/user'
import { useApi } from '../lib/useApi'

/** The backend user, created on first sign-in (shared/user.ts). */
export function useUser() {
    const api = useApi()
    return useQuery({ queryKey: ['user'], queryFn: () => fetchUser(api) })
}

/** The current household, derived from the cached user query. */
export function useActiveHousehold() {
    const { data } = useUser()
    return resolveHousehold(data)
}
