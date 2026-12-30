// Built into the app from .env.local (see .env.example).
function required(name: string, value: string | undefined): string {
    if (!value) throw new Error(`Missing ${name} (set it in native/.env.local)`)
    return value
}

export const CLERK_PUBLISHABLE_KEY = required(
    'EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY',
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
)
export const API_BASE_URL = required(
    'EXPO_PUBLIC_API_BASE_URL',
    process.env.EXPO_PUBLIC_API_BASE_URL,
).replace(/\/$/, '')
