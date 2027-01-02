// Thin HTTP client for soupi, used by the web app and Soupson (native):
//  - Authorization: Bearer <token> on every request
//  - JSON encode/decode, throw ApiError on non-2xx
//
// Each app wraps createApiClient with its own base URL and session.

export class ApiError extends Error {
    status: number
    body?: string

    constructor(status: number, message: string, body?: string) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.body = body
    }
}

/** A 4xx: soupi refused the request, so sending it again won't help. */
export function isClientError(error: unknown): boolean {
    return error instanceof ApiError && error.status >= 400 && error.status < 500
}

export type GetToken = () => Promise<string | null>

type Query = Record<string, string | undefined>

export interface ApiClientOptions {
    baseUrl: string
    getToken: GetToken
    /** Called with the token a request was refused with (401), before it throws. */
    onUnauthorized?: (token: string) => void
}

function buildUrl(baseUrl: string, endpoint: string, query?: Query): string {
    const url = new URL(baseUrl.replace(/\/$/, '') + endpoint)
    if (query) {
        for (const [key, value] of Object.entries(query)) {
            if (value != null) url.searchParams.set(key, value)
        }
    }
    return url.toString()
}

export function createApiClient({ baseUrl, getToken, onUnauthorized }: ApiClientOptions) {
    async function request<T>(
        method: string,
        endpoint: string,
        opts: { query?: Query; body?: unknown; keepalive?: boolean; timeoutMs?: number } = {},
    ): Promise<T> {
        const token = await getToken()
        if (!token) throw new ApiError(401, 'Not authenticated (no session token)')

        const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
        if (opts.body !== undefined) headers['Content-Type'] = 'application/json'

        // Gives up on a stalled connection, so the caller can retry. A controller rather
        // than AbortSignal.timeout(), which React Native doesn't have.
        const controller = opts.timeoutMs ? new AbortController() : undefined
        const timer = controller && setTimeout(() => controller.abort(), opts.timeoutMs)

        try {
            const res = await fetch(buildUrl(baseUrl, endpoint, opts.query), {
                method,
                headers,
                body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
                // Lets a request finish even if the page is being hidden or closed.
                keepalive: opts.keepalive,
                signal: controller?.signal,
            })

            if (!res.ok) {
                const body = await res.text().catch(() => '')
                if (res.status === 401) onUnauthorized?.(token)
                throw new ApiError(res.status, `${method} ${endpoint} → ${res.status}`, body)
            }

            // Some endpoints (POST/DELETE) return empty bodies.
            const text = await res.text()
            return (text ? JSON.parse(text) : undefined) as T
        } finally {
            clearTimeout(timer)
        }
    }

    return {
        get: <T>(endpoint: string, query?: Query) => request<T>('GET', endpoint, { query }),
        post: <T>(endpoint: string, body?: unknown) => request<T>('POST', endpoint, { body }),
        put: <T>(endpoint: string, body?: unknown) => request<T>('PUT', endpoint, { body }),
        delete: (endpoint: string, query?: Query) => request<void>('DELETE', endpoint, { query }),
        request,
    }
}

export type ApiClient = ReturnType<typeof createApiClient>
