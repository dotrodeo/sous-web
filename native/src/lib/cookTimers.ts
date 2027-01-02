// The app's cooking timers (lib/timers.ts), on the phone's own notifications and sound.
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
    createAudioPlayer,
    setAudioModeAsync,
    setIsAudioActiveAsync,
    type AudioPlayer,
} from 'expo-audio'
import * as Notifications from 'expo-notifications'
import { router, usePathname } from 'expo-router'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Alert, AppState, Linking, Platform, Vibration } from 'react-native'
import { isRunning, type Timer } from '@shared/timers'
import alarmSound from '../../assets/sounds/alarm.wav'
import { onTimerButton, timerActivities } from '../outside/timerActivity'
import { createLockScreenTimers, readTimerButton } from './lockScreenTimers'
import { createTimers } from './timers'

const CHANNEL = 'timers'
const HINT_KEY = 'soupson-timer-hint'

// On screen, the app rings the alarm itself and shows the timer.
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
})

/** Asks the first time. If the answer was no, says once what that means for timers. */
async function mayNotify(): Promise<boolean> {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
            name: 'timers',
            importance: Notifications.AndroidImportance.MAX,
            sound: 'alarm.wav',
        })
    }
    const now = await Notifications.getPermissionsAsync()
    if (now.granted) return true
    if (now.canAskAgain && (await Notifications.requestPermissionsAsync()).granted) return true
    if (!(await AsyncStorage.getItem(HINT_KEY))) {
        await AsyncStorage.setItem(HINT_KEY, '1')
        Alert.alert(
            'timers only ring while soupson is open',
            'to hear them when it’s closed, turn on notifications for soupson in settings.',
            [
                { text: 'not now', style: 'cancel' },
                { text: 'open settings', onPress: () => void Linking.openSettings() },
            ],
        )
    }
    return false
}

async function schedule(id: string) {
    if (!(await mayNotify())) return
    // It may have changed, or been stopped, while the phone was asking.
    const timer = cookTimers.get().find((t) => t.id === id)
    if (!timer || !isRunning(timer) || timer.endsAt <= Date.now()) return
    await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: {
            title: `timer done: ${timer.label}`.toLowerCase(),
            body: timer.detail.toLowerCase(),
            sound: 'alarm.wav',
            data: { recipeId: timer.recipeId },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: timer.endsAt,
            channelId: CHANNEL,
        },
    })
}

async function cancel(id: string) {
    await Notifications.cancelScheduledNotificationAsync(id)
    await Notifications.dismissNotificationAsync(id)
}

let player: AudioPlayer | undefined
const BUZZ = [0, 400, 200, 400, 1000]

async function ring() {
    Vibration.vibrate(BUZZ, true)
    // Like the phone's own timers, it rings with the silent switch on.
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' })
    // It may have been stopped already.
    if (!cookTimers.get().some((t) => t.done)) return
    await setIsAudioActiveAsync(true)
    player ??= createAudioPlayer(alarmSound)
    player.loop = true
    await player.seekTo(0)
    player.play()
}

const quietly = (work: Promise<unknown>) => void work.catch(() => {})

export const cookTimers = createTimers({
    storage: AsyncStorage,
    alerts: {
        schedule: (timer: Timer) => quietly(schedule(timer.id)),
        cancel: (id) => quietly(cancel(id)),
    },
    alarm: {
        ring: () => quietly(ring()),
        stop: () => {
            Vibration.cancel()
            if (!player?.playing) return
            player.pause()
            // Lets music that was turned down for it come back up.
            quietly(setIsAudioActiveAsync(false))
        },
    },
    isOnScreen: () => AppState.currentState !== 'background',
})

const buttons = {
    pause: cookTimers.pause,
    resume: cookTimers.resume,
    more: cookTimers.addMinute,
    stop: cookTimers.stop,
}

async function showOnLockScreen() {
    if (!timerActivities) return
    const lockScreen = createLockScreenTimers(timerActivities, AsyncStorage)
    await lockScreen.load(cookTimers.get())
    cookTimers.subscribe(() => lockScreen.sync(cookTimers.get()))
    // Anything that changed while it was loading.
    lockScreen.sync(cookTimers.get())
}

/** Starts them up; call once. */
export function watchTimers() {
    const loaded = cookTimers.load()
    void loaded.then(showOnLockScreen).catch(() => {})
    onTimerButton((target) => {
        const button = readTimerButton(target)
        if (button) void loaded.then(() => buttons[button.action](button.id))
    })
    AppState.addEventListener('change', (state) => {
        if (state === 'active') cookTimers.check()
    })
}

export function useTimers(): Timer[] {
    return useSyncExternalStore(cookTimers.subscribe, cookTimers.get)
}

/** The time now, kept up to date while a timer is running. */
export function useNow(running: boolean): number {
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        if (!running) return
        const update = () => setNow(Date.now())
        const first = setTimeout(update, 0)
        const timer = setInterval(update, 250)
        return () => {
            clearTimeout(first)
            clearInterval(timer)
        }
    }, [running])
    return now
}

let openPath = '/'

/** Where a tap on a timer's Lock Screen card goes: its recipe, or where the app already is
 *  if that's the recipe or its cook mode. */
export function timerPath(recipeId: string): string {
    if (!recipeId) return openPath
    return [`/recipe/${recipeId}`, `/cook/${recipeId}`].includes(openPath)
        ? openPath
        : `/recipe/${recipeId}`
}

/** Opens a timer's recipe when its alert is tapped, unless it's already open. */
export function useTimerAlertTaps() {
    const response = Notifications.useLastNotificationResponse()
    const recipeId = response?.notification.request.content.data?.recipeId
    const id = response?.notification.request.identifier
    const path = usePathname()
    useEffect(() => {
        openPath = path
    }, [path])
    useEffect(() => {
        if (recipeId == null) return
        Notifications.clearLastNotificationResponse()
        if (timerPath(String(recipeId)) === path) return
        router.push({ pathname: '/recipe/[id]', params: { id: String(recipeId) } })
    }, [id, recipeId, path])
}

/** Whether timers can ring while the app is closed; null until they've asked. */
export function useTimerAlerts(): boolean | null | undefined {
    const [allowed, setAllowed] = useState<boolean | null>()
    useEffect(() => {
        const check = () =>
            quietly(
                Notifications.getPermissionsAsync().then(({ granted, canAskAgain }) =>
                    setAllowed(granted || (canAskAgain ? null : false)),
                ),
            )
        check()
        // It may have been changed in the phone's settings.
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') check()
        })
        return () => subscription.remove()
    }, [])
    return allowed
}
