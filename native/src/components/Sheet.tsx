import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedRef } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, space, type, useTheme } from '../theme'
import { Button, RoundButton } from './Buttons'
import { ScrollContext } from './scroll'

interface SheetProps {
    title: string
    /** Saves and closes. Without it the sheet can only be closed. */
    onSave?: () => void
    canSave?: boolean
    saving?: boolean
    saveLabel?: string
    children: ReactNode
}

/** A screen that slides up over the tabs. */
export function Sheet({ title, children, onSave, ...save }: SheetProps) {
    const { canSave = true, saving, saveLabel = 'save' } = save
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    const scroll = useAnimatedRef<Animated.ScrollView>()
    // On iPhone the sheet starts below the status bar; on Android it covers the screen.
    const ios = Platform.OS === 'ios'
    return (
        <View style={{ flex: 1, backgroundColor: theme.surface }}>
            <View style={[styles.header, { paddingTop: (ios ? 0 : insets.top) + space.sm }]}>
                <View style={[styles.grabber, { backgroundColor: ios ? theme.out : undefined }]} />
                <View style={styles.bar}>
                    <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
                        {title}
                    </Text>
                    <RoundButton
                        icon="close"
                        label={onSave ? 'cancel' : 'close'}
                        kind="quiet"
                        onPress={() => router.back()}
                    />
                    {onSave && (
                        <Button
                            label={saveLabel}
                            shape="pill"
                            onPress={onSave}
                            enabled={canSave}
                            busy={saving}
                        />
                    )}
                </View>
            </View>
            <Animated.ScrollView
                ref={scroll}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={{
                    paddingHorizontal: space.xl,
                    paddingBottom: insets.bottom + space.xxl,
                }}
            >
                <ScrollContext value={scroll}>{children}</ScrollContext>
            </Animated.ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    header: { paddingHorizontal: space.xl, paddingBottom: space.sm },
    grabber: {
        alignSelf: 'center',
        width: 40,
        height: 5,
        borderRadius: radius.pill,
        marginBottom: space.md,
    },
    bar: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    title: { ...type('heading', 'bold'), flex: 1 },
})
