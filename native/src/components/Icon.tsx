import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ColorValue } from 'react-native'

/** The outlined symbols closest to the web app's icons: SF Symbols on iPhone, Material
 *  Symbols on Android. Use the same name for the same thing as the web app does. */
const ICONS = {
    add: { ios: 'plus', android: 'add', web: 'add' },
    back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
    cart: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
    check: { ios: 'checkmark', android: 'check', web: 'check' },
    clear: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
    close: { ios: 'xmark', android: 'close', web: 'close' },
    cook: { ios: 'frying.pan', android: 'skillet', web: 'skillet' },
    down: { ios: 'hand.thumbsdown', android: 'thumb_down', web: 'thumb_down' },
    edit: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
    expiring: { ios: 'calendar.badge.exclamationmark', android: 'event_busy', web: 'event_busy' },
    link: { ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' },
    next: { ios: 'chevron.right', android: 'arrow_forward', web: 'arrow_forward' },
    note: { ios: 'note.text', android: 'description', web: 'description' },
    pencil: { ios: 'pencil', android: 'edit', web: 'edit' },
    pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
    plan: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
    planAdd: { ios: 'calendar.badge.plus', android: 'edit_calendar', web: 'edit_calendar' },
    search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
    sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
    staple: { ios: 'repeat', android: 'repeat', web: 'repeat' },
    trash: { ios: 'trash', android: 'delete', web: 'delete' },
    unmatched: { ios: 'minus', android: 'remove', web: 'remove' },
    up: { ios: 'hand.thumbsup', android: 'thumb_up', web: 'thumb_up' },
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
