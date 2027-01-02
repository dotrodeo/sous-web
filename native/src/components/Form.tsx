import type { ReactNode, Ref } from 'react'
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextInputInstance,
    type TextInputProps,
} from 'react-native'
import { radius, shadow, size, space, type, useTheme } from '../theme'

export function Label({ children }: { children: string }) {
    const theme = useTheme()
    return <Text style={[styles.label, { color: theme.ink60 }]}>{children}</Text>
}

export function Field(props: TextInputProps & { ref?: Ref<TextInputInstance> }) {
    const theme = useTheme()
    return (
        <TextInput
            placeholderTextColor={theme.ink40}
            autoCapitalize="none"
            {...props}
            style={[
                styles.field,
                { color: theme.ink, backgroundColor: theme.surface, borderColor: theme.line },
                props.style,
            ]}
        />
    )
}

interface ChoiceProps<T extends string> {
    options: readonly T[]
    value: T
    onChange: (value: T) => void
    /** Shares out the full width, for more or shorter options. */
    fill?: boolean
}

/** A few short options, one of them selected. */
export function Segmented<T extends string>({ options, value, onChange, fill }: ChoiceProps<T>) {
    const theme = useTheme()
    return (
        <View
            accessibilityRole="radiogroup"
            style={[styles.segments, { backgroundColor: theme.chip }]}
        >
            {options.map((option) => {
                const selected = option === value
                return (
                    <Pressable
                        key={option}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        onPress={() => onChange(option)}
                        hitSlop={{ top: space.sm, bottom: space.sm }}
                        style={[
                            styles.segment,
                            fill && { flex: 1, paddingHorizontal: 0 },
                            selected && {
                                backgroundColor: theme.raised,
                                boxShadow: shadow.raised,
                            },
                        ]}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                { color: selected ? theme.accent : theme.ink60 },
                            ]}
                        >
                            {option}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    )
}

interface ChipProps {
    label: string
    selected: boolean
    onPress: () => void
    /** Any number of them can be selected, rather than one. */
    multiple?: boolean
}

/** One of many options, in a wrapping row of them. */
export function Chip({ label, selected, onPress, multiple }: ChipProps) {
    const theme = useTheme()
    return (
        <Pressable
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: selected }}
            onPress={onPress}
            style={[
                styles.chip,
                {
                    borderColor: theme.accent,
                    backgroundColor: selected ? theme.accentFill : theme.surface,
                },
                selected && { borderColor: theme.accentFill },
            ]}
        >
            <Text style={[styles.chipText, { color: selected ? theme.onAccent : theme.accent }]}>
                {label}
            </Text>
        </Pressable>
    )
}

/** Chips in one line that scrolls sideways, to the edges of the screen. */
export function Rail({ children, inSheet }: { children: ReactNode; inSheet?: boolean }) {
    // The page's padding, which differs in a sheet.
    const edge = inSheet ? space.xl : space.lg
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ marginHorizontal: -edge }}
            contentContainerStyle={{ gap: space.sm, paddingHorizontal: edge }}
        >
            {children}
        </ScrollView>
    )
}

/** A setting's name with its control at the end, under a line. */
export function SettingRow(props: { label: string; hint?: string; children: ReactNode }) {
    const theme = useTheme()
    return (
        <View style={[styles.setting, { borderColor: theme.line }]}>
            <View style={{ flex: 1 }}>
                <Text style={[type('body'), { color: theme.ink }]}>{props.label}</Text>
                {props.hint && (
                    <Text style={[type('small'), { color: theme.ink60 }]}>{props.hint}</Text>
                )}
            </View>
            {props.children}
        </View>
    )
}

const styles = StyleSheet.create({
    label: { ...type('small', 'medium'), marginTop: space.xl, marginBottom: space.sm },
    field: {
        ...type('body'),
        textTransform: 'none',
        height: size.field,
        borderWidth: 1.5,
        borderRadius: radius.control,
        paddingHorizontal: space.lg,
    },
    segments: { flexDirection: 'row', borderRadius: radius.pill, padding: space.xs },
    segment: {
        minHeight: 36,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
    },
    segmentText: type('small', 'semibold'),
    chip: {
        minHeight: size.tap,
        justifyContent: 'center',
        paddingHorizontal: space.lg,
        borderWidth: 1.5,
        borderRadius: radius.pill,
    },
    chipText: type('body', 'medium'),
    setting: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: size.row,
        gap: space.md,
        borderTopWidth: 1,
        paddingVertical: space.sm,
    },
})
