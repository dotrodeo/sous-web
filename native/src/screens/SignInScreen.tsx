import { useSignIn } from '@clerk/expo'
import { useRef, useState } from 'react'
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type TextInputInstance,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../components/Buttons'
import { Field } from '../components/Form'
import { useOnline } from '../lib/device'
import icon from '../../assets/icon.png'
import { space, type, useTheme } from '../theme'

/** How deep the header's curve is, as in components/Screen.tsx. */
const CURVE = 44

/** 'password' is the first screen; the others wait for a code from an email. */
type Step = 'password' | 'emailCode' | 'newDevice'

interface Outcome {
    error: { message: string; longMessage?: string; code?: string } | null
}

/** Sign in with a Soupson account. New accounts and forgotten passwords are still done in
 *  the web app; an emailed code works for accounts without a password. */
export function SignInScreen() {
    const { signIn } = useSignIn()
    const online = useOnline()
    const insets = useSafeAreaInsets()
    const theme = useTheme()
    const [step, setStep] = useState<Step>('password')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [code, setCode] = useState('')
    const [busy, setBusy] = useState(false)
    const [message, setMessage] = useState<string | null>(null)
    const passwordRef = useRef<TextInputInstance>(null)

    /** Throws Clerk's reason, in words for the person. */
    const check = ({ error }: Outcome) => {
        if (!error) return
        if (error.code === 'network_error') {
            throw new Error('can’t reach sign-in. check your connection and try again.')
        }
        throw new Error(error.longMessage ?? error.message)
    }

    const run = (action: () => Promise<void>) => async () => {
        if (busy) return
        setBusy(true)
        setMessage(null)
        try {
            await action()
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'something went wrong. try again.')
        } finally {
            setBusy(false)
        }
    }

    /** Signs in if Clerk is satisfied, or asks for what it still needs. */
    const finish = async () => {
        if (signIn.status === 'complete') {
            check(await signIn.finalize())
            return
        }
        const canEmail = signIn.supportedSecondFactors.some((f) => f.strategy === 'email_code')
        const needsMore =
            signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor'
        if (needsMore && canEmail && step !== 'newDevice') {
            check(await signIn.mfa.sendEmailCode())
            setCode('')
            setStep('newDevice')
            return
        }
        throw new Error('this account needs a sign-in step soupson doesn’t have yet.')
    }

    const withPassword = run(async () => {
        check(await signIn.password({ emailAddress: email.trim(), password }))
        await finish()
    })

    const sendCode = run(async () => {
        check(await signIn.emailCode.sendCode({ emailAddress: email.trim() }))
        setCode('')
        setStep('emailCode')
    })

    const withCode = run(async () => {
        const entered = { code: code.trim() }
        check(
            step === 'newDevice'
                ? await signIn.mfa.verifyEmailCode(entered)
                : await signIn.emailCode.verifyCode(entered),
        )
        await finish()
    })

    const startOver = run(async () => {
        await signIn.reset()
        setStep('password')
    })

    const hasEmail = email.includes('@')
    return (
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: theme.canvas }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            >
                <View style={[styles.header, { paddingTop: insets.top + space.xl }]}>
                    <View style={[styles.yellow, { backgroundColor: theme.brand }]} />
                    <View style={[styles.curve, { backgroundColor: theme.brand }]} />
                    <Text
                        accessibilityRole="header"
                        style={[styles.title, { color: theme.onBrand }]}
                    >
                        soupson
                    </Text>
                </View>
                <Image source={icon} style={styles.logo} />

                {step === 'password' ? (
                    <>
                        <Text style={[styles.text, { color: theme.ink60 }]}>
                            sign in with your soupson account
                        </Text>
                        <Field
                            style={styles.field}
                            autoCorrect={false}
                            value={email}
                            onChangeText={setEmail}
                            placeholder="email"
                            accessibilityLabel="email"
                            keyboardType="email-address"
                            textContentType="username"
                            autoComplete="email"
                            returnKeyType="next"
                            onSubmitEditing={() => passwordRef.current?.focus()}
                        />
                        <Field
                            style={styles.field}
                            autoCorrect={false}
                            ref={passwordRef}
                            value={password}
                            onChangeText={setPassword}
                            placeholder="password"
                            accessibilityLabel="password"
                            secureTextEntry
                            textContentType="password"
                            autoComplete="current-password"
                            returnKeyType="go"
                            onSubmitEditing={withPassword}
                        />
                        <Button
                            style={styles.button}
                            label="sign in"
                            onPress={withPassword}
                            busy={busy}
                            enabled={hasEmail && password.length > 0}
                        />
                        <Button
                            look="plain"
                            shape="inline"
                            style={styles.link}
                            label="email me a code instead"
                            onPress={sendCode}
                            enabled={hasEmail && !busy}
                        />
                    </>
                ) : (
                    <>
                        <Text style={[styles.text, { color: theme.ink60 }]}>
                            {step === 'newDevice'
                                ? 'this phone is new to your account, so we emailed you a code'
                                : `we emailed a code to ${email.trim()}`}
                        </Text>
                        <Field
                            style={styles.field}
                            autoCorrect={false}
                            value={code}
                            onChangeText={setCode}
                            placeholder="code"
                            accessibilityLabel="code from the email"
                            keyboardType="number-pad"
                            textContentType="oneTimeCode"
                            autoComplete="one-time-code"
                            autoFocus
                        />
                        <Button
                            style={styles.button}
                            label="continue"
                            onPress={withCode}
                            busy={busy}
                            enabled={code.trim().length > 0}
                        />
                        <Button
                            label="start over"
                            look="plain"
                            shape="inline"
                            style={styles.link}
                            onPress={startOver}
                            enabled={!busy}
                        />
                    </>
                )}

                {(message || online === false) && (
                    <Text
                        accessibilityLiveRegion="polite"
                        style={[styles.text, { color: message ? theme.alert : theme.ink60 }]}
                    >
                        {message ?? 'you’re offline. signing in needs a connection the first time.'}
                    </Text>
                )}
            </ScrollView>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    header: { alignItems: 'center', paddingBottom: 72 },
    yellow: { position: 'absolute', left: 0, right: 0, top: -1000, bottom: CURVE },
    curve: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: CURVE * 2,
        borderRadius: '50%',
    },
    title: type('page', 'bold'),
    logo: { width: 96, height: 96, borderRadius: 22, alignSelf: 'center', marginTop: -48 },
    text: {
        ...type('body'),
        textAlign: 'center',
        marginTop: space.xl,
        marginHorizontal: space.section,
    },
    field: { marginTop: space.md, marginHorizontal: space.xxl },
    button: { marginTop: space.xl, marginHorizontal: space.xxl },
    link: { marginTop: space.sm },
})
