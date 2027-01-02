import { CameraView, useCameraPermissions } from 'expo-camera'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert, Linking, StyleSheet, Text, View } from 'react-native'
import { ApiError } from '@shared/api'
import { Button } from '../components/Buttons'
import { Field, Label } from '../components/Form'
import { Sheet } from '../components/Sheet'
import { useOnline } from '../lib/device'
import { useHousehold } from '../lib/household'
import { useSettingsChanges } from '../lib/settings'
import { radius, space, type, useTheme } from '../theme'

/** Joins someone else's household, by scanning its code or typing it. */
export function JoinHouseholdScreen() {
    const theme = useTheme()
    const online = useOnline()
    const { household } = useHousehold()
    const { join } = useSettingsChanges()
    const [permission, askForCamera] = useCameraPermissions()
    const [code, setCode] = useState('')
    const [problem, setProblem] = useState('')
    const [joining, setJoining] = useState(false)
    /** The code being asked about: the camera reports one again for as long as it sees it. */
    const handled = useRef('')

    const joinWith = async (token: string) => {
        setJoining(true)
        setProblem('')
        try {
            const name = await join(token)
            Alert.alert('you’re in!', `you’ve joined ${name.toLowerCase()}.`)
            router.back()
        } catch (error) {
            const status = error instanceof ApiError ? error.status : undefined
            setProblem(
                status === 404
                    ? 'that code didn’t work. check it and try again.'
                    : status === 429
                      ? 'that’s a lot of tries. wait a few minutes and try again.'
                      : 'couldn’t join. check your connection and try again.',
            )
            setCode(token)
        } finally {
            setJoining(false)
        }
    }
    const offer = (typed: string) => {
        const token = typed.trim().toUpperCase()
        if (!token || joining || !household) return
        if (token === household.joinToken) {
            setProblem('that’s the code of the household you’re in.')
            return
        }
        if (online === false) {
            setProblem('joining needs a connection.')
            return
        }
        Alert.alert(
            'join this household?',
            `you’ll see its recipes, plan, pantry and list instead of ${household.name.toLowerCase()}’s. to come back, join with ${household.joinToken}.`,
            [
                { text: 'cancel', style: 'cancel' },
                { text: 'join', onPress: () => void joinWith(token) },
            ],
        )
    }
    const scanned = (data: string) => {
        if (data === handled.current) return
        handled.current = data
        offer(data)
    }

    return (
        <Sheet
            title="join a household"
            saveLabel="join"
            canSave={code.trim() !== ''}
            saving={joining}
            onSave={() => offer(code)}
        >
            <Text style={[type('body'), { color: theme.ink60 }]}>
                ask them to open settings and tap “share household”.
            </Text>
            <View style={[styles.camera, { backgroundColor: theme.chip }]}>
                {permission?.granted ? (
                    <CameraView
                        style={StyleSheet.absoluteFill}
                        accessibilityLabel="camera, looking for a code"
                        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                        onBarcodeScanned={joining ? undefined : ({ data }) => scanned(data)}
                    />
                ) : permission && !permission.canAskAgain ? (
                    <>
                        <Text style={[styles.words, { color: theme.ink60 }]}>
                            soupson can’t use the camera. you can turn it on in the phone’s
                            settings, or type the code.
                        </Text>
                        <Button
                            label="open settings"
                            look="plain"
                            shape="inline"
                            onPress={() => void Linking.openSettings()}
                        />
                    </>
                ) : (
                    permission && (
                        <Button
                            label="scan their code"
                            icon="join"
                            onPress={() => void askForCamera()}
                        />
                    )
                )}
            </View>
            <Label>or type the code</Label>
            <Field
                value={code}
                onChangeText={setCode}
                accessibilityLabel="code"
                placeholder="FERN-2931"
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="join"
                onSubmitEditing={() => offer(code)}
            />
            {problem !== '' && (
                <Text
                    accessibilityLiveRegion="polite"
                    style={[styles.problem, { color: theme.alert }]}
                >
                    {problem}
                </Text>
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    camera: {
        height: 280,
        marginTop: space.lg,
        padding: space.xl,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.card,
        overflow: 'hidden',
    },
    words: { ...type('body'), textAlign: 'center' },
    problem: { ...type('small'), marginTop: space.sm },
})
