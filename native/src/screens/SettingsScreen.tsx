import { useClerk } from '@clerk/expo'
import Constants from 'expo-constants'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { Button } from '../components/Buttons'
import { SettingRow } from '../components/Form'
import { Sheet } from '../components/Sheet'
import { useOnline } from '../lib/device'
import { useHousehold, useUnsentChanges } from '../lib/household'
import { space, type, useTheme } from '../theme'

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
            <SettingRow label={label}>
                <Text selectable style={[styles.value, { color: theme.ink60 }]}>
                    {value}
                </Text>
            </SettingRow>
        ) : null

    return (
        <Sheet title="settings">
            <View style={[styles.rows, { borderColor: theme.line }]}>
                {row('household', household?.name)}
                {row('signed in as', user.data?.email)}
                {row('version', Constants.expoConfig?.version)}
            </View>
            <Text style={[styles.note, { color: theme.ink60 }]}>
                sharing your household, categories, light or dark and other settings are in sous on
                the web for now.
            </Text>
            <Button label="sign out" look="danger" onPress={signOut} />
        </Sheet>
    )
}

const styles = StyleSheet.create({
    rows: { marginTop: space.md, borderBottomWidth: 1 },
    value: { ...type('body'), flexShrink: 1, textAlign: 'right' },
    note: { ...type('small'), marginVertical: space.xl },
})
