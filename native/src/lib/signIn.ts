import { useSignIn, useSignUp } from '@clerk/expo'
import { useState } from 'react'

/** 'signIn' and 'signUp' are where people start; the others wait for a code from an email. */
export type SignInStep = 'signIn' | 'signUp' | 'emailCode' | 'newDevice' | 'newEmail' | 'reset'

interface Outcome {
    error: { message: string; longMessage?: string; code?: string } | null
}

/** Clerk's reasons that read better in our own words. */
const REASONS: Record<string, string> = {
    network_error: 'can’t reach sign-in. check your connection and try again.',
    form_identifier_exists: 'there’s already an account with that email. sign in instead.',
    form_identifier_not_found: 'there’s no account with that email. create one instead.',
    form_code_incorrect: 'that code didn’t work. check it and try again.',
}

/** Throws Clerk's reason, in words for the person. */
function check({ error }: Outcome) {
    if (error) throw new Error(REASONS[error.code ?? ''] ?? error.longMessage ?? error.message)
}

/** Signing in, creating an account and resetting a password, a step at a time. */
export function useSignInSteps() {
    const { signIn } = useSignIn()
    const { signUp } = useSignUp()
    const [step, setStep] = useState<SignInStep>('signIn')
    const [form, setForm] = useState({ name: '', email: '', password: '', code: '' })
    const [busy, setBusy] = useState(false)
    const [message, setMessage] = useState<string | null>(null)

    const set = (change: Partial<typeof form>) => setForm((now) => ({ ...now, ...change }))
    const goTo = (next: SignInStep) => {
        set({ code: '' })
        setMessage(null)
        setStep(next)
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

    const emailAddress = form.email.trim()
    const entered = { code: form.code.trim() }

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
            goTo('newDevice')
            return
        }
        throw new Error('this account needs a sign-in step soupson doesn’t have yet.')
    }

    const finishSignUp = async () => {
        if (signUp.status === 'complete') {
            check(await signUp.finalize())
            return
        }
        if (step === 'signUp' && signUp.unverifiedFields.includes('email_address')) {
            check(await signUp.verifications.sendEmailCode())
            goTo('newEmail')
            return
        }
        throw new Error('couldn’t create your account here. try on the web instead.')
    }

    const sendSignInCode = async () => {
        check(await signIn.emailCode.sendCode({ emailAddress }))
        goTo('emailCode')
    }
    const sendResetCode = async () => {
        check(await signIn.create({ identifier: emailAddress }))
        check(await signIn.resetPasswordEmailCode.sendCode())
        set({ password: '' })
        goTo('reset')
    }

    return {
        step,
        form,
        set,
        busy,
        message,
        /** Switches between signing in and creating an account. */
        start: (first: 'signIn' | 'signUp') => goTo(first),

        withPassword: run(async () => {
            check(await signIn.password({ emailAddress, password: form.password }))
            await finish()
        }),
        createAccount: run(async () => {
            const { password } = form
            check(await signUp.password({ emailAddress, password, firstName: form.name.trim() }))
            await finishSignUp()
        }),
        emailCode: run(sendSignInCode),
        forgotPassword: run(sendResetCode),

        /** Carries on with the code, and for a reset the new password. */
        withCode: run(async () => {
            if (step === 'newEmail') {
                check(await signUp.verifications.verifyEmailCode(entered))
                await finishSignUp()
                return
            }
            if (step === 'reset') {
                // A code works once, so don't send it again if only the password was refused.
                if (signIn.status !== 'needs_new_password') {
                    check(await signIn.resetPasswordEmailCode.verifyCode(entered))
                }
                const { password } = form
                check(await signIn.resetPasswordEmailCode.submitPassword({ password }))
            } else {
                check(
                    step === 'newDevice'
                        ? await signIn.mfa.verifyEmailCode(entered)
                        : await signIn.emailCode.verifyCode(entered),
                )
            }
            await finish()
        }),
        sendAgain: run(async () => {
            if (step === 'newEmail') check(await signUp.verifications.sendEmailCode())
            else if (step === 'newDevice') check(await signIn.mfa.sendEmailCode())
            else if (step === 'reset') await sendResetCode()
            else await sendSignInCode()
            set({ code: '' })
        }),
        startOver: run(async () => {
            if (step === 'newEmail') {
                goTo('signUp')
                return
            }
            await signIn.reset()
            goTo('signIn')
        }),
    }
}
