import { router, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import {
    canSaveRecipe,
    changedPatch,
    recipeDraft,
    recipePatch,
    retyped,
    withImport,
    type EditRow,
    type RecipeDraft,
} from '@shared/recipeEdit'
import { hasTag, resolveTag } from '@shared/tags'
import type { Recipe } from '@shared/types'
import { Button } from '../components/Buttons'
import { Chip, Field, Label } from '../components/Form'
import { RowFields } from '../components/RowFields'
import { EmptyNote } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { useRecipeChanges, useRecipes, useTags } from '../lib/recipes'
import { useSave } from '../lib/useSave'
import { space, type, useTheme } from '../theme'

/** Edits the recipe in the `id` parameter, or adds one, read from the page at `url` if it's
 *  given. */
export function RecipeEditScreen() {
    const params = useLocalSearchParams<{ id?: string; url?: string }>()
    const { query, recipes } = useRecipes()
    const recipe = recipes.find((r) => r.id === Number(params.id))
    // The form keeps what it opened with, so a live update doesn't undo what's typed.
    const [opened, setOpened] = useState(recipe)
    if (recipe && !opened) setOpened(recipe)
    if (params.id === undefined) {
        // Another shared link starts over.
        return <RecipeForm key={params.url} url={params.url} />
    }
    if (!opened) {
        return (
            <Sheet title="edit recipe">
                <EmptyNote query={query}>this recipe isn’t here any more</EmptyNote>
            </Sheet>
        )
    }
    return <RecipeForm recipe={opened} />
}

function RecipeForm({ recipe, url = '' }: { recipe?: Recipe; url?: string }) {
    const theme = useTheme()
    const navigation = useNavigation()
    const changes = useRecipeChanges()
    const tagNames = useTags()
    const { saving, save } = useSave()
    const [opened] = useState(() => recipeDraft(recipe))
    const [draft, setDraft] = useState(opened)
    const [page, setPage] = useState(url)
    const [importing, setImporting] = useState(url !== '')
    const [problem, setProblem] = useState('')
    const [newTag, setNewTag] = useState('')
    /** Where to go now that it's saved or deleted. */
    const [finished, setFinished] = useState<() => void>()

    const patch = changedPatch(recipePatch(draft, recipe?.id), recipePatch(opened))
    const changed = Object.keys(patch).some((key) => key !== 'id')
    usePreventRemove(changed && !finished, ({ data }) =>
        Alert.alert('leave without saving?', 'what you changed will be lost.', [
            { text: 'keep editing', style: 'cancel' },
            {
                text: 'leave',
                style: 'destructive',
                onPress: () => navigation.dispatch(data.action),
            },
        ]),
    )
    useEffect(() => finished?.(), [finished])

    const set = (part: Partial<RecipeDraft>) => setDraft((now) => ({ ...now, ...part }))
    const rows = (key: 'ingredients' | 'instructions') => ({
        rows: draft[key],
        onChange: (change: (rows: EditRow[]) => EditRow[]) =>
            setDraft((now) => ({ ...now, [key]: change(now[key]) })),
    })

    const read = async (address: string) => {
        setImporting(true)
        setProblem('')
        try {
            const found = await changes.read(address)
            if (!found) throw new Error('no recipe there')
            setDraft((now) => withImport(now, found, address))
            setPage('')
        } catch {
            setProblem('couldn’t read a recipe from that page. check the address, or type it in.')
        } finally {
            setImporting(false)
        }
    }
    const readShared = useRef(() => void read(url))
    useEffect(() => {
        if (url) readShared.current()
    }, [url])

    const submit = () => {
        let id = recipe?.id
        void save(
            async () => {
                if (changed) id = (await changes.save(patch)).id
            },
            () =>
                setFinished(() => () => {
                    router.back()
                    if (!recipe) router.push({ pathname: '/recipe/[id]', params: { id: id! } })
                }),
        )
    }
    const remove = (id: number) =>
        Alert.alert(
            `delete ${opened.name.toLowerCase()}?`,
            'it goes from your recipes and your plan, for everyone in the household.',
            [
                { text: 'cancel', style: 'cancel' },
                {
                    text: 'delete',
                    style: 'destructive',
                    onPress: () =>
                        void save(
                            () => changes.remove(id),
                            // Its own page is under this one, so back to the tabs.
                            () => setFinished(() => () => router.dismissAll()),
                        ),
                },
            ],
        )

    const addTag = () => {
        const tag = resolveTag(newTag, tagNames)
        if (tag && !hasTag(draft.tags, tag)) set({ tags: [...draft.tags, tag] })
        setNewTag('')
    }
    const tags = [...tagNames, ...draft.tags.filter((t) => !hasTag(tagNames, t))]

    return (
        <Sheet
            title={recipe ? 'edit recipe' : 'new recipe'}
            saving={saving}
            canSave={canSaveRecipe(draft) && !importing}
            onSave={submit}
        >
            {!recipe && (
                <>
                    <Label>from a web page</Label>
                    <View style={styles.page}>
                        <Field
                            value={page}
                            onChangeText={setPage}
                            accessibilityLabel="web address"
                            placeholder="paste a recipe’s address"
                            autoCorrect={false}
                            keyboardType="url"
                            textContentType="URL"
                            returnKeyType="go"
                            onSubmitEditing={() => page.trim() && void read(page.trim())}
                            style={{ flex: 1 }}
                        />
                        <Button
                            label="fill in"
                            look="soft"
                            busy={importing}
                            enabled={page.trim() !== ''}
                            onPress={() => void read(page.trim())}
                        />
                    </View>
                    {importing && (
                        <Text style={[styles.hint, { color: theme.ink60 }]}>
                            reading the recipe…
                        </Text>
                    )}
                    {problem !== '' && (
                        <Text
                            accessibilityLiveRegion="polite"
                            style={[styles.hint, { color: theme.alert }]}
                        >
                            {problem}
                        </Text>
                    )}
                </>
            )}

            <Label>name</Label>
            <Field
                value={draft.name}
                onChangeText={(name) => set({ name })}
                accessibilityLabel="name"
                placeholder="hot tamales"
            />

            <Label>ingredients</Label>
            <RowFields
                {...rows('ingredients')}
                retype={retyped}
                name="ingredient"
                placeholder="1 cup flour"
            />
            <Text style={[styles.hint, { color: theme.ink60 }]}>
                add “optional” to one you can do without, and it won’t count as missing.
            </Text>

            <Label>steps</Label>
            <RowFields
                {...rows('instructions')}
                numbered
                name="step"
                placeholder="preheat the oven…"
            />

            <View style={styles.facts}>
                {(
                    [
                        ['prep', 'prep time', '15 min'],
                        ['cook', 'cook time', '30 min'],
                        ['servings', 'servings', '4'],
                    ] as const
                ).map(([key, label, placeholder]) => (
                    <View key={key} style={{ flex: 1 }}>
                        <Label>{label}</Label>
                        <Field
                            value={draft[key]}
                            onChangeText={(text) => set({ [key]: text })}
                            accessibilityLabel={label}
                            placeholder={placeholder}
                        />
                    </View>
                ))}
            </View>

            <Label>notes</Label>
            <Field
                value={draft.notes}
                onChangeText={(notes) => set({ notes })}
                accessibilityLabel="notes"
                placeholder="half the chili, double the garlic…"
                multiline
                scrollEnabled={false}
                style={styles.notes}
            />

            <Label>tags</Label>
            {tags.length > 0 && (
                <View style={styles.tags}>
                    {tags.map((tag) => {
                        const on = hasTag(draft.tags, tag)
                        return (
                            <Chip
                                key={tag}
                                multiple
                                label={tag}
                                selected={on}
                                onPress={() =>
                                    set({
                                        tags: on
                                            ? draft.tags.filter((t) => !hasTag([tag], t))
                                            : [...draft.tags, tag],
                                    })
                                }
                            />
                        )
                    })}
                </View>
            )}
            <Field
                value={newTag}
                onChangeText={setNewTag}
                accessibilityLabel="new tag"
                placeholder="new tag"
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={addTag}
                onBlur={addTag}
            />

            {recipe && (
                <Button
                    label="delete recipe"
                    look="danger"
                    icon="trash"
                    enabled={!saving}
                    onPress={() => remove(recipe.id)}
                    style={{ marginTop: space.section }}
                />
            )}
        </Sheet>
    )
}

const styles = StyleSheet.create({
    page: { flexDirection: 'row', gap: space.sm },
    hint: { ...type('small'), marginTop: space.sm },
    facts: { flexDirection: 'row', gap: space.sm },
    notes: {
        height: undefined,
        minHeight: 84,
        paddingTop: space.md,
        paddingBottom: space.md,
        textAlignVertical: 'top',
    },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.md },
})
