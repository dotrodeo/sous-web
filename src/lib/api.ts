// The web app's soupi client (shared/api.ts), with its base URL from the build env.
// Pair with the useApi() hook, which binds this to the session's getToken().

import { createApiClient, type GetToken } from '@shared/api'
import { endDemo, isDemoToken } from './demo'

export function createWebApiClient(getToken: GetToken) {
    return createApiClient({
        baseUrl: import.meta.env.VITE_API_BASE_URL,
        getToken,
        // An expired or deleted demo: back to the sign-in screen.
        onUnauthorized: (token) => {
            if (isDemoToken(token)) endDemo()
        },
    })
}
