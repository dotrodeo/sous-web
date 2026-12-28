import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeftIcon, EditIcon, PlusIcon } from '../components/Icons'
import { SwapGroupSheet, type SwapGroupDraft } from '../components/SwapGroupSheet'
import { usePantry } from '../hooks/usePantry'
import { useSwapGroups } from '../hooks/useSwapGroups'

/** Settings → swaps: the household's groups of ingredients to use in place of each other. */
export function SwapGroupsPage() {
    const navigate = useNavigate()
    const { data: groups, isLoading, isError } = useSwapGroups()
    const { data: pantry } = usePantry()
    const pantryItems = useMemo(() => pantry?.pantryItems ?? [], [pantry])
    const [draft, setDraft] = useState<SwapGroupDraft | null>(null)
    const openAdd = () => setDraft({ name: '', items: [] })

    return (
        <>
            <div className="blob between">
                <div className="blob-actions">
                    <button
                        type="button"
                        className="fab"
                        aria-label="back"
                        onClick={() => navigate('/settings')}
                    >
                        <ChevronLeftIcon size={24} />
                    </button>
                    <button type="button" className="fab" aria-label="add swaps" onClick={openAdd}>
                        <PlusIcon size={24} />
                    </button>
                </div>
            </div>

            <div className="content narrow">
                <div className="detail-header">
                    <div className="detail-header-left">
                        <button
                            type="button"
                            className="btn-round"
                            aria-label="back"
                            onClick={() => navigate('/settings')}
                        >
                            <ChevronLeftIcon size={22} />
                        </button>
                        <h1 className="detail-title">swaps</h1>
                    </div>
                    <button type="button" className="btn-primary" onClick={openAdd}>
                        <PlusIcon size={20} />
                        add swaps
                    </button>
                </div>

                <h1 className="detail-mobile-title">swaps</h1>
                <p className="match-intro">
                    Ingredients you’re happy to use in place of each other. If a recipe calls for
                    one you’re out of and you have another, it’s ready to cook. Take out anything
                    that doesn’t suit you, such as an allergen.
                </p>

                {!isLoading && (groups ?? []).length === 0 && (
                    <div className="empty-state">
                        <div className="title">
                            {isError ? 'couldn’t load your swaps' : 'no swaps yet'}
                        </div>
                        {!isError && <div>Add one, such as peanut oil for vegetable oil.</div>}
                    </div>
                )}

                {(groups ?? []).length > 0 && (
                    <div className="match-rows">
                        {(groups ?? []).map((g) => (
                            <div className="match-row" key={g.id}>
                                <div className="match-row-text">
                                    <span className="match-row-name">{g.name}</span>
                                    <span className="match-row-target">{g.items.join(', ')}</span>
                                </div>
                                <button
                                    type="button"
                                    className="row-icon-btn edit"
                                    aria-label={`edit ${g.name}`}
                                    onClick={() => setDraft(g)}
                                >
                                    <EditIcon size={20} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {draft && (
                <SwapGroupSheet
                    initial={draft}
                    pantryItems={pantryItems}
                    onClose={() => setDraft(null)}
                />
            )}
        </>
    )
}
