import { useIsFocused, useNavigation } from 'expo-router'
import { useEffect } from 'react'

/**
 * Colors the clock and battery over this screen: `dark` on the yellow header, or `auto` to
 * follow light and dark mode. iOS 27 only takes this from the stack's screens, so a tab sets
 * it on the screen that holds the tabs (`inTabs`).
 */
export function useStatusBar(statusBarStyle: 'dark' | 'auto', inTabs: boolean) {
    const navigation = useNavigation()
    const focused = useIsFocused()
    useEffect(() => {
        if (focused) (inTabs ? navigation.getParent() : navigation)?.setOptions({ statusBarStyle })
    }, [navigation, focused, inTabs, statusBarStyle])
}
