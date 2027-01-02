import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Logo, SparklesIcon } from './Icons'
import { useLeaveDemo } from '../hooks/useLeaveDemo'
import { useSession } from '../hooks/useSession'
import { demoWelcomeSeen, getDemoSession, markDemoWelcomeSeen, startDemo } from '../lib/demo'

// One request even when StrictMode mounts DemoStart twice: each start makes a
// household on soupi (and spends one of the visitor's few demos per hour).
let starting: Promise<void> | null = null

/**
 * /demo: a shareable link that opens a fresh demo household. Works signed in or
 * out; the demo takes over until it's left or expires.
 */
export function DemoStart() {
    const [error, setError] = useState<string | null>(null)
    const [ready, setReady] = useState(() => getDemoSession() != null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (ready) return
        starting ??= startDemo().finally(() => {
            starting = null
        })
        let live = true
        starting.then(
            () => live && setReady(true),
            (e: Error) => live && setError(e.message),
        )
        return () => {
            live = false
        }
    }, [ready, attempt])

    if (ready) return <Navigate to="/plan" replace />
    return (
        <div className="demo-start" role="status">
            <Logo size={48} />
            {error ? (
                <>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="submit"
                        onClick={() => {
                            setError(null)
                            setAttempt((n) => n + 1)
                        }}
                    >
                        try again
                    </button>
                    <a className="link-btn" href="/">
                        go to sign in
                    </a>
                </>
            ) : (
                <p>setting up a demo kitchen…</p>
            )}
        </div>
    )
}

/** First visit to a demo: what this is and what to try. */
export function DemoWelcome() {
    const { isDemo, userId } = useSession()
    const [open, setOpen] = useState(() => isDemo && !!userId && !demoWelcomeSeen(userId))
    if (!open || !userId) return null

    const close = () => {
        markDemoWelcomeSeen(userId)
        setOpen(false)
    }
    return (
        <div className="modal-backdrop">
            <div className="modal-scrim" onClick={close} />
            <div className="modal-card wide demo-welcome" role="dialog" aria-modal="true">
                <div className="modal-badge info">
                    <SparklesIcon size={24} />
                </div>
                <div className="modal-title">welcome to the soupson demo</div>
                <div className="modal-text">
                    this is a sample household with recipes, a stocked pantry, a meal plan and a
                    shopping list. it’s all yours: change anything you like. it’s deleted after 24
                    hours, and nobody else sees it.
                </div>
                <ul className="demo-tips">
                    <li>
                        <strong>plan</strong>: what’s coming up. “add to plan” › “a meal” › “get
                        ideas” suggests dishes from what’s in the pantry.
                    </li>
                    <li>
                        <strong>recipes</strong>: each badge counts the ingredients on hand. open
                        one and try cook mode.
                    </li>
                    <li>
                        <strong>pantry</strong> and <strong>list</strong>: mark things low or out,
                        and check them off at the store.
                    </li>
                </ul>
                <div className="modal-actions">
                    <button
                        type="button"
                        className="btn-primary"
                        style={{ flex: 1 }}
                        onClick={close}
                    >
                        start exploring
                    </button>
                </div>
            </div>
        </div>
    )
}

/** Desktop sidebar note that this is the demo, with a way out. */
export function DemoSidebarNote() {
    const { isDemo } = useSession()
    const leave = useLeaveDemo()
    if (!isDemo) return null
    return (
        <div className="demo-note">
            <div className="demo-note-title">demo kitchen</div>
            <div className="demo-note-text">sample data, deleted after 24 hours.</div>
            <button type="button" className="link-btn" onClick={leave}>
                leave demo
            </button>
        </div>
    )
}
