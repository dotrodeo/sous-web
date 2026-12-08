// Demo mode ("try the demo"): soupi's POST /demo makes a throwaway household with
// sample data and returns a demo token, which stands in for the Clerk session
// until it expires (24 h) or the visitor leaves the demo. The session is kept in
// localStorage, so a reload stays in the demo. Read it with useDemoSession().

import { useSyncExternalStore } from 'react'

const KEY = 'sous.demo'
const BASE_URL = import.meta.env.VITE_API_BASE_URL

export interface DemoSession {
    token: string
    expiresAt: string
    /** The demo user's id (from the token), so the offline copy can tell accounts apart. */
    userId: string
}

const listeners = new Set<() => void>()
let cached: DemoSession | null | undefined
let expiryTimer: number | undefined

function read(): DemoSession | null {
    try {
        const raw = localStorage.getItem(KEY)
        if (!raw) return null
        const session = JSON.parse(raw) as DemoSession
        if (!session.token || new Date(session.expiresAt).getTime() <= Date.now()) return null
        return session
    } catch {
        return null
    }
}

function emit() {
    cached = read()
    window.clearTimeout(expiryTimer)
    if (cached) {
        // Leave the demo when it expires (soupi deletes it soon after).
        const ms = new Date(cached.expiresAt).getTime() - Date.now()
        expiryTimer = window.setTimeout(endDemo, Math.min(ms, 2 ** 31 - 1))
    }
    listeners.forEach((l) => l())
}

export function getDemoSession(): DemoSession | null {
    if (cached === undefined) emit()
    return cached ?? null
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

/** The current demo session, or null when not in the demo. */
export function useDemoSession(): DemoSession | null {
    return useSyncExternalStore(subscribe, getDemoSession, () => null)
}

/** The demo user id inside a token (`demo.<base64url payload>.<signature>`). */
function tokenUserId(token: string): string {
    try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        return (JSON.parse(atob(payload)) as { sub: string }).sub
    } catch {
        return ''
    }
}

function localToday(): string {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Asks soupi for a new demo household and switches to it. */
export async function startDemo(): Promise<void> {
    const res = await fetch(`${BASE_URL.replace(/\/$/, '')}/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Plan days are dated from the visitor's today.
        body: JSON.stringify({ today: localToday() }),
    })
    if (!res.ok) {
        const message =
            res.status === 429 || res.status === 503
                ? 'the demo is busy right now. try again in a little while.'
                : 'couldn’t start the demo. try again in a moment.'
        throw new Error(message)
    }
    const { token, expiresAt } = (await res.json()) as { token: string; expiresAt: string }
    const session: DemoSession = { token, expiresAt, userId: tokenUserId(token) }
    localStorage.setItem(KEY, JSON.stringify(session))
    emit()
}

/** Leaves the demo (its data stays on soupi until it expires). */
export function endDemo(): void {
    localStorage.removeItem(KEY)
    emit()
}

export function isDemoToken(token: string | null): boolean {
    return token?.startsWith('demo.') ?? false
}

// The welcome note shows once per demo (keyed by the demo user).
const WELCOME_SEEN_KEY = 'sous.demo.welcomed'
export const demoWelcomeSeen = (userId: string) => localStorage.getItem(WELCOME_SEEN_KEY) === userId
export const markDemoWelcomeSeen = (userId: string) =>
    localStorage.setItem(WELCOME_SEEN_KEY, userId)

if (typeof window !== 'undefined') {
    // Another tab started or left the demo.
    window.addEventListener('storage', (e) => {
        if (e.key === KEY) emit()
    })
}
