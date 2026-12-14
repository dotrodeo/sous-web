// Port of InstructionHighlighter.swift — highlights ingredient mentions inside
// an instruction string using multi-word fuzzy phrase matching.

import { FuzzySearch, type FuzzyMatchResult } from './fuzzySearch'

export interface IngredientKeyword {
    keyword: string
    fullIngredient: string
    /** The words of the ingredient's name (parsed item, else the line). */
    nameWords: string[]
    /** Where the ingredient sits in the recipe's list; the last tie-breaker. */
    order: number
}

/** An ingredient line, with its parsed item name when the parser found one. */
export interface HighlightIngredient {
    line: string
    name?: string | null
}

export interface HighlightedSegment {
    id: string
    text: string
    isHighlighted: boolean
    match?: FuzzyMatchResult<IngredientKeyword>
    /** Set on a time mention ("10 minutes"), which can start a timer. */
    time?: { seconds: number }
}

const STOPWORDS = new Set<string>([
    'a',
    'an',
    'and',
    'or',
    'but',
    'the',
    'in',
    'on',
    'at',
    'to',
    'for',
    'with',
    'from',
    'of',
    'by',
    'as',
    'is',
    'was',
    'are',
    'be',
    'been',
    'into',
    'over',
    'until',
    'add',
    'heat',
    'cook',
    'stir',
    'mix',
    'chop',
    'dice',
    'slice',
    'pour',
    'place',
    'put',
    'set',
    'let',
    'low',
    'medium',
    'high',
    'large',
    'small',
    'more',
    'less',
    'cup',
    'cups',
    'tablespoon',
    'tablespoons',
    'teaspoon',
    'teaspoons',
    'tsp',
    'tbsp',
    'oz',
    'ounce',
    'ounces',
    'pound',
    'pounds',
    'gram',
    'grams',
    'liter',
    'liters',
    'ml',
    'lb',
    'lbs',
    'pinches',
    'pinch',
    'dash',
    'finish',
    'serve',
    'proof',
    'melt',
    'divide',
    'season',
    'needed',
    'spoon',
])

const MAX_PHRASE_LEN = 4
const WORD_RE = /^[\w'-]+$/
const PUNCT_RE = /^[^\w'-]+$/

function escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function keywordTokens(text: string): string[] {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 2 && !STOPWORDS.has(t))
}

function extractIngredientKeywords(ingredients: HighlightIngredient[]): IngredientKeyword[] {
    const seen = new Set<string>()
    const list: IngredientKeyword[] = []
    ingredients.forEach(({ line, name }, order) => {
        // Keywords come from the parsed name when there is one, so the packaging
        // and prep words of a line ("package", "instant", "chopped") don't link.
        const fromName = name ? keywordTokens(name) : []
        const nameWords = fromName.length > 0 ? fromName : keywordTokens(line)
        for (const token of nameWords) {
            const key = `${token}|${line}`
            if (!seen.has(key)) {
                seen.add(key)
                list.push({ keyword: token, fullIngredient: line, nameWords, order })
            }
        }
    })
    return list
}

/**
 * How strongly a keyword points at its ingredient, higher first: a neighbouring
 * step word that's also in the name ("vanilla pudding"), then the keyword being
 * the name's last word (its head noun: "extract", "mix"), then the share of the
 * name it makes up. So a bare "vanilla" picks "vanilla extract" over "instant
 * vanilla pudding mix", whatever order the ingredients are listed in.
 */
function strength(k: IngredientKeyword, neighbours: string[]): number[] {
    const neighbourHit = neighbours.some((w) => w !== k.keyword && k.nameWords.includes(w))
    const isHead = k.nameWords[k.nameWords.length - 1] === k.keyword
    return [neighbourHit ? 1 : 0, isHead ? 1 : 0, 1 / k.nameWords.length, -k.order]
}

function compareStrength(a: number[], b: number[]): number {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i]
    return 0
}

/** Best match for a phrase: lowest fuzzy score, then the strongest keyword. */
function pickMatch(
    fuse: FuzzySearch<IngredientKeyword>,
    phrase: string,
    threshold: number,
    neighbours: string[],
): FuzzyMatchResult<IngredientKeyword> | undefined {
    const results = fuse.search(phrase, threshold)
    if (results.length === 0) return undefined
    const top = results[0].score
    const tied = results.filter((r) => r.score === top)
    return tied.reduce((best, r) =>
        compareStrength(strength(r.item, neighbours), strength(best.item, neighbours)) < 0
            ? r
            : best,
    )
}

/**
 * Returns merged segments covering the full instruction, with matched
 * ingredient spans flagged isHighlighted (and carrying the matched keyword).
 */
export function highlight(
    ingredients: (string | HighlightIngredient)[],
    instruction: string,
    threshold = 0.4,
): HighlightedSegment[] {
    const keywordMap = extractIngredientKeywords(
        ingredients.map((i) => (typeof i === 'string' ? { line: i } : i)),
    )
    const fuse = new FuzzySearch(keywordMap, (k) => k.keyword)

    // Tokenize, keeping words, punctuation runs, and whitespace runs as tokens.
    const tokens = instruction.match(/\b[\w'-]+\b|[^\w\s]+|\s+/g) ?? []

    /** The words right before and after a phrase, across whitespace only. */
    const neighbours = (start: number, end: number): string[] => {
        const out: string[] = []
        for (const [at, step] of [
            [start - 1, -1],
            [end, 1],
        ] as const) {
            let j = at
            while (j >= 0 && j < tokens.length && /^\s+$/.test(tokens[j])) j += step
            if (j >= 0 && j < tokens.length && WORD_RE.test(tokens[j]))
                out.push(tokens[j].toLowerCase())
        }
        return out
    }

    const result: HighlightedSegment[] = []
    let i = 0
    let segId = 0

    while (i < tokens.length) {
        const token = tokens[i]

        // Pass whitespace / punctuation straight through.
        if (token.trim() === '' || PUNCT_RE.test(token)) {
            result.push({ id: `s${segId++}`, text: token, isHighlighted: false })
            i += 1
            continue
        }

        let bestMatch: FuzzyMatchResult<IngredientKeyword> | undefined
        let bestLen = 0

        // Try phrases length 4→1; a passing shorter phrase overwrites (matches Swift).
        for (let len = MAX_PHRASE_LEN; len > 0; len--) {
            const window = tokens.slice(i, Math.min(i + len, tokens.length))
            const phraseTokens = window.filter((t) => WORD_RE.test(t))
            if (phraseTokens.length === 0) continue

            const phrase = phraseTokens.join(' ').toLowerCase()
            if (len === 1 && STOPWORDS.has(phrase)) continue

            const end = Math.min(i + len, tokens.length)
            const top = pickMatch(fuse, phrase, threshold, neighbours(i, end))
            if (!top) continue

            const keyword = top.item.keyword
            // The keyword must appear as a whole word within the phrase.
            if (!new RegExp(`\\b${escapeRegExp(keyword)}\\b`, 'i').test(phrase)) continue

            const words = phrase.split(' ')
            if (STOPWORDS.has(words[0])) continue
            if (STOPWORDS.has(words[words.length - 1])) continue

            bestMatch = top
            bestLen = len
        }

        if (bestMatch) {
            const matchedText = tokens.slice(i, i + bestLen).join('')
            result.push({
                id: `s${segId++}`,
                text: matchedText,
                isHighlighted: true,
                match: bestMatch,
            })
            i += bestLen
        } else {
            result.push({ id: `s${segId++}`, text: token, isHighlighted: false })
            i += 1
        }
    }

    // Merge adjacent segments of the same highlight state.
    const merged: HighlightedSegment[] = []
    for (const seg of result) {
        const last = merged[merged.length - 1]
        if (last && last.isHighlighted === seg.isHighlighted) {
            last.text += seg.text
            if (seg.isHighlighted && !last.match) last.match = seg.match
        } else {
            merged.push({ ...seg })
        }
    }
    return merged
}

/**
 * Joins highlighted segments that refer to the same ingredient and are separated
 * only by whitespace ("baking" + " " + "soda"), so a multi-word ingredient reads as
 * one mention.
 */
export function mergeIngredientMentions(segments: HighlightedSegment[]): HighlightedSegment[] {
    const out: HighlightedSegment[] = []
    for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        const prev = out[out.length - 1]
        const next = segments[i + 1]
        if (
            prev?.isHighlighted &&
            !seg.isHighlighted &&
            /^\s+$/.test(seg.text) &&
            next?.isHighlighted &&
            prev.match?.item.fullIngredient === next.match?.item.fullIngredient
        ) {
            out[out.length - 1] = { ...prev, text: prev.text + seg.text + next.text }
            i++
            continue
        }
        out.push(seg)
    }
    return out
}

// "10 minutes", "25-30 min", "1 to 2 hours", "45 sec". A range uses its low end.
const TIME_RE = /(\d+)(?:\s*(?:-|–|to)\s*\d+)?\s?(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi
const UNIT_SECONDS: Record<string, number> = { h: 3600, m: 60, s: 1 }

/** Splits time mentions out of the non-ingredient text into their own segments. */
export function splitTimeMentions(segments: HighlightedSegment[]): HighlightedSegment[] {
    const out: HighlightedSegment[] = []
    for (const seg of segments) {
        if (seg.isHighlighted) {
            out.push(seg)
            continue
        }
        let last = 0
        let n = 0
        for (const m of seg.text.matchAll(TIME_RE)) {
            const at = m.index ?? 0
            if (at > last)
                out.push({ ...seg, id: `${seg.id}.${n++}`, text: seg.text.slice(last, at) })
            const seconds = Number(m[1]) * UNIT_SECONDS[m[2][0].toLowerCase()]
            out.push({
                id: `${seg.id}.${n++}`,
                text: m[0],
                isHighlighted: false,
                time: { seconds },
            })
            last = at + m[0].length
        }
        if (last === 0) out.push(seg)
        else if (last < seg.text.length) {
            out.push({ ...seg, id: `${seg.id}.${n}`, text: seg.text.slice(last) })
        }
    }
    return out
}
