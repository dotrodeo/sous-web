import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ColorValue } from 'react-native'

/** SF Symbols on iPhone, Material Symbols on Android. */
const ICONS = {
    add: { ios: 'plus', android: 'add', web: 'add' },
    cart: { ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' },
    check: { ios: 'checkmark', android: 'check', web: 'check' },
    clear: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
    edit: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
    expiring: { ios: 'calendar.badge.exclamationmark', android: 'event_busy', web: 'event_busy' },
    search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
    settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
    staple: { ios: 'arrow.triangle.2.circlepath', android: 'autorenew', web: 'autorenew' },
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
            weight="semibold"
            accessibilityElementsHidden
            importantForAccessibility="no"
        />
    )
}
