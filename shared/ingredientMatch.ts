// Word-aware matching of a recipe ingredient to a pantry item by name.
//
// The old matcher compared whole strings by edit distance, so "tomato sauce"
// matched "tomato paste" (3 letters apart), and so did soy/hot sauce, green/red
// onion, white rice/wine and lime/lemon juice. This compares words instead:
//
//  - The last word (the head noun: "sauce", "onion", "juice") must be the same.
//  - Every other word of the pantry item's name must appear in the ingredient,
//    so "red onion" doesn't match "green onion" but "chicken thighs" matches
//    "boneless skinless chicken thighs".
//  - Words compare without plurals ("tomatoes" = "tomato") and accents, and
//    allow one typo in words of 5+ letters ("worchestershire").
//  - Spacing is ignored when the words run together ("corn starch" = "cornstarch").
//
// It can't know that "sour cream" isn't "cream" or "peanut butter" isn't
// "butter"; the match sheet's choices cover those.

/** A name's comparable form: lowercase, no accents. */
function fold(s: string): string {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** "tomatoes" → "tomato", "berries" → "berry", "eggs" → "egg". The same rule
 *  runs on both sides, so it needn't be right for every word, only consistent. */
function singular(word: string): string {
    if (word.length <= 3) return word
    if (word.endsWith('ies')) return `${word.slice(0, -3)}y`
    if (/(oes|ches|shes|xes|sses)$/.test(word)) return word.slice(0, -2)
    if (word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us')) {
        return word.slice(0, -1)
    }
    return word
}

/** A name's words, minus anything in parentheses or after a comma
 *  ("eggs (large)", "chicken breast, boneless"). */
export function nameWords(name: string): string[] {
    const core = fold(name)
        .replace(/\([^)]*\)/g, ' ')
        .split(',')[0]
    return core
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
        .map(singular)
}

function editDistance(a: string, b: string): number {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
    for (let i = 1; i <= a.length; i++) {
        const cur = [i]
        for (let j = 1; j <= b.length; j++) {
            cur[j] =
                a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j], cur[j - 1], prev[j - 1])
        }
        prev = cur
    }
    return prev[b.length]
}

function sameWord(a: string, b: string): boolean {
    if (a === b) return true
    return Math.min(a.length, b.length) >= 5 && editDistance(a, b) <= 1
}

/** How well a pantry item's name fits an ingredient's name: null for no match,
 *  else a rank where lower is better (exact, then the most specific item). */
export function matchRank(ingredient: string, pantryItem: string): number | null {
    const ing = nameWords(ingredient)
    const item = nameWords(pantryItem)
    if (ing.length === 0 || item.length === 0) return null
    if (ing.join(' ') === item.join(' ')) return 0
    if (ing.join('') === item.join('')) return 0.5
    if (!sameWord(ing[ing.length - 1], item[item.length - 1])) return null
    if (!item.every((w) => ing.some((i) => sameWord(i, w)))) return null
    // Prefer the item that covers more of the ingredient's words
    // ("olive oil" over "oil" for "extra virgin olive oil").
    return 1 + (ing.length - item.length)
}

/** The pantry item that best matches an ingredient's name, if any. */
export function bestPantryMatch<T>(
    ingredient: string,
    items: T[],
    nameOf: (item: T) => string,
): T | null {
    let best: T | null = null
    let bestRank = Infinity
    for (const item of items) {
        const rank = matchRank(ingredient, nameOf(item))
        if (rank != null && rank < bestRank) {
            best = item
            bestRank = rank
        }
    }
    return best
}

/** True when the names are the same once case, spacing, accents and plurals
 *  are set aside: the one auto-match a "not in my pantry" choice still allows. */
export function sameName(a: string, b: string): boolean {
    const rank = matchRank(a, b)
    return rank != null && rank < 1
}
