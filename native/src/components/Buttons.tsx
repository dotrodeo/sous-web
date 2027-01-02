import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native'
import { pressedStyle, radius, shadow, size, space, type, useTheme, type Theme } from '../theme'
import { Icon, type IconName } from './Icon'

interface IconButtonProps {
    icon: IconName
    label: string
    color: string
    onPress: () => void
    size?: number
}

/** An icon on its own, such as at the end of a row. */
export function IconButton({ icon, label, color, onPress, size: iconSize }: IconButtonProps) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            style={({ pressed }) => [styles.icon, pressed && pressedStyle]}
        >
            <Icon name={icon} color={color} size={iconSize} />
        </Pressable>
    )
}

interface RoundButtonProps {
    icon: IconName
    label: string
    onPress: () => void
    /** 'action' for what the screen is for, 'surface' for the rest, 'quiet' to close a sheet. */
    kind?: 'action' | 'surface' | 'quiet'
}

export function RoundButton({ icon, label, onPress, kind = 'action' }: RoundButtonProps) {
    const theme = useTheme()
    const quiet = kind === 'quiet'
    const look = {
        action: { fill: theme.accentFill, icon: theme.onAccent, shadow: shadow.action },
        surface: { fill: theme.surface, icon: theme.ink, shadow: shadow.card },
        quiet: { fill: theme.chip, icon: theme.ink60, shadow: undefined },
    }[kind]
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            hitSlop={quiet ? space.xs : undefined}
            style={({ pressed }) => [
                styles.round,
                quiet && styles.quiet,
                { backgroundColor: look.fill, boxShadow: look.shadow },
                pressed && pressedStyle,
            ]}
        >
            <Icon name={icon} size={quiet ? 15 : 22} color={look.icon} />
        </Pressable>
    )
}

const LOOKS = {
    /** The one thing a form is for. */
    primary: (theme: Theme) => ({ fill: theme.accentFill, text: theme.onAccent }),
    /** What else the screen is for, next to the primary one. */
    soft: (theme: Theme) => ({ fill: theme.accentSoft, text: theme.accent }),
    danger: (theme: Theme) => ({ fill: theme.alertSoft, text: theme.alert }),
    /** Words alone, for what's less likely to be wanted. */
    plain: (theme: Theme) => ({ fill: undefined, text: theme.accent }),
}

interface ButtonProps {
    label: string
    onPress: () => void
    look?: keyof typeof LOOKS
    icon?: IconName
    enabled?: boolean
    busy?: boolean
    /** 'block' fills the width; 'pill' is the save button in a sheet's header. */
    shape?: 'block' | 'pill' | 'inline'
    style?: ViewStyle
}

export function Button(props: ButtonProps) {
    const { label, onPress, look = 'primary', icon, enabled = true, busy, shape = 'block' } = props
    const theme = useTheme()
    const { fill, text } = LOOKS[look](theme)
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            disabled={!enabled || busy}
            onPress={onPress}
            style={({ pressed }) => [
                styles.button,
                styles[shape],
                { backgroundColor: fill },
                look === 'primary' && shape === 'block' && enabled && { boxShadow: shadow.action },
                !enabled ? { opacity: 0.4 } : pressed && pressedStyle,
                props.style,
            ]}
        >
            {busy ? (
                <ActivityIndicator color={text} />
            ) : (
                <>
                    {icon && <Icon name={icon} size={18} color={text} />}
                    <Text
                        style={[styles.label, shape === 'inline' && styles.small, { color: text }]}
                    >
                        {label}
                    </Text>
                </>
            )}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    icon: {
        width: size.tap,
        height: size.tap,
        alignItems: 'center',
        justifyContent: 'center',
    },
    round: {
        width: size.round,
        height: size.round,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quiet: { width: 40, height: 40 },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
    },
    block: { minHeight: size.field, borderRadius: radius.control, paddingHorizontal: space.xl },
    pill: { height: 40, minWidth: 92, borderRadius: radius.pill, paddingHorizontal: space.xl },
    inline: { minHeight: size.tap },
    label: type('body', 'semibold'),
    small: type('small', 'semibold'),
})
