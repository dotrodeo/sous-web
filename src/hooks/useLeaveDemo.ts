import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { endDemo } from '../lib/demo'
import { clearOfflineCache } from '../lib/offline'
import { disableAlerts } from '../lib/push'
import { clearTimers } from '../lib/timers'

/** Leaves the demo: drops this device's demo timers, alerts and saved data. */
export function useLeaveDemo() {
    const qc = useQueryClient()
    const navigate = useNavigate()
    return async () => {
        await disableAlerts()
        clearTimers()
        await clearOfflineCache(qc)
        endDemo()
        navigate('/', { replace: true })
    }
}
