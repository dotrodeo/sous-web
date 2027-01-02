import { useRef } from 'react'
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
import { Field, Segmented } from '../components/Form'
import { useOnline } from '../lib/device'
import { useSignInSteps } from '../lib/signIn'
import icon from '../../assets/icon.png'
import { space, type, useTheme } from '../theme'

/** How deep the header's curve is, as in components/Screen.tsx. */
const CURVE = 44

/** What to do with the code each step emailed. */
const WORDS = {
    emailCode: (email: string) => `we emailed a code to ${email}`,
    newDevice: () => 'this phone is new to your account, so we emailed you a code',
    newEmail: (email: string) => `we emailed a code to ${email}, to check that it’s yours`,
    reset: (email: string) => `we emailed a code to ${email}. type it, and a new password`,
}

/** Sign in with a Soupson account, create one, or reset its password (lib/signIn.ts). */
export function SignInScreen() {
    const steps = useSignInSteps()
    const { step, form, set, busy, message } = steps
    const online = useOnline()
    const insets = useSafeAreaInsets()
    const theme = useTheme()
    const emailRef = useRef<TextInputInstance>(null)
    const passwordRef = useRef<TextInputInstance>(null)

    const signUp = step === 'signUp'
    const hasEmail = /.+@.+\..+/.test(form.email.trim())
    const hasPassword = form.password.length > 0
    const canStart = hasEmail && hasPassword && (!signUp || form.name.trim() !== '')
    const submit = signUp ? steps.createAccount : steps.withPassword

    const password = (isNew: boolean, onSubmit: () => void) => (
        <Field
            style={styles.field}
            autoCorrect={false}
            ref={passwordRef}
            value={form.password}
            onChangeText={(text) => set({ password: text })}
            placeholder={step === 'reset' ? 'new password' : 'password'}
            accessibilityLabel={step === 'reset' ? 'new password' : 'password'}
            secureTextEntry
            textContentType={isNew ? 'newPassword' : 'password'}
            autoComplete={isNew ? 'new-password' : 'current-password'}
            returnKeyType="go"
            onSubmitEditing={onSubmit}
        />
    )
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

                {step === 'signIn' || step === 'signUp' ? (
                    <>
                        <View style={styles.choice}>
                            <Segmented
                                fill
                                options={['sign in', 'create account']}
                                value={signUp ? 'create account' : 'sign in'}
                                onChange={(choice) =>
                                    steps.start(choice === 'sign in' ? 'signIn' : 'signUp')
                                }
                            />
                        </View>
                        {signUp && (
                            <Field
                                style={styles.field}
                                autoCorrect={false}
                                value={form.name}
                                onChangeText={(name) => set({ name })}
                                placeholder="your name"
                                accessibilityLabel="your name"
                                autoCapitalize="words"
                                textContentType="name"
                                autoComplete="name"
                                returnKeyType="next"
                                onSubmitEditing={() => emailRef.current?.focus()}
                            />
                        )}
                        <Field
                            style={styles.field}
                            autoCorrect={false}
                            ref={emailRef}
                            value={form.email}
                            onChangeText={(email) => set({ email })}
                            placeholder="email"
                            accessibilityLabel="email"
                            keyboardType="email-address"
                            textContentType="username"
                            autoComplete="email"
                            returnKeyType="next"
                            onSubmitEditing={() => passwordRef.current?.focus()}
                        />
                        {password(signUp, () => void (canStart && submit()))}
                        <Button
                            style={styles.button}
                            label={signUp ? 'create account' : 'sign in'}
                            onPress={submit}
                            busy={busy}
                            enabled={canStart}
                        />
                        {!signUp && (
                            <>
                                <Button
                                    look="plain"
                                    shape="inline"
                                    style={styles.link}
                                    label="email me a code instead"
                                    onPress={steps.emailCode}
                                    enabled={hasEmail && !busy}
                                />
                                <Button
                                    look="plain"
                                    shape="inline"
                                    style={styles.link}
                                    label="i forgot my password"
                                    onPress={steps.forgotPassword}
                                    enabled={hasEmail && !busy}
                                />
                            </>
                        )}
                    </>
                ) : (
                    <>
                        <Text style={[styles.text, { color: theme.ink60 }]}>
                            {WORDS[step](form.email.trim())}
                        </Text>
                        <Field
                            style={styles.field}
                            autoCorrect={false}
                            value={form.code}
                            onChangeText={(code) => set({ code })}
                            placeholder="code"
                            accessibilityLabel="code from the email"
                            keyboardType="number-pad"
                            textContentType="oneTimeCode"
                            autoComplete="one-time-code"
                            autoFocus
                        />
                        {step === 'reset' && password(true, steps.withCode)}
                        <Button
                            style={styles.button}
                            label="continue"
                            onPress={steps.withCode}
                            busy={busy}
                            enabled={
                                form.code.trim().length > 0 && (step !== 'reset' || hasPassword)
                            }
                        />
                        <Button
                            label="send another code"
                            look="plain"
                            shape="inline"
                            style={styles.link}
                            onPress={steps.sendAgain}
                            enabled={!busy}
                        />
                        <Button
                            label="start over"
                            look="plain"
                            shape="inline"
                            style={styles.link}
                            onPress={steps.startOver}
                            enabled={!busy}
                        />
                    </>
                )}

                {(message || online === false) && (
                    <Text
                        accessibilityLiveRegion="polite"
                        style={[styles.text, { color: message ? theme.alert : theme.ink60 }]}
                    >
                        {message ?? 'you’re offline. signing in needs a connection.'}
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
    choice: { marginTop: space.xl, marginHorizontal: space.xxl },
    field: { marginTop: space.md, marginHorizontal: space.xxl },
    button: { marginTop: space.xl, marginHorizontal: space.xxl },
    link: { marginTop: space.sm },
})
