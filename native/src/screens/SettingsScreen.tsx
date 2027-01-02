import { useClerk } from '@clerk/expo'
import Constants from 'expo-constants'
import { router, type Href } from 'expo-router'
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { THEME_PREFERENCES, canLeave, othersIn } from '@shared/user'
import { Button } from '../components/Buttons'
import { Segmented } from '../components/Form'
import { Icon, type IconName } from '../components/Icon'
import { CardRow } from '../components/Rows'
import { TabScreen } from '../components/Screen'
import { useThemeSetting } from '../lib/colorScheme'
import { useTimerAlerts } from '../lib/cookTimers'
import { useOnline } from '../lib/device'
import { useHousehold, useUnsentChanges } from '../lib/household'
import { useSettingsChanges } from '../lib/settings'
import { pressedStyle, size, space, type, useTheme } from '../theme'

const HOUSEHOLD: [IconName, string, Href][] = [
    ['categories', 'categories', '/categories'],
    ['match', 'ingredient matches', '/matches'],
    ['swap', 'swaps', '/swaps'],
    ['qr', 'share household', '/share-household'],
    ['join', 'join a household', '/join-household'],
]

export function SettingsScreen() {
    const theme = useTheme()
    const clerk = useClerk()
    const online = useOnline()
    const waiting = useUnsentChanges()
    const appearance = useThemeSetting()
    const timerAlerts = useTimerAlerts()
    const { user, household } = useHousehold()
    const { leave } = useSettingsChanges()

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

    const leaveHousehold = () => {
        if (online === false) {
            Alert.alert('you’re offline', 'leaving a household needs a connection.')
            return
        }
        leave().then(
            (name) => Alert.alert('you’ve left', `you’re in ${name.toLowerCase()} now.`),
            () => Alert.alert('couldn’t leave', 'try again in a moment.'),
        )
    }
    const askToLeave = () =>
        Alert.alert(
            `leave ${household!.name.toLowerCase()}?`,
            othersIn(household!)
                ? `the others keep everything. to come back, join with ${household!.joinToken}.`
                : 'nobody else is in it, so its recipes, plan, pantry and list will be deleted for good.',
            [
                { text: 'cancel', style: 'cancel' },
                { text: 'leave', style: 'destructive', onPress: leaveHousehold },
            ],
        )
    const leavable = user.data && household && canLeave(user.data, household)

    const facts = [
        ['signed in as', user.data?.email],
        ['version', Constants.expoConfig?.version],
    ].filter(([, value]) => value)

    return (
        <TabScreen title="settings" summary={household?.name ?? ' '}>
            <CardRow first last={!timerAlerts === false}>
                <Icon name="theme" color={theme.accent} />
                <Text style={[styles.label, { color: theme.ink }]}>theme</Text>
                <View style={{ marginRight: space.md }}>
                    <Segmented
                        options={THEME_PREFERENCES}
                        value={appearance.theme}
                        onChange={appearance.change}
                    />
                </View>
            </CardRow>
            {timerAlerts === false && (
                <CardRow first={false} last>
                    <LinkRow
                        icon="alerts"
                        label="timer alerts are off"
                        hint="timers only ring while soupson is open. tap to change it."
                        onPress={() => void Linking.openSettings()}
                    />
                </CardRow>
            )}

            {household && (
                <View style={styles.group}>
                    {HOUSEHOLD.map(([icon, label, href], index) => (
                        <CardRow
                            key={label}
                            first={index === 0}
                            last={!leavable && index === HOUSEHOLD.length - 1}
                        >
                            <LinkRow icon={icon} label={label} onPress={() => router.push(href)} />
                        </CardRow>
                    ))}
                    {leavable && (
                        <CardRow first={false} last>
                            <LinkRow
                                icon="leave"
                                label="leave this household"
                                onPress={askToLeave}
                            />
                        </CardRow>
                    )}
                </View>
            )}

            <View style={styles.group}>
                {facts.map(([label, value], index) => (
                    <CardRow key={label} first={index === 0} last={index === facts.length - 1}>
                        <Text style={[type('body', 'medium'), { color: theme.ink }]}>{label}</Text>
                        <Text selectable style={[styles.value, { color: theme.ink60 }]}>
                            {value}
                        </Text>
                    </CardRow>
                ))}
            </View>
            <Button label="sign out" look="danger" onPress={signOut} style={styles.group} />
            <Button
                label="delete account"
                look="plain"
                shape="inline"
                onPress={() => router.push('/delete-account')}
                style={styles.remove}
            />
        </TabScreen>
    )
}

interface LinkRowProps {
    icon: IconName
    label: string
    hint?: string
    onPress: () => void
}

/** A setting that opens somewhere else. */
function LinkRow({ icon, label, hint, onPress }: LinkRowProps) {
    const theme = useTheme()
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => [styles.link, pressed && pressedStyle]}
        >
            <Icon name={icon} color={theme.accent} />
            <View style={styles.words}>
                <Text style={[type('body', 'medium'), { color: theme.ink }]}>{label}</Text>
                {hint && <Text style={[type('small'), { color: theme.ink60 }]}>{hint}</Text>}
            </View>
            <Icon name="next" size={16} color={theme.ink40} />
        </Pressable>
    )
}

const styles = StyleSheet.create({
    group: { marginTop: space.xl },
    remove: { alignSelf: 'center', marginTop: space.lg },
    label: { ...type('body', 'medium'), flex: 1, marginLeft: space.md },
    link: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingVertical: space.sm,
        paddingRight: space.md,
    },
    words: { flex: 1 },
    value: {
        ...type('body'),
        flex: 1,
        textAlign: 'right',
        marginLeft: space.lg,
        marginRight: space.md,
    },
})
