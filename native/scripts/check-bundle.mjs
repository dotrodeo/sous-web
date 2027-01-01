// Fails if the app bundle holds two copies of a library that keeps state in a React
// context or a module: the app builds, then crashes on launch.
// Usage: node scripts/check-bundle.mjs <output of `expo export --source-maps`>
import { globSync, readFileSync } from 'node:fs'

const SINGLE = ['react', 'react-native', '@tanstack/react-query', '@tanstack/query-core']

const [map] = globSync(`${process.argv[2]}/_expo/static/js/ios/*.map`)
if (!map) throw new Error('no source map found; export with --source-maps')

const copies = new Map(SINGLE.map((name) => [name, new Set()]))
for (const source of JSON.parse(readFileSync(map, 'utf8')).sources) {
    const at = source.lastIndexOf('node_modules/')
    if (at < 0) continue
    const path = source.slice(at + 'node_modules/'.length)
    const name = SINGLE.find((n) => path.startsWith(`${n}/`))
    if (!name) continue
    // TanStack ships several builds of the same code (src, build/modern, build/legacy).
    const build = name.startsWith('@tanstack/')
        ? path.slice(name.length).match(/^\/(src|build\/[^/]+)/)?.[0]
        : ''
    copies.get(name).add(source.slice(0, at) + 'node_modules/' + name + (build ?? ''))
}

let failed = false
for (const [name, found] of copies) {
    if (found.size === 1) continue
    failed = true
    console.error(`${name}: expected one copy, found ${found.size}`, [...found])
}
if (failed) process.exit(1)
console.log('one copy each of', SINGLE.join(', '))
