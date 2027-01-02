// Tells TanStack Query about the phone: whether it's online, and whether the app is on
// screen (it refetches on return, and holds retries while in the background).
import * as Network from 'expo-network'
import { focusManager, onlineManager } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

let online: boolean | undefined
const listeners = new Set<() => void>()

function report(state: Network.NetworkState) {
    online = state.isConnected !== false && state.isInternetReachable !== false
    onlineManager.setOnline(online)
    listeners.forEach((listener) => listener())
}

/** Start watching; call once, before anything is fetched. */
export function watchDevice() {
    Network.addNetworkStateListener(report)
    const check = () => void Network.getNetworkStateAsync().then(report, () => {})
    check()
    AppState.addEventListener('change', (state) => {
        focusManager.setFocused(state === 'active')
        // A change while the app was suspended may not have been reported.
        if (state === 'active') check()
    })
}

/** Whether the phone has a connection; undefined until it has said. */
export function useOnline(): boolean | undefined {
    return useSyncExternalStore(
        (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        () => online,
    )
}

/** Runs an effect only while the app is on screen. The effect must be stable. */
export function useWhileActive(effect: (signal: AbortSignal) => void) {
    useEffect(() => {
        let controller: AbortController | null = null
        const update = (state: string | null | undefined) => {
            // 'inactive' is a passing state (a call, the app switcher): change nothing.
            if (state === 'active' && !controller) {
                controller = new AbortController()
                effect(controller.signal)
            } else if (state === 'background') {
                controller?.abort()
                controller = null
            }
        }
        update(AppState.currentState)
        const subscription = AppState.addEventListener('change', update)
        return () => {
            subscription.remove()
            controller?.abort()
        }
    }, [effect])
}
