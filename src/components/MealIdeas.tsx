import { useState } from 'react'
import { CheckIcon, PlusIcon, ShoppingCartIcon, ThumbDownIcon } from './Icons'
import { useDismissMealIdea, useSuggestMeals } from '../hooks/useMealIdeas'
import { useAddToShoppingList } from '../hooks/usePantry'
import { ApiError } from '../lib/api'
import type { MealIdea } from '../lib/types'

/** Why ideas didn't come, in the app's words. */
function ideasError(err: unknown): string {
    if (err instanceof ApiError) {
        if (err.status === 403) return 'ai features aren’t turned on for your account.'
        if (err.status === 429) return 'that’s a lot of ideas. try again in a few minutes.'
        if (err.status === 503) return 'meal ideas aren’t set up on the server yet.'
    }
    return 'couldn’t get ideas. try again.'
}

/**
 * AI meal ideas in the "a meal" tab of add-to-plan, for users with AI access: real
 * dishes from what's in stock, with an optional short steer. Picking one hands it
 * to `onPick`, which saves it as a meal on the day being planned.
 */
export function MealIdeas({
    pantryId,
    onPick,
}: {
    pantryId: number
    onPick: (idea: MealIdea) => Promise<unknown>
}) {
    const suggest = useSuggestMeals()
    const dismiss = useDismissMealIdea()
    const addToList = useAddToShoppingList()

    const [steer, setSteer] = useState('')
    const [ideas, setIdeas] = useState<MealIdea[]>([])
    const [asked, setAsked] = useState(false)
    const [listed, setListed] = useState<Set<string>>(() => new Set())
    const [busy, setBusy] = useState<string | null>(null)

    const getIdeas = async (more: boolean) => {
        const { ideas: next } = await suggest.mutateAsync({
            steer: steer.trim() || undefined,
            exclude: more ? ideas.map((i) => i.name) : undefined,
        })
        setAsked(true)
        setIdeas((prev) => (more ? [...prev, ...next] : next))
    }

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

            {suggest.isPending && (
                <div className="picker-hint" role="status">
                    thinking of dishes…
                </div>
            )}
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
                    {ideas.map((idea) => (
                        <div className="idea-card" key={idea.name}>
                            <div className="idea-head">
                                <div className="idea-name">{idea.name}</div>
                                <div className="idea-meta">
                                    {idea.cuisine.toLowerCase()} · {idea.minutes} min
                                </div>
                            </div>
                            <div className="idea-desc">{idea.description}</div>
                            <div className="idea-uses">
                                uses {idea.uses.map((u) => u.name).join(', ')}
                            </div>
                            {idea.missingOptional.length > 0 && (
                                <div className="idea-extras">
                                    nice to have: {idea.missingOptional.join(', ')}
                                </div>
                            )}
                            <div className="idea-actions">
                                <button
                                    type="button"
                                    className="add-pill"
                                    disabled={busy !== null}
                                    onClick={() =>
                                        run(idea.name, () => onPick(idea)).catch(() => {})
                                    }
                                >
                                    <PlusIcon size={16} />
                                    add
                                </button>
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
                                        {listed.has(idea.name) ? 'on the list' : 'extras to list'}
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
                    ))}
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
        </div>
    )
}
