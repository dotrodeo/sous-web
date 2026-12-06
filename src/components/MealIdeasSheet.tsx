import { useState } from 'react'
import { BottomSheet } from './BottomSheet'
import { CheckIcon, PlusIcon, ShoppingCartIcon, ThumbDownIcon } from './Icons'
import { useAiEnabled, useDismissMealIdea, useSuggestMeals } from '../hooks/useMealIdeas'
import { useAddMealsToPlan, useUpsertMeal } from '../hooks/useMeals'
import { useAddToShoppingList } from '../hooks/usePantry'
import { useAddPlanDay, useAddRecipesToPlan } from '../hooks/usePlan'
import { ApiError } from '../lib/api'
import { dayKey, isoFromKey, todayKey } from '../lib/planDates'
import { recipeAvailability } from '../lib/recipeHelper'
import type { IngredientLink, MealIdea, PantryItem, Plan, Recipe } from '../lib/types'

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
 * "what can i make?" on the Plan screen: saved recipes the pantry covers now, then
 * (for users with AI access) new dish ideas from what's in stock. Either goes on
 * today's plan; an idea is saved as a meal.
 */
export function MealIdeasSheet({
    plan,
    recipes,
    pantryItems,
    links,
    pantryId,
    onOpenRecipe,
    onClose,
}: {
    plan: Plan
    recipes: Recipe[]
    pantryItems: PantryItem[]
    links: IngredientLink[]
    pantryId: number
    onOpenRecipe: (id: number) => void
    onClose: () => void
}) {
    const aiEnabled = useAiEnabled()
    const suggest = useSuggestMeals()
    const dismiss = useDismissMealIdea()
    const upsertMeal = useUpsertMeal()
    const addMeals = useAddMealsToPlan()
    const addRecipes = useAddRecipesToPlan()
    const addDay = useAddPlanDay()
    const addToList = useAddToShoppingList()

    const [steer, setSteer] = useState('')
    const [ideas, setIdeas] = useState<MealIdea[]>([])
    const [asked, setAsked] = useState(false)
    /** Names of what's been added to today or the list, to show a check. */
    const [added, setAdded] = useState<Set<string>>(() => new Set())
    const [listed, setListed] = useState<Set<string>>(() => new Set())
    const [busy, setBusy] = useState<string | null>(null)

    // Fixed when the sheet opens, so adding one to the plan doesn't reshuffle the list.
    const [canMake] = useState(() =>
        recipes
            .filter((r) => {
                const { have, need } = recipeAvailability(r, pantryItems, links)
                return need > 0 && have >= need
            })
            .sort((a, b) => a.name.localeCompare(b.name)),
    )

    const getIdeas = async (more: boolean) => {
        const request = {
            steer: steer.trim() || undefined,
            exclude: more ? ideas.map((i) => i.name) : undefined,
        }
        const { ideas: next } = await suggest.mutateAsync(request)
        setAsked(true)
        setIdeas((prev) => (more ? [...prev, ...next] : next))
    }

    /** Today's plan day, made if the plan doesn't have one yet. */
    const todayId = async (): Promise<number> => {
        const key = todayKey()
        const existing = plan.planDays.find((d) => dayKey(d.date) === key)
        if (existing) return existing.id
        const updated = await addDay.mutateAsync({ planId: plan.id, date: isoFromKey(key) })
        const day = updated.planDays.find((d) => dayKey(d.date) === key)
        if (!day) throw new Error('no plan day for today')
        return day.id
    }

    const run = async (key: string, fn: () => Promise<unknown>, done: (key: string) => void) => {
        setBusy(key)
        try {
            await fn()
            done(key)
        } finally {
            setBusy(null)
        }
    }
    const markAdded = (key: string) => setAdded((prev) => new Set(prev).add(key))
    const markListed = (key: string) => setListed((prev) => new Set(prev).add(key))

    const addRecipeToday = (recipe: Recipe) =>
        run(
            `recipe-${recipe.id}`,
            async () =>
                addRecipes.mutateAsync({ planDayId: await todayId(), recipeIds: [recipe.id] }),
            markAdded,
        )

    const addIdeaToday = (idea: MealIdea) =>
        run(
            `idea-${idea.name}`,
            async () => {
                const planDayId = await todayId()
                const meal = await upsertMeal.mutateAsync({
                    name: idea.name,
                    items: idea.uses.map((u) => ({
                        pantryItemId: u.pantryItemId,
                        optional: u.optional,
                    })),
                })
                await addMeals.mutateAsync({ planDayId, mealIds: [meal.id] })
            },
            markAdded,
        )

    const listExtras = (idea: MealIdea) =>
        run(
            `idea-${idea.name}`,
            () => addToList.mutateAsync({ pantryId, itemIds: [], names: idea.missingOptional }),
            markListed,
        )

    const notForUs = (idea: MealIdea) => {
        setIdeas((prev) => prev.filter((i) => i !== idea))
        dismiss.mutate(idea.name)
    }

    return (
        <BottomSheet onClose={onClose} className="plan-shop meal-ideas">
            <div className="sheet-head">
                <span className="sheet-title">what can i make?</span>
            </div>
            <div className="sheet-subtitle">from what’s in your pantry right now</div>

            <div className="plan-shop-list">
                <div className="plan-shop-section">
                    <div className="plan-shop-label">from your recipes</div>
                    {canMake.length === 0 ? (
                        <div className="plan-shop-empty">
                            none of your recipes are fully stocked right now.
                        </div>
                    ) : (
                        canMake.map((recipe) => {
                            const key = `recipe-${recipe.id}`
                            return (
                                <div className="picker-row" key={recipe.id}>
                                    <span
                                        className="status-dot"
                                        style={{ background: 'var(--stocked)' }}
                                    />
                                    <button
                                        type="button"
                                        className="name idea-recipe-name"
                                        onClick={() => onOpenRecipe(recipe.id)}
                                    >
                                        {recipe.name}
                                    </button>
                                    <TodayButton
                                        done={added.has(key)}
                                        busy={busy === key}
                                        onClick={() => addRecipeToday(recipe).catch(() => {})}
                                    />
                                </div>
                            )
                        })
                    )}
                </div>

                {aiEnabled && (
                    <div className="plan-shop-section">
                        <div className="plan-shop-label">new ideas</div>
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
                            <div className="plan-shop-empty" role="status">
                                thinking of dishes…
                            </div>
                        )}
                        {suggest.isError && !suggest.isPending && (
                            <div className="plan-shop-empty" role="alert">
                                {ideasError(suggest.error)}
                            </div>
                        )}
                        {asked && !suggest.isPending && ideas.length === 0 && !suggest.isError && (
                            <div className="plan-shop-empty">
                                no ideas from what’s in stock. try a different steer, or restock a
                                few things.
                            </div>
                        )}

                        {ideas.map((idea) => {
                            const key = `idea-${idea.name}`
                            return (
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
                                        <TodayButton
                                            done={added.has(key)}
                                            busy={busy === key}
                                            onClick={() => addIdeaToday(idea).catch(() => {})}
                                        />
                                        {idea.missingOptional.length > 0 && (
                                            <button
                                                type="button"
                                                className="add-pill idea-list"
                                                disabled={busy === key || listed.has(key)}
                                                onClick={() => listExtras(idea).catch(() => {})}
                                            >
                                                {listed.has(key) ? (
                                                    <CheckIcon size={16} />
                                                ) : (
                                                    <ShoppingCartIcon size={16} />
                                                )}
                                                {listed.has(key) ? 'on the list' : 'extras to list'}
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

                        {ideas.length > 0 && !suggest.isPending && (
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
        </BottomSheet>
    )
}

function TodayButton({
    done,
    busy,
    onClick,
}: {
    done: boolean
    busy: boolean
    onClick: () => void
}) {
    return (
        <button type="button" className="add-pill" disabled={done || busy} onClick={onClick}>
            {done ? <CheckIcon size={16} /> : <PlusIcon size={16} />}
            {done ? 'added' : 'today'}
        </button>
    )
}
