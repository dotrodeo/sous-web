import { useKeepAwake } from 'expo-keep-awake'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import {
    FlatList,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
    highlight,
    mergeIngredientMentions,
    splitTimeMentions,
    type HighlightIngredient,
} from '@shared/instructionHighlighter'
import { DEFAULT_STEP, SCALE_STEPS } from '@shared/scale'
import { formatDuration } from '@shared/timers'
import { Icon, type IconName } from '../components/Icon'
import { EmptyNote } from '../components/Screen'
import { cookTimers } from '../lib/cookTimers'
import { useRecipe } from '../lib/recipes'
import { pressedStyle, radius, shadow, size, space, type, useTheme } from '../theme'

/** One step at a time, in large type, with the screen kept on. */
export function CookScreen() {
    useKeepAwake()
    const theme = useTheme()
    const insets = useSafeAreaInsets()
    const { width } = useWindowDimensions()
    const params = useLocalSearchParams<{ id: string; step?: string; scale?: string }>()
    const scale = Number(params.scale ?? DEFAULT_STEP)
    const { query, recipe, ingredients } = useRecipe(Number(params.id), scale)
    const steps = recipe?.instructions ?? []

    const pages = useRef<FlatList<string>>(null)
    const [current, setStep] = useState(Number(params.step ?? 0))
    const step = Math.min(current, steps.length - 1)
    /** The full line of the ingredient that was tapped. */
    const [shown, setShown] = useState<string | null>(null)
    const [notesOpen, setNotesOpen] = useState(false)

    const highlighted = useMemo<HighlightIngredient[]>(
        () => ingredients.map((m) => ({ line: m.line.text, name: m.ingredient.item })),
        [ingredients],
    )
    const goTo = (index: number) => {
        pages.current?.scrollToOffset({ offset: index * width })
        setStep(index)
        setShown(null)
    }
    const last = step >= steps.length - 1
    const screen = [
        styles.screen,
        {
            backgroundColor: theme.accentFill,
            paddingTop: insets.top + space.sm,
            paddingBottom: insets.bottom + space.md,
        },
    ]
    const close = <GlassButton icon="close" label="close" onPress={() => router.back()} />

    if (!recipe || !steps.length) {
        return (
            <View style={screen}>
                <View style={[styles.bar, styles.closeOnly]}>{close}</View>
                <View style={{ paddingHorizontal: space.xl }}>
                    <EmptyNote query={query}>
                        {recipe
                            ? 'this recipe has no steps yet'
                            : 'this recipe isn’t here any more'}
                    </EmptyNote>
                </View>
            </View>
        )
    }

    return (
        <View style={screen}>
            <View style={styles.bar}>
                {recipe.notes ? (
                    <GlassButton
                        icon="note"
                        label={notesOpen ? 'hide notes' : 'show notes'}
                        on={notesOpen}
                        onPress={() => setNotesOpen(!notesOpen)}
                    />
                ) : (
                    <View />
                )}
                {close}
            </View>

            <FlatList
                ref={pages}
                data={steps}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                initialScrollIndex={step}
                getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
                keyExtractor={(_, index) => String(index)}
                onMomentumScrollEnd={({ nativeEvent: { contentOffset } }) => {
                    const index = Math.round(contentOffset.x / width)
                    if (index === step) return
                    setStep(index)
                    setShown(null)
                }}
                extraData={highlighted}
                renderItem={({ item, index }) => (
                    <ScrollView style={{ width }} contentContainerStyle={styles.page}>
                        <Text style={[styles.number, { color: theme.onAccent }]}>{index + 1}</Text>
                        <Step
                            text={item}
                            ingredients={highlighted}
                            onIngredient={(line) => setShown(line === shown ? null : line)}
                            onTime={(text, seconds) =>
                                cookTimers.start({
                                    key: `${recipe.id}:${index}:${text}`,
                                    label: `step ${index + 1} · ${formatDuration(seconds)}`,
                                    detail: recipe.name,
                                    recipeId: recipe.id,
                                    seconds,
                                })
                            }
                        />
                    </ScrollView>
                )}
            />

            {shown && (
                <Pressable
                    accessibilityLiveRegion="polite"
                    accessibilityHint="hides it"
                    onPress={() => setShown(null)}
                    style={[styles.card, { backgroundColor: theme.surface }]}
                >
                    <Text style={[type('body', 'medium'), { color: theme.ink }]}>{shown}</Text>
                </Pressable>
            )}

            <View style={styles.bar}>
                <GlassButton
                    icon="back"
                    label="previous step"
                    enabled={step > 0}
                    onPress={() => goTo(step - 1)}
                />
                <Text style={[styles.count, { color: theme.onAccent }]}>
                    {step + 1} / {steps.length}
                    {scale !== DEFAULT_STEP && ` · ${SCALE_STEPS[scale].label} recipe`}
                </Text>
                {last ? (
                    <GlassButton
                        icon="check"
                        label="I made this"
                        showLabel
                        on
                        onPress={() =>
                            router.replace({ pathname: '/made', params: { id: params.id, scale } })
                        }
                    />
                ) : (
                    <GlassButton icon="next" label="next step" onPress={() => goTo(step + 1)} />
                )}
            </View>

            {notesOpen && (
                <ScrollView
                    style={[
                        styles.notes,
                        { top: insets.top + size.tap + space.xxl, backgroundColor: theme.surface },
                    ]}
                    contentContainerStyle={{ padding: space.xl }}
                >
                    <Text style={[type('body'), { color: theme.ink }]}>{recipe.notes}</Text>
                </ScrollView>
            )}
        </View>
    )
}

interface StepProps {
    text: string
    ingredients: HighlightIngredient[]
    onIngredient: (line: string) => void
    onTime: (text: string, seconds: number) => void
}

/** A step's words. Ingredients show their amount when tapped, and times start a timer. */
function Step({ text, ingredients, onIngredient, onTime }: StepProps) {
    const theme = useTheme()
    const segments = useMemo(
        () => splitTimeMentions(mergeIngredientMentions(highlight(ingredients, text))),
        [ingredients, text],
    )
    const underline = (style: 'solid' | 'dotted') => ({
        textDecorationLine: 'underline' as const,
        textDecorationStyle: style,
        textDecorationColor: theme.onAccentDim,
        textTransform: 'lowercase' as const,
    })
    return (
        <Text style={[styles.text, { color: theme.onAccent }]}>
            {segments.map(({ id, text: words, time, isHighlighted, match }) => {
                if (time) {
                    return (
                        <Text
                            key={id}
                            accessibilityRole="button"
                            accessibilityLabel={`start a ${words} timer`}
                            onPress={() => onTime(words, time.seconds)}
                            style={[styles.time, underline('dotted')]}
                        >
                            {words}
                        </Text>
                    )
                }
                if (!isHighlighted || !match) return words
                return (
                    <Text
                        key={id}
                        accessibilityRole="button"
                        onPress={() => onIngredient(match.item.fullIngredient)}
                        style={underline('solid')}
                    >
                        {words}
                    </Text>
                )
            })}
        </Text>
    )
}

interface GlassButtonProps {
    icon: IconName
    label: string
    onPress: () => void
    showLabel?: boolean
    on?: boolean
    enabled?: boolean
}

/** A round button on the blue, or a pill when it shows its label. */
function GlassButton({ enabled = true, ...props }: GlassButtonProps) {
    const { icon, label, showLabel, on, onPress } = props
    const theme = useTheme()
    const color = on ? theme.accentFill : theme.onAccent
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: !enabled }}
            disabled={!enabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.button,
                showLabel && styles.labelled,
                { backgroundColor: on ? theme.onAccent : theme.glass },
                !enabled ? { opacity: 0.4 } : pressed && pressedStyle,
            ]}
        >
            <Icon name={icon} color={color} />
            {showLabel && <Text style={[type('body', 'semibold'), { color }]}>{label}</Text>}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: space.xl,
    },
    closeOnly: { justifyContent: 'flex-end' },
    page: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: space.xxl,
        paddingVertical: space.xxl,
    },
    number: type('jumbo', 'bold'),
    text: type('heading'),
    time: type('heading', 'medium'),
    card: {
        marginHorizontal: space.xl,
        marginBottom: space.lg,
        paddingHorizontal: space.xl,
        paddingVertical: space.lg,
        borderRadius: radius.control,
        boxShadow: shadow.floating,
    },
    count: type('body', 'semibold'),
    button: {
        width: size.round,
        height: size.round,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
    },
    labelled: {
        flexDirection: 'row',
        gap: space.sm,
        width: undefined,
        paddingHorizontal: space.lg,
    },
    notes: {
        position: 'absolute',
        left: space.xl,
        right: space.xl,
        maxHeight: '60%',
        borderRadius: radius.card,
        boxShadow: shadow.floating,
    },
})
