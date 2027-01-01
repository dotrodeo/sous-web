import { NativeTabs } from 'expo-router/native-tabs'
import { useOnline } from '../../lib/device'
import { useHousehold, useHouseholdEvents } from '../../lib/household'
import { fonts, useTheme } from '../../theme'

export default function TabsLayout() {
    const theme = useTheme()
    const online = useOnline()
    const { household } = useHousehold()
    // Reconnects as soon as the connection is back, rather than after a wait.
    useHouseholdEvents(online === false ? undefined : household?.id)

    return (
        <NativeTabs tintColor={theme.accent} labelStyle={{ fontFamily: fonts.medium }}>
            <NativeTabs.Trigger name="index">
                <NativeTabs.Trigger.Icon sf="cart.fill" md="shopping_cart" />
                <NativeTabs.Trigger.Label>list</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="pantry">
                <NativeTabs.Trigger.Icon sf="cabinet.fill" md="kitchen" />
                <NativeTabs.Trigger.Label>pantry</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
        </NativeTabs>
    )
}
