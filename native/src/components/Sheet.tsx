import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fonts, useTheme } from '../theme'

interface SheetProps {
    title: string
    /** Saves and closes. Without it the sheet only has "done". */
    onSave?: () => void
    canSave?: boolean
    children: ReactNode
}

/** A screen that slides up over the tabs. */
export function Sheet({ title, onSave, canSave = true, children }: SheetProps) {
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    // On iPhone the sheet starts below the status bar; on Android it covers the screen.
    const top = Platform.OS === 'ios' ? 12 : insets.top + 12
    return (
        <View style={{ flex: 1, backgroundColor: theme.canvas }}>
            <View style={[styles.header, { paddingTop: top }]}>
                <View style={styles.side}>
                    {onSave && <HeaderButton label="cancel" onPress={() => router.back()} />}
                </View>
                <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
                    {title}
                </Text>
                <View style={[styles.side, { alignItems: 'flex-end' }]}>
                    {onSave ? (
                        <HeaderButton label="save" onPress={onSave} enabled={canSave} strong />
                    ) : (
                        <HeaderButton label="done" onPress={() => router.back()} strong />
                    )}
                </View>
            </View>
            <ScrollView
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24 }}
            >
                {children}
            </ScrollView>
        </View>
    )
}

interface HeaderButtonProps {
    label: string
    onPress: () => void
    enabled?: boolean
    strong?: boolean
}

function HeaderButton({ label, onPress, enabled = true, strong }: HeaderButtonProps) {
    const theme = useTheme()
    return (
        <Pressable
            accessibilityRole="button"
            disabled={!enabled}
            onPress={onPress}
            hitSlop={8}
            style={({ pressed }) => [
                styles.button,
                { opacity: !enabled ? 0.35 : pressed ? 0.5 : 1 },
            ]}
        >
            <Text
                style={{
                    fontFamily: strong ? fonts.bold : fonts.regular,
                    fontSize: 18,
                    color: theme.accent,
                }}
            >
                {label}
            </Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
    side: { width: 80, alignItems: 'flex-start' },
    title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20 },
    button: { minHeight: 44, justifyContent: 'center' },
})
