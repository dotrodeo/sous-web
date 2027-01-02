import { NativeTabs } from 'expo-router/native-tabs'
import { useOnline } from '../../lib/device'
import { useSavedColorScheme } from '../../lib/colorScheme'
import { useTimerAlertTaps } from '../../lib/cookTimers'
import { useHousehold, useHouseholdEvents } from '../../lib/household'
import { usePlan } from '../../lib/plan'
import { useRecipes } from '../../lib/recipes'
import { fonts, useTheme } from '../../theme'

export default function TabsLayout() {
    const theme = useTheme()
    const online = useOnline()
    useSavedColorScheme()
    useTimerAlertTaps()
    // Loaded with the list and pantry, so that they're there without a connection too.
    useRecipes()
    usePlan()
    const { household } = useHousehold()
    // Reconnects as soon as the connection is back, rather than after a wait.
    useHouseholdEvents(online === false ? undefined : household?.id)

    return (
        <NativeTabs tintColor={theme.accent} labelStyle={{ fontFamily: fonts.semibold }}>
            <NativeTabs.Trigger name="index">
                <NativeTabs.Trigger.Icon sf="book" md="menu_book" />
                <NativeTabs.Trigger.Label>recipes</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="plan">
                <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
                <NativeTabs.Trigger.Label>plan</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="pantry">
                <NativeTabs.Trigger.Icon sf="refrigerator" md="kitchen" />
                <NativeTabs.Trigger.Label>pantry</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="list">
                <NativeTabs.Trigger.Icon sf="cart" md="shopping_cart" />
                <NativeTabs.Trigger.Label>list</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="settings">
                <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
                <NativeTabs.Trigger.Label>settings</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
        </NativeTabs>
    )
}
