import { useClerk } from '@clerk/expo'
import { useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { userService } from '@shared/services'
import type { Household } from '@shared/types'
import { othersIn } from '@shared/user'
import { Button } from '../components/Buttons'
import { Sheet } from '../components/Sheet'
import { api } from '../lib/client'
import { useOnline } from '../lib/device'
import { useHousehold } from '../lib/household'
import { space, type, useTheme } from '../theme'

/** What deleting the account does to one of its households. */
function outcome(household: Household): string {
    const others = othersIn(household)
    if (!others) return 'deleted, with its recipes, plan, pantry and list. nobody else is in it.'
    const people = others === 1 ? 'the other person' : `the other ${others} people`
    return `stays for ${people} in it, with what you added.`
}

/** Says what goes and what stays, then deletes the account and its sign-in. */
export function DeleteAccountScreen() {
    const theme = useTheme()
    const clerk = useClerk()
    const online = useOnline()
    const { user } = useHousehold()
    const [deleting, setDeleting] = useState(false)
    const households = user.data?.households ?? []

    const remove = async () => {
        setDeleting(true)
        try {
            await userService.remove(api)
        } catch {
            setDeleting(false)
            Alert.alert('couldn’t delete your account', 'try again in a moment.')
            return
        }
        // The sign-in is gone, so Clerk may refuse to end it properly: then just forget it here.
        await clerk.signOut().catch(() => clerk.setActive({ session: null }))
        Alert.alert('your account is deleted')
    }
    const confirm = () => {
        if (online === false) {
            Alert.alert('you’re offline', 'deleting your account needs a connection.')
            return
        }
        Alert.alert('delete your account?', 'this can’t be undone.', [
            { text: 'cancel', style: 'cancel' },
            { text: 'delete', style: 'destructive', onPress: () => void remove() },
        ])
    }

    return (
        <Sheet title="delete account">
            <Text style={[type('body'), { color: theme.ink60 }]}>
                this deletes your sign-in and your details for good, here and on the web.
            </Text>
            {households.map((household) => (
                <View key={household.id} style={styles.household}>
                    <Text style={[type('body', 'medium'), { color: theme.ink }]}>
                        {household.name}
                    </Text>
                    <Text style={[type('body'), { color: theme.ink60 }]}>{outcome(household)}</Text>
                </View>
            ))}
            {households.some((h) => !othersIn(h)) && (
                <Text style={[styles.hint, { color: theme.ink60 }]}>
                    to keep a household, have someone join it first.
                </Text>
            )}
            <Button
                label="delete my account"
                look="danger"
                onPress={confirm}
                busy={deleting}
                enabled={user.data != null}
                style={styles.button}
            />
        </Sheet>
    )
}

const styles = StyleSheet.create({
    household: { marginTop: space.xl, gap: space.xs },
    hint: { ...type('small'), marginTop: space.xl },
    button: { marginTop: space.section },
})
