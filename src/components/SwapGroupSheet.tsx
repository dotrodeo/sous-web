import { useMemo, useState } from 'react'
import { BottomSheet } from './BottomSheet'
import { PlusIcon, TrashIcon, XIcon } from './Icons'
import { SaveButton } from './SaveButton'
import { useDeleteSwapGroup, useUpsertSwapGroup } from '../hooks/useSwapGroups'
import {
    MAX_SWAP_ITEM,
    MAX_SWAP_NAME,
    swapGroupPatch,
    swapSuggestions,
    withSwapItem,
} from '@shared/swapGroups'
import type { PantryItem, SwapGroupPatch } from '@shared/types'

/** A group to edit, or a new one (no id) with what's known so far. */
export type SwapGroupDraft = SwapGroupPatch

/** Create or edit a swap group: ingredients to use in place of each other. */
export function SwapGroupSheet({
    initial,
    pantryItems,
    onClose,
}: {
    initial: SwapGroupDraft
    pantryItems: PantryItem[]
    onClose: () => void
}) {
    const upsert = useUpsertSwapGroup()
    const remove = useDeleteSwapGroup()
    const [name, setName] = useState(initial.name)
    const [items, setItems] = useState(initial.items)
    const [typed, setTyped] = useState('')
    const [confirming, setConfirming] = useState(false)

    const add = (raw: string) => {
        setItems((list) => withSwapItem(list, raw))
        setTyped('')
    }
    /** What a save would keep: anything still in the box counts too. */
    const pending = withSwapItem(items, typed)

    const suggestions = useMemo(
        () => swapSuggestions(items, typed, pantryItems),
        [items, typed, pantryItems],
    )

    const save = () => upsert.mutateAsync(swapGroupPatch(initial.id, name, pending))

    return (
        <BottomSheet onClose={onClose} className="swap-sheet">
            <div className="sheet-head">
                <span className="sheet-title">
                    {initial.id != null ? 'edit swaps' : 'new swaps'}
                </span>
                <SaveButton onSave={save} onSaved={onClose} disabled={pending.length < 2} />
            </div>
            <p className="match-note">
                when a recipe calls for one of these and it’s not in stock, another one counts. the
                first in stock is used.
            </p>

            <label className="sheet-label" htmlFor="swap-item">
                ingredients
            </label>
            {items.length > 0 && (
                <div className="swap-items">
                    {items.map((item) => (
                        <span className="swap-item" key={item}>
                            {item}
                            <button
                                type="button"
                                aria-label={`remove ${item}`}
                                onClick={() => setItems((list) => list.filter((i) => i !== item))}
                            >
                                <XIcon size={15} />
                            </button>
                        </span>
                    ))}
                </div>
            )}
            <form
                className="sheet-row"
                onSubmit={(e) => {
                    e.preventDefault()
                    add(typed)
                }}
            >
                <input
                    id="swap-item"
                    className="field grow"
                    autoFocus={initial.id == null}
                    autoComplete="off"
                    maxLength={MAX_SWAP_ITEM}
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder={items.length ? 'add another' : 'peanut oil'}
                />
                <button
                    type="submit"
                    className="btn-round"
                    aria-label="add ingredient"
                    disabled={!typed.trim()}
                >
                    <PlusIcon size={20} />
                </button>
            </form>
            {suggestions.length > 0 && (
                <div className="swap-suggestions">
                    {suggestions.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            className="match-option"
                            onClick={() => add(p.name)}
                        >
                            {p.name}
                        </button>
                    ))}
                </div>
            )}

            <label className="sheet-label" htmlFor="swap-name">
                name (optional)
            </label>
            <input
                id="swap-name"
                className="field"
                maxLength={MAX_SWAP_NAME}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="neutral oils"
            />

            {initial.id != null && (
                <button
                    type="button"
                    className="sheet-delete"
                    disabled={remove.isPending}
                    onClick={() =>
                        confirming
                            ? remove.mutate(initial.id!, { onSuccess: onClose })
                            : setConfirming(true)
                    }
                >
                    <TrashIcon size={20} />
                    {confirming ? 'tap again to delete' : 'delete these swaps'}
                </button>
            )}
            {remove.isError && (
                <p className="form-error" role="alert">
                    couldn’t delete. check your connection and try again.
                </p>
            )}
        </BottomSheet>
    )
}
