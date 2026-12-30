import { MutationObserver, QueryClient, QueryObserver, onlineManager } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, createApiClient, type ApiClient } from '../api'
import { staleQueryKeys, type SSEEvent } from '../householdEvents'
import {
    LIST_CLEAR,
    PANTRY_PATCH,
    keepOffline,
    registerListChanges,
    withPendingChanges,
    type PantryPatchVars,
} from '../offline'
import type { Pantry, User } from '../types'
import { fetchUser, resolveHousehold } from '../user'
import { item } from './builders'

describe('createApiClient', () => {
    const fetchMock = vi.fn<typeof fetch>()
    beforeEach(() => vi.stubGlobal('fetch', fetchMock))
    afterEach(() => {
        vi.unstubAllGlobals()
        fetchMock.mockReset()
    })
    const client = (onUnauthorized = vi.fn()) =>
        createApiClient({
            baseUrl: 'https://api.test/',
            getToken: async () => 'tok',
            onUnauthorized,
        })

    it('sends the token, the query and a JSON body', async () => {
        fetchMock.mockImplementation(async () => new Response('{"ok":true}'))
        expect(await client().get('/x', { url: 'https://a.b/?c=d', skip: undefined })).toEqual({
            ok: true,
        })
        await client().post('/x', { a: 1 })
        const [[url, get], [, post]] = fetchMock.mock.calls
        expect(url).toBe('https://api.test/x?url=https%3A%2F%2Fa.b%2F%3Fc%3Dd')
        expect(get?.headers).toEqual({ Authorization: 'Bearer tok' })
        expect(post).toMatchObject({ method: 'POST', body: '{"a":1}' })
    })

    it('returns undefined for an empty body', async () => {
        fetchMock.mockResolvedValue(new Response(''))
        expect(await client().get('/x')).toBeUndefined()
    })

    it('throws ApiError and reports the refused token on a 401 only', async () => {
        const refused = vi.fn()
        fetchMock.mockResolvedValueOnce(new Response('nope', { status: 401 }))
        await expect(client(refused).get('/x')).rejects.toMatchObject({ status: 401, body: 'nope' })
        fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }))
        await expect(client(refused).get('/x')).rejects.toBeInstanceOf(ApiError)
        expect(refused.mock.calls).toEqual([['tok']])
    })

    it('gives up on a stalled request', async () => {
        fetchMock.mockImplementation(
            (_url, init) =>
                new Promise((_resolve, reject) => {
                    init!.signal!.addEventListener('abort', () => reject(new Error('aborted')))
                }),
        )
        await expect(client().request('GET', '/x', { timeoutMs: 5 })).rejects.toThrow('aborted')
    })
})

describe('fetchUser', () => {
    const user = { id: 'u', defaultHouseholdId: 2, households: [{ id: 1 }, { id: 2 }] } as User

    it('creates the user on a 404, and only then', async () => {
        const api = { get: vi.fn(), post: vi.fn().mockResolvedValue(user) }
        api.get.mockRejectedValueOnce(new ApiError(404, 'no user'))
        expect(await fetchUser(api as unknown as ApiClient)).toBe(user)
        api.get.mockRejectedValueOnce(new ApiError(429, 'slow down'))
        await expect(fetchUser(api as unknown as ApiClient)).rejects.toMatchObject({ status: 429 })
        expect(api.post).toHaveBeenCalledTimes(1)
    })

    it('picks the default household', () => {
        expect(resolveHousehold(user)?.id).toBe(2)
        expect(resolveHousehold({ ...user, defaultHouseholdId: 9 })?.id).toBe(1)
        expect(resolveHousehold(undefined)).toBeUndefined()
    })
})

describe('staleQueryKeys', () => {
    const keys = (type: SSEEvent['type']) =>
        staleQueryKeys({ type, from: null, message: null }, 7).map((k) => k.join(':'))

    it('refreshes what each event changes', () => {
        expect(keys('recipe_update')).toEqual(['recipes:7', 'recipe:7', 'recipeTags:7', 'plan:7'])
        expect(keys('recipe_delete')).toEqual(keys('recipe_update'))
        expect(keys('pantry_update')).toEqual(['pantry:7', 'ingredientLinks:7', 'swapGroups:7'])
        expect(keys('category_update')).toEqual(['pantry:7', 'categories:7'])
        expect(keys('user_update')).toEqual(['user'])
        expect(keys(null)).toEqual([])
    })
})

describe('queued list changes', () => {
    const qc = new QueryClient()
    const request = vi.fn()
    const post = vi.fn()
    const milk = item(1, 'milk', { isInShoppingList: true, isInStock: false })
    const eggs = item(2, 'eggs', { isInShoppingList: true, isInStock: true })
    const cached = () => qc.getQueryData<Pantry>(['pantry', 7])!.pantryItems
    const check = (id: number, isInStock: boolean): PantryPatchVars => ({
        householdId: 7,
        pantryId: 3,
        patch: { id, name: 'x', isInStock },
    })
    const mutate = (mutationKey: readonly string[], vars: object) =>
        new MutationObserver<unknown, Error, object>(qc, { mutationKey }).mutate(vars)

    beforeEach(() => {
        qc.clear()
        request.mockReset().mockResolvedValue({ removed: 1 })
        post.mockReset().mockResolvedValue({})
        registerListChanges(qc, { post, request } as unknown as ApiClient)
        qc.setQueryData(['pantry', 7], { id: 3, pantryItems: [milk, eggs] })
    })
    afterEach(() => onlineManager.setOnline(true))

    it('shows offline changes at once and sends them in order when back online', async () => {
        onlineManager.setOnline(false)
        const sent = [mutate(PANTRY_PATCH, check(1, true)), mutate(PANTRY_PATCH, check(1, false))]
        await vi.waitFor(() => expect(qc.isMutating()).toBe(2))
        sent.push(mutate(PANTRY_PATCH, check(1, true)))
        await vi.waitFor(() => expect(cached()[0].isInStock).toBe(true))
        expect(post).not.toHaveBeenCalled()

        onlineManager.setOnline(true)
        await qc.resumePausedMutations()
        await Promise.all(sent)
        expect(post.mock.calls.map(([, body]) => body.isInStock)).toEqual([true, false, true])
    })

    it('clears checked items as one request', async () => {
        await mutate(LIST_CLEAR, { householdId: 7, pantryId: 3, itemIds: [2] })
        expect(cached().map((i) => i.isInShoppingList)).toEqual([true, false])
        expect(request).toHaveBeenCalledTimes(1)
        expect(request.mock.calls[0][2].body).toEqual({ itemIds: [2] })
    })

    it('keeps queued changes on top of a reloaded pantry, until they are answered', async () => {
        const fresh = { id: 3, pantryItems: [milk, eggs] } as Pantry
        const inStock = () => withPendingChanges(qc, 7, fresh).pantryItems!.map((i) => i.isInStock)
        onlineManager.setOnline(false)
        const sent = mutate(PANTRY_PATCH, check(1, true))
        await vi.waitFor(() => expect(inStock()).toEqual([true, true]))
        expect(withPendingChanges(qc, 8, fresh)).toBe(fresh)

        // Refused: the reload that follows shows the truth.
        post.mockRejectedValue(new ApiError(400, 'bad'))
        const reload = new QueryObserver(qc, { queryKey: ['pantry', 7], queryFn: inStock })
        const stop = reload.subscribe(() => {})
        onlineManager.setOnline(true)
        await qc.resumePausedMutations()
        await expect(sent).rejects.toMatchObject({ status: 400 })
        expect(reload.getCurrentResult().data).toEqual([false, true])
        stop()
    })

    it('does not retry a change soupi refused', async () => {
        post.mockRejectedValue(new ApiError(400, 'bad'))
        await expect(mutate(PANTRY_PATCH, check(1, true))).rejects.toMatchObject({ status: 400 })
        expect(post).toHaveBeenCalledTimes(1)
    })

    it('keeps household data offline, not AI ideas', () => {
        expect(keepOffline(['pantry', 7])).toBe(true)
        expect(keepOffline(['mealIdeas', 7])).toBe(false)
    })
})
