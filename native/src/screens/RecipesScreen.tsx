import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { findRecipes, recipeRows, tagsInUse, type RecipeRow } from '@shared/recipeList'
import { madeAgo, readiness, type RecipeSort } from '@shared/recipeSort'
import { Button } from '../components/Buttons'
import { Chip } from '../components/Form'
import { Badge, CardRow } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { SearchField } from '../components/SearchField'
import { usePantry } from '../lib/household'
import { useRecipes } from '../lib/recipes'
import { useRecipeSort } from '../lib/recipeSort'
import { pressedStyle, radius, size, space, type, useTheme } from '../theme'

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
                        : 'no recipes yet. add one in sous on the web.'}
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
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    style={styles.rail}
                    contentContainerStyle={styles.tags}
                >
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
                </ScrollView>
            )}
            <View style={{ height: space.lg }} />
        </TabScreen>
    )
}

function Row({ row, sort }: { row: FoundRecipe; sort: RecipeSort }) {
    const theme = useTheme()
    const { recipe, have, need, via } = row
    const color = [theme.stocked, theme.partial, theme.out][readiness(row)]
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
            <View style={[styles.dot, { backgroundColor: color }]} />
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
    // Runs to the edges of the screen, past the page's padding.
    rail: { marginHorizontal: -space.lg, marginTop: space.md },
    tags: { gap: space.sm, paddingHorizontal: space.lg },
    row: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: size.row,
        paddingVertical: space.md,
        paddingRight: space.md,
    },
    dot: { width: 18, height: 18, borderRadius: radius.pill },
    name: type('body', 'medium'),
    detail: type('small'),
})
