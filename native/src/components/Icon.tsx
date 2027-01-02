import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ColorValue } from 'react-native'

/** The outlined symbols closest to the web app's icons: SF Symbols on iPhone, Material
 *  Symbols on Android. Use the same name for the same thing as the web app does. */
const ICONS = {
    add: { ios: 'plus', android: 'add', web: 'add' },
    alerts: { ios: 'bell', android: 'notifications', web: 'notifications' },
    back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
    cart: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
    categories: {
        ios: 'list.bullet',
        android: 'format_list_bulleted',
        web: 'format_list_bulleted',
    },
    check: { ios: 'checkmark', android: 'check', web: 'check' },
    clear: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
    close: { ios: 'xmark', android: 'close', web: 'close' },
    cook: { ios: 'frying.pan', android: 'skillet', web: 'skillet' },
    down: { ios: 'hand.thumbsdown', android: 'thumb_down', web: 'thumb_down' },
    edit: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
    expiring: { ios: 'calendar.badge.exclamationmark', android: 'event_busy', web: 'event_busy' },
    grip: { ios: 'line.3.horizontal', android: 'drag_handle', web: 'drag_handle' },
    join: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner', web: 'qr_code_scanner' },
    leave: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
    link: { ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' },
    match: { ios: 'link', android: 'link', web: 'link' },
    next: { ios: 'chevron.right', android: 'arrow_forward', web: 'arrow_forward' },
    note: { ios: 'note.text', android: 'description', web: 'description' },
    pencil: { ios: 'pencil', android: 'edit', web: 'edit' },
    pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
    plan: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
    planAdd: { ios: 'calendar.badge.plus', android: 'edit_calendar', web: 'edit_calendar' },
    qr: { ios: 'qrcode', android: 'qr_code', web: 'qr_code' },
    search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
    send: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
    sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
    staple: { ios: 'repeat', android: 'repeat', web: 'repeat' },
    swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
    theme: { ios: 'moon', android: 'dark_mode', web: 'dark_mode' },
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
