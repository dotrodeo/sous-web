// Finishes the widget extension that expo-widgets makes:
// - Adds Jost, because an extension can't use the app's own fonts.
// - Undoes a clash with expo-sharing's extension. Each adds a file called Info.plist, the
//   Xcode project ends up with one entry in both their groups, and Xcode won't open it.
// List this before both of them in app.json: Expo runs the plugins' changes last to first.
const fs = require('fs')
const path = require('path')
const plist = require('@expo/plist').default
const { withDangerousMod, withXcodeProject } = require('expo/config-plugins')

const TARGET = 'ExpoWidgetsTarget'
const FONTS = ['500Medium/Jost_500Medium.ttf', '600SemiBold/Jost_600SemiBold.ttf']
const names = FONTS.map((font) => path.basename(font))

function withFontFiles(config) {
    return withDangerousMod(config, [
        'ios',
        (config) => {
            const { projectRoot, platformProjectRoot } = config.modRequest
            const target = path.join(platformProjectRoot, TARGET)
            const jost = path.dirname(
                require.resolve('@expo-google-fonts/jost/package.json', { paths: [projectRoot] }),
            )
            for (const font of FONTS) {
                fs.copyFileSync(path.join(jost, font), path.join(target, path.basename(font)))
            }
            const infoPath = path.join(target, 'Info.plist')
            const info = plist.parse(fs.readFileSync(infoPath, 'utf8'))
            fs.writeFileSync(infoPath, plist.build({ ...info, UIAppFonts: names }))
            return config
        },
    ])
}

function withFontResources(config) {
    return withXcodeProject(config, (config) => {
        const project = config.modResults
        const target = project.findTargetKey(TARGET)
        const group = project.findPBXGroupKey({ name: TARGET })
        if (!target || !group) throw new Error(`withWidgetTarget: no ${TARGET} in the project`)
        // The target has no resources phase of its own, and without one the library would
        // put the fonts in the app instead.
        const files = names
            .filter((name) => !project.hasFile(name))
            .map((name) => {
                const file = project.addFile(name, group, { target })
                file.target = target
                file.uuid = project.generateUuid()
                file.group = 'Resources'
                project.addToPbxBuildFileSection(file)
                return { value: file.uuid, comment: `${name} in Resources` }
            })
        if (files.length > 0) {
            const phase = project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target)
            phase.buildPhase.files.push(...files)
        }
        return config
    })
}

/** Leaves each file in the first group that has it. Targets find theirs by path, not group. */
function withOneGroupPerFile(config) {
    return withXcodeProject(config, (config) => {
        const seen = new Set()
        for (const group of Object.values(config.modResults.hash.project.objects.PBXGroup)) {
            // Comments are entries too, as plain strings.
            if (!group.children) continue
            group.children = group.children.filter(({ value }) => {
                if (seen.has(value)) return false
                seen.add(value)
                return true
            })
        }
        return config
    })
}

module.exports = (config) => withOneGroupPerFile(withFontResources(withFontFiles(config)))
