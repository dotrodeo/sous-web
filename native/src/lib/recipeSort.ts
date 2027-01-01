import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { ActionSheetIOS, Platform } from 'react-native'
import {
    DEFAULT_RECIPE_SORT,
    RECIPE_SORTS,
    isRecipeSort,
    type RecipeSort,
} from '@shared/recipeSort'

const SORT_KEY = 'soupson-recipe-sort'

/** How the recipes are sorted, remembered on this phone. */
export function useRecipeSort() {
    const [sort, setSort] = useState<RecipeSort>(DEFAULT_RECIPE_SORT)
    useEffect(() => {
        AsyncStorage.getItem(SORT_KEY).then(
            (saved) => isRecipeSort(saved) && setSort(saved),
            () => {},
        )
    }, [])

    const choose = (value: RecipeSort) => {
        setSort(value)
        AsyncStorage.setItem(SORT_KEY, value).catch(() => {})
    }
    /** Offers the other orders. Android has no such menu built in, so there it takes turns. */
    const change = () => {
        const current = RECIPE_SORTS.findIndex((s) => s.value === sort)
        if (Platform.OS !== 'ios') {
            choose(RECIPE_SORTS[(current + 1) % RECIPE_SORTS.length].value)
            return
        }
        ActionSheetIOS.showActionSheetWithOptions(
            {
                title: 'sort recipes by',
                options: [...RECIPE_SORTS.map((s) => s.label), 'cancel'],
                cancelButtonIndex: RECIPE_SORTS.length,
                disabledButtonIndices: [current],
            },
            (index) => {
                if (index < RECIPE_SORTS.length) choose(RECIPE_SORTS[index].value)
            },
        )
    }
    return { sort, label: RECIPE_SORTS.find((s) => s.value === sort)!.label, change }
}
