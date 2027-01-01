import { useClerk } from '@clerk/expo'
import Constants from 'expo-constants'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { Button } from '../components/Buttons'
import { CardRow } from '../components/Rows'
import { TabScreen } from '../components/Screen'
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

    const facts = [
        ['household', household?.name],
        ['signed in as', user.data?.email],
        ['version', Constants.expoConfig?.version],
    ].filter(([, value]) => value)

    return (
        <TabScreen title="settings" summary="your household and account">
            <View style={styles.facts}>
                {facts.map(([label, value], index) => (
                    <CardRow key={label} first={index === 0} last={index === facts.length - 1}>
                        <Text style={[type('body', 'medium'), { color: theme.ink }]}>{label}</Text>
                        <Text selectable style={[styles.value, { color: theme.ink60 }]}>
                            {value}
                        </Text>
                    </CardRow>
                ))}
            </View>
            <Text style={[styles.note, { color: theme.ink60 }]}>
                sharing your household, categories, light or dark and other settings are in sous on
                the web for now.
            </Text>
            <Button label="sign out" look="danger" onPress={signOut} />
        </TabScreen>
    )
}

const styles = StyleSheet.create({
    facts: { marginTop: space.md },
    value: {
        ...type('body'),
        flex: 1,
        textAlign: 'right',
        marginLeft: space.lg,
        marginRight: space.md,
    },
    note: { ...type('small'), marginVertical: space.xl, marginHorizontal: space.xs },
})
