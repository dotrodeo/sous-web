import { StyleSheet, Text, View } from 'react-native'
import { linkTarget } from '@shared/cooking'
import { IconButton } from '../components/Buttons'
import { CardRow } from '../components/Rows'
import { EmptyNote, TabScreen } from '../components/Screen'
import { useRecipeChanges, useRecipes } from '../lib/recipes'
import { useSave } from '../lib/useSave'
import { size, space, type, useTheme } from '../theme'

/** The matches the household has chosen itself, to take back. */
export function MatchesScreen() {
    const theme = useTheme()
    const { linksQuery, links } = useRecipes()
    const { unlink } = useRecipeChanges()
    const { saving, save } = useSave()
    return (
        <TabScreen
            pushed
            title="ingredient matches"
            summary="what you’ve matched yourself. remove one to go back to automatic matching."
        >
            <View style={{ height: space.md }} />
            {links.length === 0 && (
                <EmptyNote query={linksQuery}>
                    none yet. on a recipe, tap an ingredient to change what it matches.
                </EmptyNote>
            )}
            {links.map((link, index) => (
                <CardRow key={link.id} first={index === 0} last={index === links.length - 1}>
                    <View style={styles.words}>
                        <Text style={[type('body', 'medium'), { color: theme.ink }]}>
                            {link.name}
                        </Text>
                        <Text style={[type('small'), { color: theme.ink60 }]}>
                            {linkTarget(link)}
                        </Text>
                    </View>
                    <IconButton
                        icon="trash"
                        size={18}
                        label={`remove the match for ${link.name}`}
                        color={theme.ink40}
                        onPress={() =>
                            !saving &&
                            void save(
                                () => unlink(link.id),
                                () => {},
                            )
                        }
                    />
                </CardRow>
            ))}
        </TabScreen>
    )
}

const styles = StyleSheet.create({
    words: { flex: 1, minHeight: size.row, justifyContent: 'center', paddingVertical: space.sm },
})
