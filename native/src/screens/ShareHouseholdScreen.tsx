import { Share, StyleSheet, Text } from 'react-native'
import { Button } from '../components/Buttons'
import { QrCode } from '../components/QrCode'
import { Sheet } from '../components/Sheet'
import { useHousehold } from '../lib/household'
import { space, type, useTheme } from '../theme'

/** The household's code, for someone else to scan or type. */
export function ShareHouseholdScreen() {
    const theme = useTheme()
    const { household } = useHousehold()
    if (!household) return <Sheet title="share household">{null}</Sheet>
    const { name, joinToken } = household
    const send = () =>
        Share.share({
            message: `join ${name.toLowerCase()} on soupson: settings, join a household, then type ${joinToken}`,
        })
    return (
        <Sheet title="share household">
            <Text style={[styles.words, { color: theme.ink60 }]}>
                on their phone, they open settings, tap “join a household” and scan this. you’ll
                share recipes, the plan, the pantry and the list.
            </Text>
            <QrCode value={joinToken} label={`the code to join ${name}, ${joinToken}`} />
            <Text selectable style={[styles.code, { color: theme.ink }]}>
                {joinToken}
            </Text>
            <Button label="send the code" icon="send" onPress={() => void send().catch(() => {})} />
            <Text style={[styles.note, { color: theme.ink60 }]}>
                anyone with this code can join, so only give it to people you cook with.
            </Text>
        </Sheet>
    )
}

const styles = StyleSheet.create({
    words: { ...type('body'), marginBottom: space.xl },
    code: {
        ...type('display', 'bold'),
        textTransform: 'none',
        textAlign: 'center',
        marginVertical: space.xl,
    },
    note: { ...type('small'), marginTop: space.lg, textAlign: 'center' },
})
