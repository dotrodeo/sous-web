import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Alert, Appearance } from 'react-native'
import type { User } from '@shared/types'
import { normalizeTheme, saveTheme, type ThemePreference } from '@shared/user'
import { api } from './client'
import { useHousehold } from './household'

const apply = (theme: ThemePreference) =>
    Appearance.setColorScheme(theme === 'system' ? 'auto' : theme)

/** Applies the theme saved on the user's account, here or in the web app's settings. */
export function useSavedColorScheme() {
    const { user } = useHousehold()
    const saved = normalizeTheme(user.data?.themePreference)
    useEffect(() => apply(saved), [saved])
}

/** The user's theme, and a way to change it that shows at once. */
export function useThemeSetting() {
    const queryClient = useQueryClient()
    const { user } = useHousehold()
    const theme = normalizeTheme(user.data?.themePreference)
    const show = (themePreference: ThemePreference) =>
        queryClient.setQueryData<User>(['user'], (now) => now && { ...now, themePreference })

    const change = async (wanted: ThemePreference) => {
        await queryClient.cancelQueries({ queryKey: ['user'] })
        show(wanted)
        try {
            await saveTheme(api, wanted)
        } catch {
            show(theme)
            Alert.alert('couldn’t save', 'check your connection and try again.')
        }
    }
    return { theme, change: (wanted: ThemePreference) => void change(wanted) }
}
