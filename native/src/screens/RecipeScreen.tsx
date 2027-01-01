import { router, useLocalSearchParams } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import {
    INGREDIENT_STATUS_LABEL,
    ingredientStatus,
    matchNote,
    shopChange,
    type IngredientStatus,
} from '@shared/cooking'
import { mentionsOptional, type PantryMatchedIngredient } from '@shared/recipeHelper'
import { madeAgo } from '@shared/recipeSort'
import { sourceLink } from '@shared/recipeSource'
import { DEFAULT_STEP, SCALE_STEPS, scaleServings, type ScaledLine } from '@shared/scale'
import { Button } from '../components/Buttons'
import { Segmented } from '../components/Form'
import { Icon } from '../components/Icon'
import { Badge, CardRow } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { useRecipe } from '../lib/recipes'
import { pressedStyle, radius, size, space, type, useTheme } from '../theme'

const SCALES = SCALE_STEPS.map((s) => s.label)

/** A recipe against what's in the kitchen. */
export function RecipeScreen() {
    const theme = useTheme()
    const id = Number(useLocalSearchParams<{ id: string }>().id)
    // Every visit opens at the recipe's own amounts.
    const [scale, setScale] = useState(DEFAULT_STEP)
    const { query, recipe, ingredients, pantry } = useRecipe(id, scale)

    if (!recipe) {
        return (
            <TabScreen pushed title="recipe" summary=" ">
                <EmptyNote query={query}>this recipe isn’t here any more</EmptyNote>
            </TabScreen>
        )
    }

    const steps = recipe.instructions ?? []
    const source = sourceLink(recipe.source)
    const params = { id: recipe.id, scale }
    const cook = (step = 0) =>
        router.push({ pathname: '/cook/[id]', params: { ...params, step: step } })
    const match = (m: PantryMatchedIngredient) =>
        router.push({ pathname: '/match', params: { ...params, ingredient: m.ingredient.id } })
    /** Puts an ingredient on the list, or takes it off. */
    const shop = (m: PantryMatchedIngredient) => {
        if (ingredientStatus(m) === 'unparsed') return match(m)
        const change = shopChange(m)
        if (!change) return
        if (change.item) pantry.update(change.item, change.patch)
        else pantry.add(change.patch.name, change.patch)
    }

    const history = recipe.timesMade
        ? `${madeAgo(recipe.lastMade)} · ${recipe.timesMade} time${recipe.timesMade === 1 ? '' : 's'} so far`
        : 'never made'

    return (
        <TabScreen pushed title={recipe.name} summary={history}>
            <View style={styles.buttons}>
                {steps.length > 0 && (
                    <Button label="cook" icon="cook" onPress={() => cook()} style={styles.button} />
                )}
                <Button
                    label="I made this"
                    icon="check"
                    look="soft"
                    onPress={() => router.push({ pathname: '/made', params })}
                    style={styles.button}
                />
            </View>

            <View style={styles.facts}>
                <Fact label="prep time" value={recipe.prepTime} />
                <Fact label="cook time" value={recipe.cookTime} />
                <Fact
                    label="servings"
                    value={recipe.servings && scaleServings(recipe.servings, SCALE_STEPS[scale])}
                    changed={scale !== DEFAULT_STEP}
                />
            </View>

            <Heading hint="tap + to shop">ingredients</Heading>
            <Segmented
                fill
                options={SCALES}
                value={SCALES[scale]}
                onChange={(label) => setScale(SCALES.indexOf(label))}
            />
            <View style={{ height: space.md }} />
            {ingredients.map((m, index) => (
                <CardRow
                    key={m.ingredient.id}
                    first={index === 0}
                    last={index === ingredients.length - 1}
                >
                    <IngredientRow match={m} onMatch={() => match(m)} onShop={() => shop(m)} />
                </CardRow>
            ))}

            {recipe.notes ? (
                <>
                    <Heading>notes</Heading>
                    <CardRow first last>
                        <Text selectable style={[styles.paragraph, { color: theme.ink }]}>
                            {recipe.notes}
                        </Text>
                    </CardRow>
                </>
            ) : null}

            {steps.length > 0 && <Heading hint="tap one to cook from there">steps</Heading>}
            {steps.map((text, index) => (
                <CardRow key={index} first={index === 0} last={index === steps.length - 1}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`step ${index + 1}: ${text}`}
                        onPress={() => cook(index)}
                        style={({ pressed }) => [styles.step, pressed && pressedStyle]}
                    >
                        <Text style={[styles.number, { color: theme.accent }]}>{index + 1}</Text>
                        <Text style={[styles.paragraph, { color: theme.ink }]}>{text}</Text>
                    </Pressable>
                </CardRow>
            ))}

            {source && (
                <Button
                    label={`from ${source.site}`}
                    look="plain"
                    shape="inline"
                    icon="link"
                    onPress={() => void Linking.openURL(source.href)}
                    style={{ marginTop: space.lg }}
                />
            )}
        </TabScreen>
    )
}

function Heading({ children, hint }: { children: string; hint?: string }) {
    const theme = useTheme()
    return (
        <View style={styles.heading}>
            <Text accessibilityRole="header" style={[styles.headingText, { color: theme.ink }]}>
                {children}
            </Text>
            {hint && <Text style={[type('small'), { color: theme.ink60 }]}>{hint}</Text>}
        </View>
    )
}

function Fact(props: { label: string; value: ReactNode; changed?: boolean }) {
    const theme = useTheme()
    if (!props.value) return null
    return (
        <View accessible style={styles.fact}>
            <Text style={[type('small'), { color: theme.ink60 }]}>{props.label}</Text>
            <Text
                style={[
                    type('body', 'semibold'),
                    { color: props.changed ? theme.accent : theme.ink },
                ]}
            >
                {props.value}
            </Text>
        </View>
    )
}

interface IngredientRowProps {
    match: PantryMatchedIngredient & { line: ScaledLine }
    onMatch: () => void
    onShop: () => void
}

function IngredientRow({ match, onMatch, onShop }: IngredientRowProps) {
    const theme = useTheme()
    const { ingredient, line } = match
    const notes = [
        !line.scaled && 'not scaled',
        ingredient.optional && !mentionsOptional(ingredient.sentence) && 'optional',
        matchNote(match),
    ].filter(Boolean)
    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityHint="changes what it matches in your pantry"
                onPress={onMatch}
                style={({ pressed }) => [styles.ingredient, pressed && pressedStyle]}
            >
                <Text style={[type('body'), { color: theme.ink }]}>{line.text}</Text>
                {notes.length > 0 && (
                    <Text style={[type('small'), { color: theme.ink60 }]}>{notes.join(' · ')}</Text>
                )}
            </Pressable>
            <ShopButton status={ingredientStatus(match)} name={line.text} onPress={onShop} />
        </>
    )
}

/** Whether there's some in the kitchen; tap to put it on the list or take it off. */
function ShopButton(props: { status: IngredientStatus; name: string; onPress: () => void }) {
    const theme = useTheme()
    const { status } = props
    const settled = status === 'stock' || status === 'untracked'
    const look = {
        stock: { icon: 'check', color: theme.stocked, fill: theme.chip },
        untracked: { icon: 'check', color: theme.ink40, fill: theme.chip },
        list: { icon: 'cart', color: theme.accent, fill: theme.accentSoft },
        add: { icon: 'add', color: theme.ink60, fill: theme.chip },
        unparsed: { icon: 'unmatched', color: theme.ink40, fill: theme.chip },
    } as const
    return (
        <Pressable
            accessibilityRole={settled ? 'image' : 'button'}
            accessibilityLabel={`${props.name}: ${INGREDIENT_STATUS_LABEL[status]}`}
            disabled={settled}
            onPress={props.onPress}
            style={({ pressed }) => [styles.shop, pressed && pressedStyle]}
        >
            {status === 'low' ? (
                <Badge tone="low">low</Badge>
            ) : (
                <View style={[styles.status, { backgroundColor: look[status].fill }]}>
                    <Icon name={look[status].icon} size={15} color={look[status].color} />
                </View>
            )}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    buttons: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
    button: { flex: 1, paddingHorizontal: space.md },
    facts: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: space.section,
        rowGap: space.md,
        marginTop: space.xl,
        paddingHorizontal: space.xs,
    },
    fact: { flexShrink: 1 },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: space.xs,
        marginTop: space.section,
        marginBottom: space.md,
    },
    headingText: type('title', 'semibold'),
    ingredient: {
        flex: 1,
        justifyContent: 'center',
        minHeight: size.row,
        paddingVertical: space.md,
    },
    shop: {
        width: size.tap + space.md,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
    },
    status: {
        width: size.tile,
        height: size.tile,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
    },
    step: { flex: 1, flexDirection: 'row', gap: space.lg },
    number: { ...type('title', 'bold'), minWidth: space.xl, marginTop: space.md },
    paragraph: { ...type('body'), flex: 1, marginRight: space.md, paddingVertical: space.lg },
})
