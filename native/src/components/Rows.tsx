import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { pressedStyle, radius, shadow, size, space, type, useTheme } from '../theme'
import { Icon, type IconName } from './Icon'

interface SectionTitleProps {
    icon?: string
    title: string
    count: number
    /** A button at the end. */
    children?: ReactNode
}

export function SectionTitle({ icon, title, count, children }: SectionTitleProps) {
    const theme = useTheme()
    return (
        <View style={styles.section}>
            <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={title}
                style={styles.sectionWords}
            >
                {icon !== undefined && <Text style={styles.emoji}>{icon}</Text>}
                <Text style={[styles.sectionText, { color: theme.ink60 }]}>{title}</Text>
                <Text style={[styles.count, { color: theme.ink40 }]}>{count}</Text>
            </View>
            {children}
        </View>
    )
}

/** How much of a recipe or meal is in the kitchen: 0 all, 1 some, 2 none. */
export function Dot({ readiness }: { readiness: 0 | 1 | 2 }) {
    const theme = useTheme()
    const color = [theme.stocked, theme.partial, theme.out][readiness]
    return <View style={[styles.dot, { backgroundColor: color }]} />
}

interface OptionRowProps {
    label: string
    hint?: string
    /** What the row does, when its words don't say. */
    accessibilityLabel?: string
    selected?: boolean
    enabled?: boolean
    onPress: () => void
    /** Ahead of the words. */
    before?: ReactNode
    /** At the end, next to what can be pressed. */
    children?: ReactNode
}

/** One of a list to pick from, in a sheet. */
export function OptionRow({ label, hint, selected, enabled = true, ...props }: OptionRowProps) {
    const theme = useTheme()
    return (
        <View style={[styles.option, { borderColor: theme.line }]}>
            <Pressable
                accessibilityRole={selected === undefined ? 'button' : 'radio'}
                accessibilityState={{ checked: selected, disabled: !enabled }}
                accessibilityLabel={props.accessibilityLabel}
                disabled={!enabled}
                onPress={props.onPress}
                style={({ pressed }) => [styles.optionBody, pressed && pressedStyle]}
            >
                {props.before}
                <View style={{ flex: 1 }}>
                    <Text
                        style={[
                            type('body', 'medium'),
                            { color: selected ? theme.accent : theme.ink },
                        ]}
                    >
                        {label}
                    </Text>
                    {hint !== undefined && (
                        <Text style={[type('small'), { color: theme.ink60 }]}>{hint}</Text>
                    )}
                </View>
                {selected && <Icon name="check" size={18} color={theme.accent} />}
            </Pressable>
            {props.children}
        </View>
    )
}

/** One row of a rounded card made of rows. */
export function CardRow(props: { first: boolean; last: boolean; children: ReactNode }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.line },
                props.first && styles.first,
                props.last && styles.last,
            ]}
        >
            {!props.first && <View style={{ height: 1, backgroundColor: theme.line }} />}
            <View style={styles.row}>{props.children}</View>
        </View>
    )
}

/** The circle that says checked, in stock or low by its color; empty without one. */
export function Mark({ fill, color }: { fill?: string; color?: string }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.mark,
                { borderColor: theme.out },
                fill !== undefined && { borderWidth: 0, backgroundColor: fill },
            ]}
        >
            {fill !== undefined && <Icon name="check" size={12} color={color ?? theme.onAccent} />}
        </View>
    )
}

/** A short fact about a row: a quantity, or 'low' in yellow. */
export function Badge({ children, tone }: { children: string; tone?: 'low' }) {
    const theme = useTheme()
    return (
        <Text
            style={[
                styles.badge,
                tone === 'low'
                    ? [styles.low, { color: theme.onBrand, backgroundColor: theme.partial }]
                    : { color: theme.ink60, backgroundColor: theme.chip },
            ]}
        >
            {children}
        </Text>
    )
}

/** An icon on a soft square: on the list, or expiring. */
export function Tile({ icon, tone }: { icon: IconName; tone: 'accent' | 'alert' }) {
    const theme = useTheme()
    return (
        <View
            style={[
                styles.tile,
                { backgroundColor: tone === 'alert' ? theme.alertSoft : theme.accentSoft },
            ]}
        >
            <Icon name={icon} size={16} color={tone === 'alert' ? theme.alert : theme.accent} />
        </View>
    )
}

const styles = StyleSheet.create({
    section: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: space.xs,
        paddingTop: space.xxl,
        paddingBottom: space.md,
    },
    sectionWords: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
    emoji: type('title'),
    dot: { width: 18, height: 18, borderRadius: radius.pill },
    option: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
    optionBody: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingVertical: space.sm,
    },
    sectionText: type('body', 'semibold'),
    count: type('small', 'medium'),
    card: { borderLeftWidth: 1, borderRightWidth: 1, paddingHorizontal: space.lg },
    first: {
        borderTopWidth: 1,
        borderTopLeftRadius: radius.card,
        borderTopRightRadius: radius.card,
    },
    last: {
        borderBottomWidth: 1,
        borderBottomLeftRadius: radius.card,
        borderBottomRightRadius: radius.card,
        boxShadow: shadow.card,
    },
    // A button at the end of a row lines its icon up with the divider, not its tap area.
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: size.row,
        marginRight: -space.md,
    },
    mark: {
        width: size.mark,
        height: size.mark,
        borderRadius: radius.pill,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        ...type('small', 'semibold'),
        paddingHorizontal: space.md,
        paddingVertical: space.xs,
        borderRadius: radius.pill,
        overflow: 'hidden',
    },
    low: { ...type('caption', 'bold'), paddingHorizontal: space.sm, paddingVertical: space.xxs },
    tile: {
        width: size.tile,
        height: size.tile,
        borderRadius: radius.small,
        alignItems: 'center',
        justifyContent: 'center',
    },
})
