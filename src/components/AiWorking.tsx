import { useEffect, useState } from 'react'
import { SparklesIcon } from './Icons'

/** How long each message shows before the next. */
const STEP_MS = 2400

/**
 * The app's "AI is working" indicator: a card with the save button's rainbow ring
 * running around its edge, sparkles, and a line of text that steps through
 * `messages` (stopping on the last). Screen readers hear `label` once.
 */
export function AiWorking({ label, messages }: { label: string; messages: string[] }) {
    const [step, setStep] = useState(0)

    useEffect(() => {
        if (messages.length < 2) return
        const id = window.setInterval(
            () => setStep((s) => Math.min(s + 1, messages.length - 1)),
            STEP_MS,
        )
        return () => window.clearInterval(id)
    }, [messages.length])

    return (
        <div className="ai-working" role="status">
            <span className="visually-hidden">{label}</span>
            <span className="ai-working-icon" aria-hidden="true">
                <SparklesIcon size={22} />
            </span>
            <span className="ai-working-text" aria-hidden="true" key={step}>
                {messages[step] ?? label}
            </span>
        </div>
    )
}
