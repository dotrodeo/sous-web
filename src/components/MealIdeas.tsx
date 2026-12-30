import { useState } from 'react'
import { AiWorking } from './AiWorking'
import { CheckIcon, PlusIcon, ShoppingCartIcon, ThumbDownIcon } from './Icons'
import { useDismissMealIdea, useSuggestMeals } from '../hooks/useMealIdeas'
import { useAddToShoppingList } from '../hooks/usePantry'
import { ApiError } from '@shared/api'
import type { MealIdea } from '@shared/types'

/** Why ideas didn't come, in the app's words. */
function ideasError(err: unknown): string {
    if (err instanceof ApiError) {
        if (err.status === 403) return 'ai features aren’t turned on for your account.'
        if (err.status === 429 && err.body?.includes('demo'))
            return 'that’s all the ai ideas this demo gets. the rest of the app is yours to explore.'
        if (err.status === 429) return 'that’s a lot of ideas. try again in a few minutes.'
        if (err.status === 503) return 'meal ideas aren’t set up on the server yet.'
    }
    return 'couldn’t get ideas. try again.'
}

/**
 * AI meal ideas in the "a meal" tab of add-to-plan, for users with AI access: real
 * dishes (mains and sides) from what's in stock, with an optional short steer. Tap
 * ideas to select several, then "add" hands them to `onPick`, which saves each as a
 * meal on the day being planned.
 */
export function MealIdeas({
    pantryId,
    onPick,
}: {
    pantryId: number
    onPick: (ideas: MealIdea[]) => Promise<unknown>
}) {
    const suggest = useSuggestMeals()
    const dismiss = useDismissMealIdea()
    const addToList = useAddToShoppingList()

    const [steer, setSteer] = useState('')
    const [ideas, setIdeas] = useState<MealIdea[]>([])
    const [asked, setAsked] = useState(false)
    const [listed, setListed] = useState<Set<string>>(() => new Set())
    const [selected, setSelected] = useState<Set<string>>(() => new Set())
    const [busy, setBusy] = useState<string | null>(null)
    const [loadingMore, setLoadingMore] = useState(false)

    const toggle = (name: string) =>
        setSelected((prev) => {
            const next = new Set(prev)
            if (next.has(name)) next.delete(name)
            else next.add(name)
            return next
        })
    const picked = ideas.filter((i) => selected.has(i.name))

    const getIdeas = async (more: boolean) => {
        setLoadingMore(more)
        const { ideas: next } = await suggest.mutateAsync({
            steer: steer.trim() || undefined,
            // "more" and "new ideas" both leave out what's shown, so the server
            // asks for different dishes instead of returning its cached batch.
            exclude: ideas.length > 0 ? ideas.map((i) => i.name) : undefined,
        })
        setAsked(true)
        setIdeas((prev) => (more ? [...prev, ...next] : next))
        if (!more) setSelected(new Set())
    }

    const thinking = (
        <AiWorking
            label="thinking of dishes"
            messages={[
                'looking through your pantry…',
                'thinking of dishes…',
                'checking you have everything…',
                'almost there…',
            ]}
        />
    )

    const run = async (name: string, fn: () => Promise<unknown>) => {
        setBusy(name)
        try {
            await fn()
        } finally {
            setBusy(null)
        }
    }

    const listExtras = (idea: MealIdea) =>
        run(idea.name, async () => {
            await addToList.mutateAsync({ pantryId, itemIds: [], names: idea.missingOptional })
            setListed((prev) => new Set(prev).add(idea.name))
        })

    const notForUs = (idea: MealIdea) => {
        setIdeas((prev) => prev.filter((i) => i !== idea))
        setSelected((prev) => {
            const next = new Set(prev)
            next.delete(idea.name)
            return next
        })
        dismiss.mutate(idea.name)
    }

    return (
        <div className="meal-ideas">
            <div className="section-label picker-section">ideas from your pantry</div>
            <form
                className="idea-steer"
                onSubmit={(e) => {
                    e.preventDefault()
                    getIdeas(false).catch(() => {})
                }}
            >
                <input
                    className="field"
                    value={steer}
                    maxLength={80}
                    onChange={(e) => setSteer(e.target.value)}
                    placeholder="anything in mind? quick, vegetarian…"
                    aria-label="steer the ideas"
                />
                <button type="submit" className="btn-pill" disabled={suggest.isPending}>
                    {asked ? 'new ideas' : 'get ideas'}
                </button>
            </form>

            {suggest.isPending && !loadingMore && thinking}
            {suggest.isError && !suggest.isPending && (
                <div className="picker-hint" role="alert">
                    {ideasError(suggest.error)}
                </div>
            )}
            {asked && !suggest.isPending && !suggest.isError && ideas.length === 0 && (
                <div className="picker-hint">
                    no ideas from what’s in stock. try a different steer, or restock a few things.
                </div>
            )}

            {ideas.length > 0 && (
                <div className="idea-list">
                    {ideas.map((idea) => {
                        const on = selected.has(idea.name)
                        return (
                            <div className={`idea-card${on ? ' selected' : ''}`} key={idea.name}>
                                <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={on}
                                    className="idea-pick"
                                    onClick={() => toggle(idea.name)}
                                >
                                    <span className={`check-circle${on ? ' checked' : ''}`}>
                                        <span className="ring">
                                            {on && <CheckIcon size={15} />}
                                        </span>
                                    </span>
                                    <span className="idea-text">
                                        <span className="idea-head">
                                            <span className="idea-name">{idea.name}</span>
                                            {idea.course === 'side' && (
                                                <span className="meal-tag">side</span>
                                            )}
                                        </span>
                                        <span className="idea-meta">
                                            {idea.cuisine.toLowerCase()} · {idea.minutes} min
                                        </span>
                                        <span className="idea-desc">{idea.description}</span>
                                        <span className="idea-uses">
                                            uses {idea.uses.map((u) => u.name).join(', ')}
                                        </span>
                                        {idea.missingOptional.length > 0 && (
                                            <span className="idea-extras">
                                                nice to have: {idea.missingOptional.join(', ')}
                                            </span>
                                        )}
                                    </span>
                                </button>
                                <div className="idea-actions">
                                    {idea.missingOptional.length > 0 && (
                                        <button
                                            type="button"
                                            className="add-pill"
                                            disabled={busy !== null || listed.has(idea.name)}
                                            onClick={() => listExtras(idea).catch(() => {})}
                                        >
                                            {listed.has(idea.name) ? (
                                                <CheckIcon size={16} />
                                            ) : (
                                                <ShoppingCartIcon size={16} />
                                            )}
                                            {listed.has(idea.name)
                                                ? 'on the list'
                                                : 'extras to list'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="picker-dismiss idea-dismiss"
                                        aria-label={`${idea.name} is not for us`}
                                        title="not for us"
                                        onClick={() => notForUs(idea)}
                                    >
                                        <ThumbDownIcon size={17} />
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                    {suggest.isPending && loadingMore && thinking}
                    {!suggest.isPending && (
                        <button
                            type="button"
                            className="btn-dashed idea-more"
                            onClick={() => getIdeas(true).catch(() => {})}
                        >
                            <PlusIcon size={17} />
                            more ideas
                        </button>
                    )}
                </div>
            )}

            {picked.length > 0 && (
                <div className="idea-add-bar">
                    <button
                        type="button"
                        className="btn-primary idea-add"
                        disabled={busy !== null}
                        onClick={() => run('add', () => onPick(picked)).catch(() => {})}
                    >
                        <PlusIcon size={18} />
                        {busy === 'add' ? 'adding…' : `add ${picked.length} to plan`}
                    </button>
                </div>
            )}
        </div>
    )
}
