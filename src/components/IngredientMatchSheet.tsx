import { useMemo, useState } from 'react'
import { BottomSheet } from './BottomSheet'
import { CheckIcon, SearchIcon } from './Icons'
import { useRemoveIngredientLink, useSetIngredientLink } from '../hooks/useIngredientLinks'
import { useSetRecipeSwap } from '../hooks/useSwapGroups'
import { useUpsertPantryItem } from '../hooks/usePantry'
import { sameName } from '@shared/ingredientMatch'
import { ingredientKey, type PantryMatchedIngredient } from '@shared/recipeHelper'
import type { PantryItem, SwapGroup } from '@shared/types'
import type { SwapGroupDraft } from './SwapGroupSheet'

/** The other ingredients of the groups, shortened to a few. */
function swapNames(groups: SwapGroup[], name: string): string {
    const others = [...new Set(groups.flatMap((g) => g.items))].filter((i) => !sameName(i, name))
    return others.length > 3
        ? `${others.slice(0, 3).join(', ')} and ${others.length - 3} more`
        : others.join(', ')
}

/**
 * Fix how one ingredient matches the pantry (#39): pick the right pantry item, add
 * it to the pantry, say it's not in the pantry, or "always have, don't track".
 * Saved for the household by ingredient name, so it applies to every recipe with
 * that ingredient. Swaps (something else to use when it's not in stock) are set
 * from here too: they're a separate choice, and can be off for this recipe.
 */
export function IngredientMatchSheet({
    match,
    line,
    pantryItems,
    pantryId,
    recipeId,
    swapGroups,
    swapsOff,
    onEditSwaps,
    onClose,
}: {
    match: PantryMatchedIngredient
    /** The ingredient line as shown (scaled). */
    line: string
    pantryItems: PantryItem[]
    /** The household's pantry, for adding the ingredient to it. */
    pantryId: number | undefined
    recipeId: number
    /** The swap groups this ingredient is in; undefined while they aren't loaded. */
    swapGroups: SwapGroup[] | undefined
    /** This recipe turned swaps off for this ingredient. */
    swapsOff: boolean
    /** Open a swap group's editor in place of this sheet. */
    onEditSwaps: (draft: SwapGroupDraft) => void
    onClose: () => void
}) {
    const setLink = useSetIngredientLink()
    const removeLink = useRemoveIngredientLink()
    const addItem = useUpsertPantryItem()
    const setSwap = useSetRecipeSwap()
    const [query, setQuery] = useState('')
    const key = ingredientKey(match.ingredient)
    const name = match.ingredient.item?.trim()
    const noMatch = match.link?.noMatch ?? false
    const busy = setLink.isPending || removeLink.isPending || addItem.isPending || setSwap.isPending
    const failed = setLink.isError || removeLink.isError || addItem.isError || setSwap.isError
    /** Offer to add the ingredient only when the pantry has nothing by its name. */
    const canAdd =
        name != null && pantryId != null && !pantryItems.some((p) => sameName(name, p.name))

    const current = match.untracked
        ? 'always have (not tracked)'
        : match.pantryItem
          ? `${match.pantryItem.name}${match.link && !noMatch ? ' (your match)' : ' (automatic)'}`
          : noMatch
            ? 'not in your pantry (your choice)'
            : 'nothing in your pantry'

    const options = useMemo(() => {
        const q = query.trim().toLowerCase()
        return [...pantryItems]
            .filter((p) => !q || p.name.toLowerCase().includes(q))
            .sort((a, b) => a.name.localeCompare(b.name))
            .slice(0, 60)
    }, [pantryItems, query])

    const save = (pantryItemId: number | null, opts: { noMatch?: boolean } = {}) =>
        setLink.mutate({ name: key, pantryItemId, ...opts }, { onSuccess: onClose })

    /** Add the ingredient as a new, in-stock pantry item and match it to that. */
    const addToPantry = () => {
        if (!name || pantryId == null) return
        addItem.mutate(
            { pantryId, patch: { name, isInStock: true } },
            { onSuccess: (item) => save(item.id) },
        )
    }

    return (
        <BottomSheet onClose={onClose} className="match-sheet">
            <div className="sheet-head">
                <span className="sheet-title">match ingredient</span>
            </div>
            <div className="sheet-subtitle">
                <strong>{line}</strong>
                <br />
                matched to: {current}
            </div>
            {name && swapGroups && !match.untracked && (
                <div className="swap-box">
                    <div>
                        {match.swap ? (
                            <>
                                using <strong>{match.swap.name}</strong> instead
                            </>
                        ) : swapsOff ? (
                            'swaps are off in this recipe'
                        ) : swapGroups.length > 0 ? (
                            <>
                                swaps with <strong>{swapNames(swapGroups, name)}</strong>
                            </>
                        ) : (
                            'does something else work just as well?'
                        )}
                    </div>
                    <div className="swap-box-actions">
                        {(match.swap || swapsOff) && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    setSwap.mutate(
                                        { recipeId, name: key, allowed: swapsOff },
                                        { onSuccess: onClose },
                                    )
                                }
                            >
                                {swapsOff ? 'allow swaps here' : 'not in this recipe'}
                            </button>
                        )}
                        {swapGroups.length === 0 ? (
                            <button
                                type="button"
                                onClick={() => onEditSwaps({ name: '', items: [key] })}
                            >
                                add a swap
                            </button>
                        ) : (
                            swapGroups.map((g) => (
                                <button key={g.id} type="button" onClick={() => onEditSwaps(g)}>
                                    edit {g.name}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
            <p className="match-note">
                the pantry item you pick applies to every recipe with “{key}”.
            </p>

            <div className="search-bar match-search">
                <SearchIcon size={20} />
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="search your pantry"
                    aria-label="search your pantry"
                />
            </div>

            <div className="match-list" role="listbox" aria-label="pantry items">
                {options.map((p) => {
                    const selected = !match.untracked && !noMatch && match.pantryItem?.id === p.id
                    return (
                        <button
                            key={p.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`match-option${selected ? ' selected' : ''}`}
                            disabled={busy}
                            onClick={() => save(p.id)}
                        >
                            <span>{p.name}</span>
                            {selected && <CheckIcon size={18} />}
                        </button>
                    )
                })}
                {options.length === 0 && (
                    <div className="match-empty">no pantry items match “{query}”.</div>
                )}
            </div>

            <div className="match-actions">
                {canAdd && (
                    <button
                        type="button"
                        className="sheet-secondary"
                        disabled={busy}
                        onClick={addToPantry}
                    >
                        add “{name}” to my pantry
                    </button>
                )}
                {name && (
                    <button
                        type="button"
                        className="sheet-secondary"
                        disabled={busy || (noMatch && !match.pantryItem)}
                        onClick={() => save(null, { noMatch: true })}
                    >
                        not in my pantry
                    </button>
                )}
                <button
                    type="button"
                    className="sheet-secondary"
                    disabled={busy || match.untracked}
                    onClick={() => save(null)}
                >
                    always have — don’t track
                </button>
                {match.link && (
                    <button
                        type="button"
                        className="sheet-secondary"
                        disabled={busy}
                        onClick={() => removeLink.mutate(match.link!.id, { onSuccess: onClose })}
                    >
                        use automatic matching
                    </button>
                )}
            </div>
            {failed && (
                <p className="form-error" role="alert">
                    couldn’t save. check your connection and try again.
                </p>
            )}
        </BottomSheet>
    )
}
