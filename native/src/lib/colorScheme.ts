import { useEffect } from 'react'
import { Appearance } from 'react-native'
import { useHousehold } from './household'

/** Applies the theme saved on the user's account (set in the web app's settings). */
export function useSavedColorScheme() {
    const { user } = useHousehold()
    const saved = user.data?.themePreference
    useEffect(() => {
        Appearance.setColorScheme(saved === 'light' || saved === 'dark' ? saved : 'auto')
    }, [saved])
}
