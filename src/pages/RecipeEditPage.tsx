import { useEffect, useMemo, useRef, useState, type FocusEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { SaveButton } from '../components/SaveButton'
import {
    AlertCircleIcon,
    CheckIcon,
    LinkIcon,
    MoreIcon,
    PlusIcon,
    TrashIcon,
    XIcon,
} from '../components/Icons'
import { SortableList, SortableRow } from '../components/Sortable'
import { useImportRecipe, useRecipe, useRecipeTags, useUpsertRecipe } from '../hooks/useRecipes'
import { hasTag, isNewTag, normalizeTag, resolveTag, suggestTags } from '@shared/tags'
import {
    canSaveRecipe,
    recipeDraft,
    recipePatch,
    retyped,
    textRow,
    withImport,
    type EditRow,
    type RecipeDraft,
} from '@shared/recipeEdit'

const describeIngredient = (row: EditRow) => row.text.trim() || 'blank ingredient'
/** A step for the drag handle's label and screen-reader announcements. */
const describeStep = (row: EditRow) => {
    const text = row.text.trim()
    if (!text) return 'blank step'
    return text.length > 40 ? `step “${text.slice(0, 40)}…”` : `step “${text}”`
}

/** Loads the recipe (edit) or seeds an empty form (new), then key-remounts the
 *  form so its initial state is set once without a setState-in-effect. */
export function RecipeEditPage() {
    const { id } = useParams()
    const recipeId = id ? Number(id) : undefined
    const { data: recipe, isLoading } = useRecipe(recipeId)

    if (recipeId == null) {
        return <RecipeEditForm key="new" recipeId={undefined} initial={recipeDraft()} />
    }

    if (!recipe) {
        return (
            <div className="content edit">
                <div className="empty-state">
                    <div className="title">{isLoading ? 'loading…' : 'recipe not found'}</div>
                </div>
            </div>
        )
    }

    return <RecipeEditForm key={recipe.id} recipeId={recipe.id} initial={recipeDraft(recipe)} />
}

function RecipeEditForm({
    recipeId,
    initial,
}: {
    recipeId: number | undefined
    initial: RecipeDraft
}) {
    const navigate = useNavigate()
    const upsertRecipe = useUpsertRecipe()
    const importRecipe = useImportRecipe()

    const isNew = recipeId == null
    const title = isNew ? 'new recipe' : 'edit recipe'

    const [name, setName] = useState(initial.name)
    const [prep, setPrep] = useState(initial.prep)
    const [cook, setCook] = useState(initial.cook)
    const [servings, setServings] = useState(initial.servings)
    const [ingredients, setIngredients] = useState(initial.ingredients)
    const [instructions, setInstructions] = useState(initial.instructions)
    const [notes, setNotes] = useState(initial.notes)
    /** A new recipe's imported page, saved as its source. */
    const [source, setSource] = useState(initial.source)
    const [tags, setTags] = useState(initial.tags)
    /** Phones: the ingredient whose ⋯ menu (optional toggle) is open. */
    const [optMenu, setOptMenu] = useState<string | null>(null)
    useEffect(() => {
        if (!optMenu) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOptMenu(null)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [optMenu])
    /** Sets an ingredient optional (or not) by hand; it no longer follows the text. */
    const toggleOptional = (id: string) =>
        setIngredients((prev) =>
            prev.map((x) => (x.id === id ? { ...x, optional: !x.optional, optionalSet: true } : x)),
        )
    const [addingTag, setAddingTag] = useState(false)
    const [newTag, setNewTag] = useState('')
    const tagInputRef = useRef<HTMLInputElement>(null)
    const tagSuggestionsRef = useRef<HTMLDivElement>(null)
    const { data: householdTags } = useRecipeTags()
    const tagNames = useMemo(() => (householdTags ?? []).map((t) => t.name), [householdTags])
    const tagSuggestions = addingTag ? suggestTags(newTag, tagNames, tags) : []
    const canCreateTag = addingTag && isNewTag(newTag, tagNames, tags)
    // The tag field is at the bottom of the form: bring the suggestions into view
    // (above the bottom nav and the phone keyboard) when the picker opens.
    useEffect(() => {
        if (!addingTag) return
        const id = window.setTimeout(() => {
            const el = tagSuggestionsRef.current
            if (!el) return
            // Visible bottom: above the phone keyboard (visualViewport) and the bottom nav.
            const nav = document.querySelector('.bottom-nav')?.getBoundingClientRect()
            const navHeight = nav && nav.top < window.innerHeight ? window.innerHeight - nav.top : 0
            const visibleBottom = (window.visualViewport?.height ?? window.innerHeight) - navHeight
            const overflow = el.getBoundingClientRect().bottom + 16 - visibleBottom
            if (overflow > 0) window.scrollBy({ top: overflow, behavior: 'smooth' })
        }, 250)
        return () => window.clearTimeout(id)
    }, [addingTag])

    const [importOpen, setImportOpen] = useState(false)
    const [importUrl, setImportUrl] = useState('')
    const [importError, setImportError] = useState('')

    const draft: RecipeDraft = {
        name,
        prep,
        cook,
        servings,
        ingredients,
        instructions,
        notes,
        tags,
        source,
    }
    const canSave = canSaveRecipe(draft)

    /** Adds a tag, reusing the household's spelling when it already exists. */
    const addTag = (raw: string) => {
        const v = resolveTag(raw, tagNames)
        if (v) setTags((prev) => (hasTag(prev, v) ? prev : [...prev, v]))
    }
    const commitTag = () => {
        addTag(newTag)
        setNewTag('')
        setAddingTag(false)
    }
    /** A suggestion was picked: add it and keep the picker open for more. */
    const pickTag = (name: string) => {
        addTag(name)
        setNewTag('')
        tagInputRef.current?.focus()
    }
    /** Focus moving between the text box and its suggestions isn't leaving the picker. */
    const leavingTagPicker = (e: FocusEvent) =>
        !(e.relatedTarget as HTMLElement | null)?.closest('[data-tag-picker]')

    const save = async () => {
        if (!canSave) throw new Error('nothing to save')
        return upsertRecipe.mutateAsync(recipePatch(draft, recipeId))
    }

    const runImport = () => {
        const url = importUrl.trim()
        if (!url) {
            setImportError('Paste a recipe URL first.')
            return
        }
        setImportError('')
        importRecipe.mutate(url, {
            onSuccess: (data) => {
                if (!data) {
                    setImportError(
                        'Could not read a recipe from that link. Check the URL and try again.',
                    )
                    return
                }
                const filled = withImport(draft, data, url)
                setName(filled.name)
                setPrep(filled.prep)
                setCook(filled.cook)
                setServings(filled.servings)
                setIngredients(filled.ingredients)
                setInstructions(filled.instructions)
                setNotes(filled.notes)
                setSource(filled.source)
                setImportOpen(false)
                setImportUrl('')
            },
            onError: () =>
                setImportError(
                    'Could not read a recipe from that link. Check the URL and try again.',
                ),
        })
    }

    return (
        <>
            <div className="blob">
                <div className="blob-actions" />
            </div>

            <div className="content edit">
                {/* Sticky: the title and save stay reachable however far the form scrolls. */}
                <div className="edit-bar">
                    <h1 className="edit-title">{title}</h1>
                    <div className="edit-bar-actions">
                        {isNew && (
                            <button
                                type="button"
                                className="btn-text"
                                onClick={() => setImportOpen(true)}
                            >
                                import
                            </button>
                        )}
                        <SaveButton
                            onSave={save}
                            onSaved={(saved) => navigate(`/recipes/${saved.id}`)}
                            disabled={!canSave}
                        />
                    </div>
                </div>

                <div className="form-field">
                    <label className="form-label" htmlFor="r-name">
                        name
                    </label>
                    <input
                        id="r-name"
                        className="field"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="hot tamales"
                    />
                </div>

                <div className="meta-grid">
                    <div>
                        <label className="form-label" htmlFor="r-prep">
                            prep time
                        </label>
                        <input
                            id="r-prep"
                            className="field"
                            value={prep}
                            onChange={(e) => setPrep(e.target.value)}
                            placeholder="15 minutes"
                        />
                    </div>
                    <div>
                        <label className="form-label" htmlFor="r-cook">
                            cook time
                        </label>
                        <input
                            id="r-cook"
                            className="field"
                            value={cook}
                            onChange={(e) => setCook(e.target.value)}
                            placeholder="30 minutes"
                        />
                    </div>
                    <div>
                        <label className="form-label" htmlFor="r-serv">
                            servings
                        </label>
                        <input
                            id="r-serv"
                            className="field"
                            value={servings}
                            onChange={(e) => setServings(e.target.value)}
                            placeholder="5-6"
                        />
                    </div>
                </div>

                <div className="form-section">
                    <label className="form-label">ingredients</label>
                    <div className="edit-rows">
                        <SortableList
                            items={ingredients}
                            getId={(row) => row.id}
                            describe={describeIngredient}
                            onReorder={setIngredients}
                        >
                            {ingredients.map((row) => (
                                <SortableRow
                                    key={row.id}
                                    id={row.id}
                                    className="edit-row"
                                    label={describeIngredient(row)}
                                    disabled={ingredients.length < 2}
                                >
                                    <div className="ing-field">
                                        <input
                                            className="field"
                                            value={row.text}
                                            onChange={(e) =>
                                                setIngredients((prev) =>
                                                    prev.map((x) =>
                                                        x.id === row.id
                                                            ? retyped(x, e.target.value)
                                                            : x,
                                                    ),
                                                )
                                            }
                                            placeholder="1 cup flour"
                                        />
                                        {/* Phones show the state here; desktop has the pill. */}
                                        {row.optional && (
                                            <span className="opt-caption">optional</span>
                                        )}
                                    </div>
                                    {/* Desktop: the toggle itself. */}
                                    <button
                                        type="button"
                                        className={`opt-toggle${row.optional ? ' on' : ''}`}
                                        aria-pressed={!!row.optional}
                                        aria-label={`optional: ${describeIngredient(row)}`}
                                        title="optional: doesn't count as missing"
                                        onClick={() => toggleOptional(row.id)}
                                    >
                                        optional
                                    </button>
                                    {/* Phones: behind a ⋯ menu, to leave room for the text. */}
                                    <div className="opt-menu-wrap">
                                        <button
                                            type="button"
                                            className="opt-menu-btn"
                                            aria-label={`options: ${describeIngredient(row)}`}
                                            aria-haspopup="menu"
                                            aria-expanded={optMenu === row.id}
                                            onClick={() =>
                                                setOptMenu((open) =>
                                                    open === row.id ? null : row.id,
                                                )
                                            }
                                        >
                                            <MoreIcon size={20} />
                                        </button>
                                        {optMenu === row.id && (
                                            <>
                                                <div
                                                    className="menu-backdrop"
                                                    onClick={() => setOptMenu(null)}
                                                />
                                                <div className="opt-menu" role="menu">
                                                    <button
                                                        type="button"
                                                        role="menuitemcheckbox"
                                                        aria-checked={!!row.optional}
                                                        className="menu-item"
                                                        autoFocus
                                                        onClick={() => {
                                                            toggleOptional(row.id)
                                                            setOptMenu(null)
                                                        }}
                                                    >
                                                        <span className="opt-menu-text">
                                                            optional
                                                            <span className="hint">
                                                                doesn’t count as missing
                                                            </span>
                                                        </span>
                                                        <span
                                                            className={`opt-check${row.optional ? ' on' : ''}`}
                                                        >
                                                            {row.optional && (
                                                                <CheckIcon size={16} />
                                                            )}
                                                        </span>
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-remove"
                                        aria-label="remove ingredient"
                                        onClick={() =>
                                            setIngredients((prev) =>
                                                prev.filter((x) => x.id !== row.id),
                                            )
                                        }
                                    >
                                        <TrashIcon size={22} />
                                    </button>
                                </SortableRow>
                            ))}
                        </SortableList>
                        <button
                            type="button"
                            className="btn-dashed"
                            onClick={() => setIngredients((prev) => [...prev, textRow()])}
                        >
                            <PlusIcon size={18} />
                            add ingredient
                        </button>
                    </div>
                </div>

                <div className="form-section">
                    <label className="form-label">instructions</label>
                    <div className="edit-rows">
                        <SortableList
                            items={instructions}
                            getId={(row) => row.id}
                            describe={describeStep}
                            onReorder={setInstructions}
                        >
                            {instructions.map((row) => (
                                <SortableRow
                                    key={row.id}
                                    id={row.id}
                                    className="edit-row top"
                                    label={describeStep(row)}
                                    disabled={instructions.length < 2}
                                >
                                    <textarea
                                        className="field"
                                        value={row.text}
                                        onChange={(e) =>
                                            setInstructions((prev) =>
                                                prev.map((x) =>
                                                    x.id === row.id
                                                        ? { ...x, text: e.target.value }
                                                        : x,
                                                ),
                                            )
                                        }
                                        placeholder="Preheat the oven…"
                                    />
                                    <button
                                        type="button"
                                        className="btn-remove top"
                                        aria-label="remove instruction"
                                        onClick={() =>
                                            setInstructions((prev) =>
                                                prev.filter((x) => x.id !== row.id),
                                            )
                                        }
                                    >
                                        <TrashIcon size={22} />
                                    </button>
                                </SortableRow>
                            ))}
                        </SortableList>
                        <button
                            type="button"
                            className="btn-dashed"
                            onClick={() => setInstructions((prev) => [...prev, textRow()])}
                        >
                            <PlusIcon size={18} />
                            add instruction
                        </button>
                    </div>
                </div>

                <div className="form-section">
                    <label className="form-label" htmlFor="r-notes">
                        notes
                    </label>
                    <textarea
                        id="r-notes"
                        className="field notes-field"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Use half the chili, double the garlic…"
                    />
                </div>

                <div className="form-section">
                    <label className="form-label">tags</label>
                    <div className="tag-wrap">
                        {tags.map((tag, i) => (
                            <span className="tag-pill" key={`${tag}-${i}`}>
                                {tag}
                                <button
                                    type="button"
                                    className="tag-remove"
                                    aria-label="remove tag"
                                    onClick={() =>
                                        setTags((prev) => prev.filter((_, j) => j !== i))
                                    }
                                >
                                    <XIcon size={11} />
                                </button>
                            </span>
                        ))}
                        {addingTag ? (
                            <input
                                ref={tagInputRef}
                                className="tag-input"
                                data-tag-picker
                                autoFocus
                                value={newTag}
                                placeholder="tag name"
                                aria-label="tag name"
                                onChange={(e) => setNewTag(e.target.value)}
                                onBlur={(e) => {
                                    if (leavingTagPicker(e)) commitTag()
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        commitTag()
                                    } else if (e.key === 'Escape') {
                                        setAddingTag(false)
                                        setNewTag('')
                                    }
                                }}
                            />
                        ) : (
                            <button
                                type="button"
                                className="btn-dashed pill"
                                onClick={() => {
                                    setNewTag('')
                                    setAddingTag(true)
                                }}
                            >
                                <PlusIcon size={16} />
                                add tag
                            </button>
                        )}
                    </div>
                    {(tagSuggestions.length > 0 || canCreateTag) && (
                        <div
                            ref={tagSuggestionsRef}
                            className="tag-suggestions"
                            data-tag-picker
                            role="group"
                            aria-label="tag suggestions"
                            onBlur={(e) => {
                                if (leavingTagPicker(e)) commitTag()
                            }}
                        >
                            {tagSuggestions.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    className="tag-suggest"
                                    // Keep focus in the text box so it doesn't commit what's typed.
                                    onPointerDown={(e) => e.preventDefault()}
                                    onClick={() => pickTag(t)}
                                >
                                    {t}
                                </button>
                            ))}
                            {canCreateTag && (
                                <button
                                    type="button"
                                    className="tag-suggest create"
                                    onPointerDown={(e) => e.preventDefault()}
                                    onClick={() => pickTag(newTag)}
                                >
                                    <PlusIcon size={14} />
                                    create “{normalizeTag(newTag)}”
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {importOpen && (
                <div className="modal-backdrop" style={{ zIndex: 70 }}>
                    <div
                        className="modal-scrim"
                        onClick={() => !importRecipe.isPending && setImportOpen(false)}
                    />
                    <div className="modal-card wide">
                        <div className="import-head">
                            <div className="modal-badge info">
                                <LinkIcon size={24} />
                            </div>
                            <div className="import-title">import recipe</div>
                        </div>
                        <div className="import-body">
                            Paste a link to a recipe and we’ll pull out the ingredients, steps, and
                            details for you.
                        </div>
                        <input
                            className="field"
                            style={{ marginTop: 18 }}
                            type="url"
                            value={importUrl}
                            onChange={(e) => setImportUrl(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault()
                                    runImport()
                                }
                            }}
                            placeholder="https://…"
                        />
                        {importError && (
                            <div className="import-error">
                                <AlertCircleIcon size={18} style={{ flex: 'none', marginTop: 1 }} />
                                <span>{importError}</span>
                            </div>
                        )}
                        <div className="modal-actions">
                            <button
                                type="button"
                                className="btn-chip"
                                onClick={() => setImportOpen(false)}
                            >
                                cancel
                            </button>
                            <button
                                type="button"
                                className="btn-primary"
                                style={{ flex: 1, justifyContent: 'center' }}
                                disabled={importRecipe.isPending}
                                onClick={runImport}
                            >
                                {importRecipe.isPending ? (
                                    <>
                                        <span className="spinner" />
                                        importing…
                                    </>
                                ) : (
                                    'import recipe'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
