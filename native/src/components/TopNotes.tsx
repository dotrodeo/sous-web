import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ENDING_MS, formatRemaining, isPaused, isRunning, remainingMs } from '@shared/timers'
import type { Timer } from '@shared/timers'
import { cookTimers, useNow, useTimers } from '../lib/cookTimers'
import { useOnline } from '../lib/device'
import { useUnsentChanges } from '../lib/household'
import { pressedStyle, radius, shadow, size, space, type, useTheme } from '../theme'
import { Icon } from './Icon'

/** Over the top of every screen, between its round buttons: the timers, and whether
 *  changes are waiting to sync. */
export function TopNotes() {
    const insets = useSafeAreaInsets()
    const timers = useTimers()
    const now = useNow(timers.some(isRunning))
    return (
        <View pointerEvents="box-none" style={[styles.place, { top: insets.top + space.sm }]}>
            {timers.map((timer) => (
                <TimerNote key={timer.id} timer={timer} now={now} />
            ))}
            <SyncNote />
        </View>
    )
}

/** How long a timer's controls stay open after the last tap on them, in ms. */
const OPEN_FOR = 5000

/** A timer. Tapping it shows its controls for a while. */
function TimerNote({ timer, now }: { timer: Timer; now: number }) {
    const theme = useTheme()
    /** When its controls were last touched, while they're open. */
    const [touched, setTouched] = useState<number | null>(null)
    const open = touched != null
    useEffect(() => {
        if (touched == null) return
        const close = setTimeout(() => setTouched(null), OPEN_FOR)
        return () => clearTimeout(close)
    }, [touched])
    const paused = isPaused(timer)
    const remaining = remainingMs(timer, now)
    const time = timer.done ? 'done' : formatRemaining(remaining)
    const urgent = timer.done || (!paused && remaining <= ENDING_MS)
    const color = urgent ? theme.onAccent : theme.ink
    const control = urgent ? theme.glass : theme.chip

    const action = (label: string, onPress: () => void) => (
        <Pressable
            accessibilityRole="button"
            onPress={() => {
                onPress()
                setTouched(Date.now())
            }}
            style={({ pressed }) => [
                styles.action,
                { backgroundColor: control },
                pressed && pressedStyle,
            ]}
        >
            <Text style={[styles.actionText, { color }]}>{label}</Text>
        </Pressable>
    )

    return (
        <View
            accessibilityLiveRegion={timer.done ? 'assertive' : 'none'}
            style={[
                styles.timer,
                { backgroundColor: urgent ? theme.alert : theme.surface },
                open && { borderRadius: radius.card },
            ]}
        >
            <View style={styles.row}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    accessibilityLabel={`${timer.label} timer, ${paused ? `paused at ${time}` : time}`}
                    onPress={() => setTouched(open ? null : Date.now())}
                    style={styles.main}
                >
                    {paused && <Icon name="pause" size={13} color={theme.ink40} />}
                    <Text style={[styles.time, { color: paused ? theme.ink60 : color }]}>
                        {time}
                    </Text>
                    <Text
                        numberOfLines={1}
                        style={[styles.label, { color: urgent ? color : theme.ink60 }]}
                    >
                        {timer.label}
                    </Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${timer.done ? 'dismiss' : 'stop'} ${timer.label} timer`}
                    hitSlop={space.sm}
                    onPress={() => cookTimers.stop(timer.id)}
                    style={({ pressed }) => [
                        styles.stop,
                        { backgroundColor: control },
                        pressed && pressedStyle,
                    ]}
                >
                    <Icon name="close" size={12} color={urgent ? color : theme.ink60} />
                </Pressable>
            </View>
            {open && (
                <View style={styles.actions}>
                    {action('+1 min', () => cookTimers.addMinute(timer.id))}
                    {!timer.done &&
                        (paused
                            ? action('resume', () => cookTimers.resume(timer.id))
                            : action('pause', () => cookTimers.pause(timer.id)))}
                </View>
            )}
        </View>
    )
}

/** Says when the phone is offline, or changes are still on their way. */
function SyncNote() {
    const theme = useTheme()
    const online = useOnline()
    const waiting = useUnsentChanges()
    if (online !== false && waiting === 0) return null
    const offline = online === false
    const changes = `${waiting} change${waiting === 1 ? '' : 's'}`
    return (
        <Text
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={[
                styles.sync,
                {
                    color: theme.onAccent,
                    backgroundColor: offline ? theme.inverse : theme.accentFill,
                },
            ]}
        >
            {offline
                ? waiting
                    ? `offline · ${changes} waiting`
                    : 'offline · saved data'
                : `syncing ${changes}…`}
        </Text>
    )
}

/** Keeps clear of the round buttons at either end of the header. */
const SIDE = space.lg + size.round + space.sm

const styles = StyleSheet.create({
    place: {
        position: 'absolute',
        left: SIDE,
        right: SIDE,
        alignItems: 'center',
        gap: space.sm,
    },
    timer: {
        maxWidth: '100%',
        paddingLeft: space.lg,
        paddingRight: space.sm,
        borderRadius: radius.pill,
        boxShadow: shadow.floating,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: size.tap },
    main: {
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: size.tap,
    },
    time: { ...type('body', 'bold'), fontVariant: ['tabular-nums'] },
    label: { ...type('small'), flexShrink: 1 },
    stop: {
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
    },
    actions: {
        flexDirection: 'row',
        gap: space.sm,
        paddingRight: space.sm,
        paddingBottom: space.md,
    },
    action: {
        flex: 1,
        minHeight: size.tap,
        minWidth: 84,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
    },
    actionText: type('small', 'semibold'),
    sync: {
        ...type('small', 'semibold'),
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: radius.pill,
        overflow: 'hidden',
        boxShadow: shadow.floating,
    },
})
