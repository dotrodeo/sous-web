import { router } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'
import { useOnline } from './device'

/** Runs a change that needs a connection, then closes the sheet it was made in, or does
 *  something else instead (`done`). */
export function useSave() {
    const online = useOnline()
    const [saving, setSaving] = useState(false)
    const save = async (change: () => Promise<unknown>, done: () => void = () => router.back()) => {
        if (saving) return
        if (online === false) {
            Alert.alert('you’re offline', 'this needs a connection. try again when you’re back.')
            return
        }
        setSaving(true)
        try {
            await change()
            done()
        } catch {
            Alert.alert('couldn’t save', 'check your connection and try again.')
        } finally {
            setSaving(false)
        }
    }
    return { saving, save }
}
