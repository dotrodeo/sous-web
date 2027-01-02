import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Usage } from '@shared/cooking'
import { pressedStyle, radius, size, space, type, useTheme } from '../theme'

interface UsageRowProps {
    /** The pantry item that may be low or used up. */
    name: string
    /** What the row says, if it isn't the item's name. */
    line?: string
    hint?: string
    usage: Usage[number] | undefined
    onToggle: (value: 'low' | 'out') => void
}

/** Something that was cooked with: still some, running low or used up. */
export function UsageRow({ name, line, hint, usage, onToggle }: UsageRowProps) {
    const theme = useTheme()
    return (
        <View style={[styles.used, { borderColor: theme.line }]}>
            <View style={{ flex: 1 }}>
                <Text style={[type('body'), { color: theme.ink }]}>{line ?? name}</Text>
                {hint && <Text style={[type('small'), { color: theme.ink60 }]}>{hint}</Text>}
            </View>
            {(['low', 'out'] as const).map((value) => (
                <UsagePill
                    key={value}
                    value={value}
                    name={name}
                    on={usage === value}
                    onPress={() => onToggle(value)}
                />
            ))}
        </View>
    )
}

interface UsagePillProps {
    value: 'low' | 'out'
    name: string
    on: boolean
    onPress: () => void
}

function UsagePill({ value, name, on, onPress }: UsagePillProps) {
    const theme = useTheme()
    const label = value === 'low' ? 'low' : 'used up'
    const [fill, color] = !on
        ? [theme.chip, theme.ink60]
        : value === 'low'
          ? [theme.partial, theme.onBrand]
          : [theme.alertSoft, theme.alert]
    return (
        <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${name} is ${label}`}
            onPress={onPress}
            style={({ pressed }) => [
                styles.pill,
                { backgroundColor: fill },
                pressed && pressedStyle,
            ]}
        >
            <Text style={[type('small', 'semibold'), { color }]}>{label}</Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    used: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: size.row,
        paddingVertical: space.sm,
        borderTopWidth: 1,
    },
    pill: {
        minHeight: size.tap,
        justifyContent: 'center',
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
    },
})
