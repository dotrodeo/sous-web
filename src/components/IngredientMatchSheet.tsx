import { useMemo, useState } from 'react'
import { BottomSheet } from './BottomSheet'
import { CheckIcon, SearchIcon } from './Icons'
import { useRemoveIngredientLink, useSetIngredientLink } from '../hooks/useIngredientLinks'
import { useUpsertPantryItem } from '../hooks/usePantry'
import { sameName } from '../lib/ingredientMatch'
import { ingredientKey, type PantryMatchedIngredient } from '../lib/recipeHelper'
import type { PantryItem } from '../lib/types'

/**
 * Fix how one ingredient matches the pantry (#39): pick the right pantry item, add
 * it to the pantry, say it's not in the pantry, or "always have, don't track".
 * Saved for the household by ingredient name, so it applies to every recipe with
 * that ingredient.
 */
export function IngredientMatchSheet({
    match,
    line,
    pantryItems,
    pantryId,
    onClose,
}: {
    match: PantryMatchedIngredient
    /** The ingredient line as shown (scaled). */
    line: string
    pantryItems: PantryItem[]
    /** The household's pantry, for adding the ingredient to it. */
    pantryId: number | undefined
    onClose: () => void
}) {
    const setLink = useSetIngredientLink()
    const removeLink = useRemoveIngredientLink()
    const addItem = useUpsertPantryItem()
    const [query, setQuery] = useState('')
    const key = ingredientKey(match.ingredient)
    const name = match.ingredient.item?.trim()
    const noMatch = match.link?.noMatch ?? false
    const busy = setLink.isPending || removeLink.isPending || addItem.isPending
    const failed = setLink.isError || removeLink.isError || addItem.isError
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
            <p className="match-note">your choice applies to every recipe with “{key}”.</p>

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
