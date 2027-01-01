import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ColorValue } from 'react-native'

/** The outlined symbols closest to the web app's icons: SF Symbols on iPhone, Material
 *  Symbols on Android. Use the same name for the same thing as the web app does. */
const ICONS = {
    add: { ios: 'plus', android: 'add', web: 'add' },
    cart: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
    check: { ios: 'checkmark', android: 'check', web: 'check' },
    clear: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
    close: { ios: 'xmark', android: 'close', web: 'close' },
    edit: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
    expiring: { ios: 'calendar.badge.exclamationmark', android: 'event_busy', web: 'event_busy' },
    search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
    settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
    staple: { ios: 'repeat', android: 'repeat', web: 'repeat' },
    trash: { ios: 'trash', android: 'delete', web: 'delete' },
} as const satisfies Record<string, SymbolViewProps['name']>

export type IconName = keyof typeof ICONS

interface IconProps {
    name: IconName
    color: ColorValue
    size?: number
}

export function Icon({ name, color, size = 22 }: IconProps) {
    return (
        <SymbolView
            name={ICONS[name]}
            size={size}
            tintColor={color}
            weight="medium"
            accessibilityElementsHidden
            importantForAccessibility="no"
        />
    )
}
