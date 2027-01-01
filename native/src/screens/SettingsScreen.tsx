import { useClerk } from '@clerk/expo'
import Constants from 'expo-constants'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { Sheet } from '../components/Sheet'
import { useOnline } from '../lib/device'
import { useHousehold, useUnsentChanges } from '../lib/household'
import { fonts, useTheme } from '../theme'

export function SettingsScreen() {
    const theme = useTheme()
    const clerk = useClerk()
    const online = useOnline()
    const waiting = useUnsentChanges()
    const { user, household } = useHousehold()

    const signOut = () => {
        if (online === false) {
            Alert.alert('you’re offline', 'signing out needs a connection.')
            return
        }
        const lost = waiting ? 'changes that haven’t synced yet will be lost.' : undefined
        Alert.alert('sign out?', lost, [
            { text: 'cancel', style: 'cancel' },
            {
                text: 'sign out',
                style: 'destructive',
                onPress: () =>
                    void clerk
                        .signOut()
                        .catch(() => Alert.alert('couldn’t sign out', 'try again in a moment.')),
            },
        ])
    }

    const row = (label: string, value: string | null | undefined) =>
        value ? (
            <View style={styles.row}>
                <Text style={[styles.label, { color: theme.ink60 }]}>{label}</Text>
                <Text selectable style={[styles.value, { color: theme.ink }]}>
                    {value}
                </Text>
            </View>
        ) : null

    return (
        <Sheet title="settings">
            <View style={[styles.card, { backgroundColor: theme.surface }]}>
                {row('household', household?.name)}
                {row('signed in as', user.data?.email)}
                {row('version', Constants.expoConfig?.version)}
            </View>
            <Text style={[styles.note, { color: theme.ink60 }]}>
                sharing your household, categories and other settings are in sous on the web for
                now.
            </Text>
            <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOut}>
                <Text style={[styles.signOutText, { color: theme.alert }]}>sign out</Text>
            </Pressable>
        </Sheet>
    )
}

const styles = StyleSheet.create({
    card: { borderRadius: 18, paddingHorizontal: 16, paddingVertical: 4 },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 16 },
    label: { fontFamily: fonts.regular, fontSize: 17 },
    value: { flex: 1, textAlign: 'right', fontFamily: fonts.medium, fontSize: 17 },
    note: { fontFamily: fonts.regular, fontSize: 15, marginTop: 14, marginHorizontal: 4 },
    signOut: { minHeight: 48, marginTop: 24, alignItems: 'center', justifyContent: 'center' },
    signOutText: { fontFamily: fonts.medium, fontSize: 17 },
})
