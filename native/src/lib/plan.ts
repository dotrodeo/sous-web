import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { ideaMeal } from '@shared/mealIdeas'
import {
    dayKey,
    isoFromKey,
    plannedDays,
    todayKey,
    upcomingDays,
    type DayKey,
    type PlanEntry,
} from '@shared/plan'
import { buildPlanShopping } from '@shared/planShopping'
import { mealService, pantryService, planService } from '@shared/services'
import type { Meal, MealCompletion, MealIdea, MealPatch, PlanDay } from '@shared/types'
import { api } from './client'
import { useHousehold, usePantry, useReload } from './household'
import { useRecipes } from './recipes'

const NO_DAYS: PlanDay[] = []
const NO_MEALS: Meal[] = []
/** How far ahead there's a day to pick, today included. */
const DAYS_AHEAD = 14

/** A day in a route's parameters. */
export const dayParam = (key: DayKey) => key ?? 'any'
export const dayFromParam = (param: string): DayKey => (param === 'any' ? null : param)

/** The plan from today on, and the meals on it that aren't recipes. */
export function usePlan() {
    const { household } = useHousehold()
    const householdId = household?.id
    const enabled = householdId != null
    const query = useQuery({
        queryKey: ['plan', householdId],
        enabled,
        queryFn: () => planService.get(api, householdId!),
    })
    const mealQuery = useQuery({
        queryKey: ['meals', householdId],
        enabled,
        queryFn: () => mealService.list(api, householdId!),
    })
    const { recipes, links, swapGroups } = useRecipes()
    const { items: pantryItems } = usePantry()

    const planDays = query.data?.planDays ?? NO_DAYS
    const meals = mealQuery.data ?? NO_MEALS
    const upcoming = useMemo(() => upcomingDays(planDays), [planDays])
    const days = useMemo(
        () => plannedDays(upcoming, { recipes, pantryItems, links, swapGroups }),
        [upcoming, recipes, pantryItems, links, swapGroups],
    )
    const shopping = useMemo(() => {
        const recipeById = new Map(recipes.map((r) => [r.id, r]))
        return buildPlanShopping(upcoming, recipeById, pantryItems, links, swapGroups)
    }, [upcoming, recipes, pantryItems, links, swapGroups])

    return { query, planDays, days, meals, shopping }
}

/** The days to pick from: "any time", the next two weeks, and any later ones in use. */
export function dayChoices(planDays: PlanDay[]): DayKey[] {
    const planned = upcomingDays(planDays).map((d) => dayKey(d.date))
    const soon = Array.from({ length: DAYS_AHEAD }, (_, n) => todayKey(n))
    const keys = new Set<DayKey>([...planned, ...soon])
    return [...keys].sort((a, b) => ((a ?? '') < (b ?? '') ? -1 : 1))
}

export function useMeal(id: number): Meal | undefined {
    const { planDays, meals } = usePlan()
    return [...planDays.flatMap((d) => d.meals ?? []), ...meals].find((m) => m.id === id)
}

/** Looks at the plan again each time the screen is opened: live updates don't cover it. */
export function useFreshPlan() {
    const queryClient = useQueryClient()
    const householdId = useHousehold().household?.id
    useFocusEffect(
        useCallback(() => {
            for (const resource of ['plan', 'meals']) {
                void queryClient.invalidateQueries({ queryKey: [resource, householdId] })
            }
        }, [queryClient, householdId]),
    )
}

type Planned = Pick<PlanEntry, 'kind' | 'id'>

/** Changes to the plan and its meals. They need a connection. */
export function usePlanChanges() {
    const reload = useReload()
    const householdId = useHousehold().household?.id
    const pantryId = usePantry().query.data?.id

    /** The id of a day, which is added to the plan if it isn't there yet. It asks for the
     *  plan as it is now: soupi would add a second day for the same date. */
    const findDay = async (key: DayKey) => {
        let plan = await planService.get(api, householdId!)
        const find = () => plan.planDays.find((d) => dayKey(d.date) === key)?.id
        if (find() == null && key != null) {
            plan = await planService.addDay(api, householdId!, plan.id, isoFromKey(key))
        }
        const dayId = find()
        if (dayId == null) throw new Error('no such day')
        return dayId
    }
    const addTo = (dayId: number, { kind, id }: Planned) =>
        kind === 'recipe'
            ? planService.addRecipes(api, householdId!, dayId, [id])
            : planService.addMeals(api, householdId!, dayId, [id])
    const takeOff = ({ dayId, kind, id }: Planned & { dayId: number }) =>
        kind === 'recipe'
            ? planService.removeRecipe(api, householdId!, dayId, id)
            : planService.removeMeal(api, householdId!, dayId, id)

    return {
        async add(planned: Planned, key: DayKey) {
            await addTo(await findDay(key), planned)
            await reload('plan')
        },
        async move(entry: Planned & { dayId: number }, key: DayKey) {
            const dayId = await findDay(key)
            if (dayId === entry.dayId) return
            await addTo(dayId, entry)
            await takeOff(entry)
            await reload('plan')
        },
        async remove(entry: Planned & { dayId: number }) {
            await takeOff(entry)
            await reload('plan')
        },
        async saveMeal(patch: MealPatch) {
            const meal = await mealService.upsert(api, householdId!, patch)
            await reload('meals', 'plan')
            return meal
        },
        /** Makes meals of ideas and plans them. What's in `saved`, by name, is made already:
         *  trying again after an error doesn't make a second one. */
        async addIdeas(ideas: MealIdea[], key: DayKey, saved: Map<string, number>) {
            const dayId = await findDay(key)
            for (const idea of ideas) {
                if (saved.has(idea.name)) continue
                const meal = await mealService.upsert(api, householdId!, ideaMeal(idea))
                saved.set(idea.name, meal.id)
            }
            const ids = ideas.map((idea) => saved.get(idea.name)!)
            await planService.addMeals(api, householdId!, dayId, ids)
            await reload('meals', 'plan')
        },
        /** Forgets a meal, so that it isn't suggested any more. */
        async forgetMeal(id: number) {
            await mealService.remove(api, householdId!, id)
            await reload('meals', 'plan')
        },
        async madeMeal(id: number, completion: MealCompletion) {
            await mealService.complete(api, householdId!, id, completion)
            await reload('meals', 'plan', 'pantry')
        },
        /** Adds something to the pantry for a meal to need. It isn't in stock. */
        async addItem(name: string) {
            const patch = { name, isInStock: false }
            const item = await pantryService.upsertItem(api, householdId!, pantryId!, patch)
            await reload('pantry')
            return item.id
        },
    }
}
