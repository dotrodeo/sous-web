import { useSignIn } from '@clerk/expo'
import { useRef, useState, type ComponentRef, type Ref } from 'react'
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    type TextInputProps,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useOnline } from '../lib/device'
import icon from '../../assets/icon.png'
import { fonts, useTheme } from '../theme'

type InputRef = ComponentRef<typeof TextInput>

/** 'password' is the first screen; the others wait for a code from an email. */
type Step = 'password' | 'emailCode' | 'newDevice'

interface Outcome {
    error: { message: string; longMessage?: string; code?: string } | null
}

/** Sign in with a Sous account. New accounts and forgotten passwords are still done in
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
    const passwordRef = useRef<InputRef>(null)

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
                <Text
                    style={[
                        styles.header,
                        {
                            paddingTop: insets.top + 24,
                            backgroundColor: theme.brand,
                            color: theme.onBrand,
                        },
                    ]}
                >
                    soupson
                </Text>
                <Image source={icon} style={styles.logo} />

                {step === 'password' ? (
                    <>
                        <Text style={[styles.text, { color: theme.ink60 }]}>
                            sign in with your sous account
                        </Text>
                        <Field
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
                            label="sign in"
                            onPress={withPassword}
                            busy={busy}
                            enabled={hasEmail && password.length > 0}
                        />
                        <LinkButton
                            label="email me a code instead"
                            onPress={sendCode}
                            busy={busy}
                            enabled={hasEmail}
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
                            label="continue"
                            onPress={withCode}
                            busy={busy}
                            enabled={code.trim().length > 0}
                        />
                        <LinkButton label="start over" onPress={startOver} busy={busy} />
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

function Field(props: TextInputProps & { ref?: Ref<InputRef> }) {
    const theme = useTheme()
    return (
        <TextInput
            placeholderTextColor={theme.ink40}
            autoCapitalize="none"
            autoCorrect={false}
            {...props}
            style={[
                styles.field,
                { color: theme.ink, backgroundColor: theme.surface, borderColor: theme.line },
            ]}
        />
    )
}

interface ButtonProps {
    label: string
    onPress: () => void
    busy: boolean
    enabled?: boolean
}

function Button({ label, onPress, busy, enabled = true }: ButtonProps) {
    const theme = useTheme()
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            disabled={!enabled || busy}
            onPress={onPress}
            style={[
                styles.button,
                { backgroundColor: theme.accentFill, opacity: enabled ? 1 : 0.4 },
            ]}
        >
            {busy ? (
                <ActivityIndicator color="#fff" />
            ) : (
                <Text style={styles.buttonText}>{label}</Text>
            )}
        </Pressable>
    )
}

function LinkButton({ label, onPress, busy, enabled = true }: ButtonProps) {
    const theme = useTheme()
    return (
        <Pressable
            accessibilityRole="button"
            disabled={!enabled || busy}
            onPress={onPress}
            style={[styles.link, { opacity: enabled ? 1 : 0.4 }]}
        >
            <Text style={[styles.linkText, { color: theme.accent }]}>{label}</Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    header: {
        fontFamily: fonts.bold,
        fontSize: 40,
        textAlign: 'center',
        paddingBottom: 72,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        overflow: 'hidden',
    },
    logo: { width: 96, height: 96, borderRadius: 22, alignSelf: 'center', marginTop: -48 },
    text: {
        fontFamily: fonts.regular,
        fontSize: 17,
        textAlign: 'center',
        marginTop: 20,
        marginHorizontal: 32,
    },
    field: {
        fontFamily: fonts.regular,
        fontSize: 18,
        height: 54,
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 18,
        marginTop: 14,
        marginHorizontal: 24,
    },
    button: {
        height: 54,
        borderRadius: 27,
        marginTop: 20,
        marginHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: { fontFamily: fonts.medium, fontSize: 18, color: '#fff' },
    link: { minHeight: 44, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
    linkText: { fontFamily: fonts.medium, fontSize: 16 },
})
