// "Add milk to Soupson." Siri runs the Swift in app-intents/, which hands what was said to
// useSiriRequests and waits for it to be done.
import { onlineManager, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { requireOptionalNativeModule } from 'expo'
import * as AppIntents from 'expo-app-intents'
import { useEffect, useRef } from 'react'
import { PANTRY_PATCH } from '@shared/offline'
import { findByName } from '@shared/pantryHelper'
import type { PantryItem } from '@shared/types'
import { usePantry } from './household'
import { siriNames } from './siriNames'

/** app-intents/AppIntentsSetup.swift. Null on Android and on the web. */
const requests = requireOptionalNativeModule<{
    setListening: (listening: boolean) => Promise<void>
    finish: (id: string, sent: boolean) => Promise<void>
}>('AppIntentsSetup')

const quietly = (work: Promise<unknown> | undefined) => void work?.catch(() => {})

/** The names Siri can pick out of a sentence. Anything else, it asks for. */
export function teachSiri(items: PantryItem[]) {
    const entities = siriNames(items).map((name) => ({ id: name, title: name }))
    quietly(AppIntents.setEntityCatalogAsync('listItem', entities))
}

/** Carries out what Siri was asked for, now or while the app was closed. */
export function useSiriRequests() {
    const pantry = usePantry()
    const queryClient = useQueryClient()
    const latest = useRef(pantry)
    useEffect(() => {
        latest.current = pantry
    })

    const { ready } = pantry
    useEffect(() => {
        if (!ready || !requests) return
        /** Each request is removed as it's done, but may be reported more than once. */
        const done = new Set<string>()
        const carryOut = async () => {
            for (const { id, name, params } of await AppIntents.getPendingInvocationsAsync()) {
                if (done.has(id)) continue
                done.add(id)
                const item = name === 'addToList' ? String(params.name ?? '').trim() : ''
                if (item) addToList(latest.current, item)
                await AppIntents.removePendingInvocationAsync(id)
                // Keeps iOS from suspending the app before the change is sent.
                quietly(changesSent(queryClient).then((sent) => requests?.finish(id, sent)))
            }
        }
        const subscription = AppIntents.addAppIntentListener(() => quietly(carryOut()))
        quietly(requests.setListening(true))
        quietly(carryOut())
        return () => {
            subscription.remove()
            quietly(requests?.setListening(false))
        }
    }, [ready, queryClient])
}

/** As typing it in the list's add field does. */
function addToList(pantry: ReturnType<typeof usePantry>, name: string) {
    const wanted = { isInShoppingList: true, isInStock: false }
    const known = findByName(pantry.items, name)
    if (known) pantry.update(known, wanted)
    else pantry.add(name, wanted)
}

/** Resolves once every list change has reached soupi (true), or can't for now (false). */
function changesSent(queryClient: QueryClient): Promise<boolean> {
    return new Promise((resolve) => {
        const cache = queryClient.getMutationCache()
        const finish = (sent: boolean) => {
            clearTimeout(tooLong)
            unsubscribe()
            resolve(sent)
        }
        const check = () => {
            if (queryClient.isMutating({ mutationKey: PANTRY_PATCH }) === 0) finish(true)
            else if (!onlineManager.isOnline()) finish(false)
        }
        // Siri waits for 8 seconds (AddToListIntent.swift).
        const tooLong = setTimeout(() => finish(false), 7000)
        const unsubscribe = cache.subscribe(check)
        check()
    })
}
