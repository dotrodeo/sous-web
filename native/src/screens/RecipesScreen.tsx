import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { findRecipes, recipeRows, tagsInUse, type RecipeRow } from '@shared/recipeList'
import { madeAgo, readiness, type RecipeSort } from '@shared/recipeSort'
import { Button, RoundButton } from '../components/Buttons'
import { Chip, Rail } from '../components/Form'
import { Badge, CardRow, Dot } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { usePantry } from '../lib/household'
import { useRecipes } from '../lib/recipes'
import { useRecipeSort } from '../lib/recipeSort'
import { pressedStyle, size, space, type, useTheme } from '../theme'

type FoundRecipe = RecipeRow & { via: string }

/** Everything the household knows how to cook, closest to ready first. */
export function RecipesScreen() {
    const { query, recipes, links, swapGroups } = useRecipes()
    const { items } = usePantry()
    const { sort, label: sortLabel, change: changeSort } = useRecipeSort()
    const [search, setSearch] = useState('')
    const [tags, setTags] = useState<string[]>([])

    const rows = useMemo(
        () => recipeRows(recipes, items, links, swapGroups),
        [recipes, items, links, swapGroups],
    )
    const allTags = useMemo(() => tagsInUse(rows), [rows])
    const found = useMemo(
        () => findRecipes(rows, { query: search, tags, sort, links }),
        [rows, search, tags, sort, links],
    )
    const ready = found.filter((r) => readiness(r) === 0).length
    const summary = query.data
        ? `${found.length} recipe${found.length === 1 ? '' : 's'}${ready ? ` · ${ready} ready to cook` : ''}`
        : ' '

    return (
        <TabScreen<FoundRecipe, { data: FoundRecipe[] }>
            title="recipes"
            summary={summary}
            actions={
                query.data && (
                    <RoundButton
                        icon="add"
                        label="add a recipe"
                        onPress={() => router.push('/recipe-edit')}
                    />
                )
            }
            aside={
                recipes.length > 1 && (
                    <Button
                        label={sortLabel}
                        look="plain"
                        shape="inline"
                        icon="sort"
                        onPress={changeSort}
                    />
                )
            }
            sections={found.length ? [{ data: found }] : []}
            keyExtractor={(row) => String(row.recipe.id)}
            renderItem={({ item, index }) => (
                <CardRow first={index === 0} last={index === found.length - 1}>
                    <Row row={item} sort={sort} />
                </CardRow>
            )}
            ListEmptyComponent={
                <EmptyNote query={query}>
                    {recipes.length
                        ? 'no recipes match. try another word, or fewer tags.'
                        : 'no recipes yet. tap + to add one.'}
                </EmptyNote>
            }
        >
            <SearchField
                icon="search"
                placeholder="search recipes or ingredients"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                returnKeyType="search"
            />
            {allTags.length > 0 && (
                <View style={{ marginTop: space.md }}>
                    <Rail>
                        {allTags.map((tag) => (
                            <Chip
                                key={tag}
                                multiple
                                label={tag}
                                selected={tags.includes(tag)}
                                onPress={() =>
                                    setTags((now) =>
                                        now.includes(tag)
                                            ? now.filter((t) => t !== tag)
                                            : [...now, tag],
                                    )
                                }
                            />
                        ))}
                    </Rail>
                </View>
            )}
            <View style={{ height: space.lg }} />
        </TabScreen>
    )
}

function Row({ row, sort }: { row: FoundRecipe; sort: RecipeSort }) {
    const theme = useTheme()
    const { recipe, have, need, via } = row
    const history =
        sort === 'popular'
            ? row.timesMade
                ? `made ${row.timesMade}×`
                : 'never made'
            : sort === 'recent'
              ? madeAgo(row.lastMade)
              : ''
    const detail = [via, history].filter(Boolean).join(' · ')
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${recipe.name}, ${have} of ${need} ingredients`}
            onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
            style={({ pressed }) => [styles.row, pressed && pressedStyle]}
        >
            <Dot readiness={readiness(row)} />
            <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: theme.ink }]}>{recipe.name}</Text>
                {detail !== '' && (
                    <Text style={[styles.detail, { color: theme.ink60 }]}>{detail}</Text>
                )}
            </View>
            <Badge>{`${have} / ${need}`}</Badge>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    row: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingVertical: space.md,
        paddingRight: space.md,
    },
    name: type('body', 'medium'),
    detail: type('small'),
})
