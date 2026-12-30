import { describe, expect, it } from 'vitest'
import { resolveSession, tokenExpired, type SessionInputs } from '../src/lib/session'

const session = (inputs: Partial<SessionInputs>) =>
    resolveSession({
        clerkReady: false,
        clerkUserId: null,
        savedUserId: null,
        online: true,
        ...inputs,
    })

describe('resolveSession', () => {
    it('waits only for the phone’s own storage', () => {
        expect(session({ savedUserId: undefined })).toEqual({ status: 'starting' })
    })

    it('opens for the last user before Clerk loads, with or without signal', () => {
        const opened = { status: 'signedIn', userId: 'a', confirmed: false }
        expect(session({ savedUserId: 'a', online: false })).toEqual(opened)
        expect(session({ savedUserId: 'a', online: undefined })).toEqual(opened)
        expect(session({ savedUserId: 'a' })).toEqual(opened)
    })

    it('ignores a "signed out" from Clerk while offline', () => {
        for (const online of [false, undefined]) {
            expect(session({ savedUserId: 'a', clerkReady: true, online }).status).toBe('signedIn')
        }
    })

    it('forgets the saved user once Clerk can say they are signed out', () => {
        expect(session({ savedUserId: 'a', clerkReady: true }).status).toBe('forget')
        expect(session({ savedUserId: null, clerkReady: true }).status).toBe('signedOut')
    })

    it('forgets one account’s data before showing another’s', () => {
        const signedIn = { clerkReady: true, clerkUserId: 'b' }
        expect(session({ ...signedIn, savedUserId: 'a' }).status).toBe('forget')
        for (const savedUserId of ['b', null]) {
            expect(session({ ...signedIn, savedUserId })).toEqual({
                status: 'signedIn',
                userId: 'b',
                confirmed: true,
            })
        }
    })
})

describe('tokenExpired', () => {
    const token = (payload: object) =>
        `h.${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}.s`

    it('reads the expiry', () => {
        expect(tokenExpired(token({ exp: 100, name: '~~~???>>>' }), 100_000)).toBe(true)
        expect(tokenExpired(token({ exp: 101 }), 100_000)).toBe(false)
        expect(tokenExpired(token({}))).toBe(false)
        expect(tokenExpired('not-a-token')).toBe(false)
    })
})
