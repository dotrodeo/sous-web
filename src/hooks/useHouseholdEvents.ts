import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { staleQueryKeys, type SSEEvent } from '@shared/householdEvents'
import { subscribeToHouseholdEvents } from '../lib/sse'
import { useActiveHousehold } from './useUser'
import { useSession } from './useSession'

/**
 * Subscribes to the household SSE stream and invalidates the affected queries
 * as events arrive, keeping every household member's data live. Mirrors the
 * per-ViewModel `listen()` methods in sous-swift, consolidated into one stream.
 *
 * Note: like the Swift app, we refresh on all events including our own — the
 * server's `event.from` could later be used to skip self-originated updates.
 */
export function useHouseholdEvents() {
    const household = useActiveHousehold()
    const householdId = household?.id
    const { getToken } = useSession()
    const qc = useQueryClient()

    useEffect(() => {
        if (householdId == null) return

        const controller = new AbortController()

        function handle(event: SSEEvent) {
            for (const queryKey of staleQueryKeys(event, householdId!)) {
                qc.invalidateQueries({ queryKey })
            }
        }

        subscribeToHouseholdEvents({
            householdId,
            getToken: () => getToken(),
            signal: controller.signal,
            onEvent: handle,
        }).catch(() => {
            // Aborts and fatal errors land here; nothing to do.
        })

        return () => controller.abort()
    }, [householdId, getToken, qc])
}
