import {createIconSet, type IconComponent} from '@react-native-vector-icons/common';

import {lucideGlyphMap} from '../../assets/lucideGlyphMap';

/**
 * The icon set built from @plaat-fm/lucide-icons -- the counterpart of
 * Mattermost's CompassIcon (refs/mattermost-mobile/app/components/compass_icon).
 *
 * `assets/lucideGlyphMap.ts` and `assets/fonts/lucide-icons.ttf` are generated
 * from the package (hack/generate-lucide-glyph-map.mjs and a copy of the font;
 * see the ci/import-lucide-icon steps in .github/actions/prepare-node-deps).
 * The expo-font plugin in app.json embeds the same .ttf into both native
 * projects.
 *
 * Unlike CompassIcon this passes `fontSource`: Mattermost only ships native
 * builds, where the embedded font is enough, but on web nothing declares the
 * family, so the library loads it from the bundled file.
 */
export type LucideIconName = keyof typeof lucideGlyphMap;

const LucideIcon: IconComponent<Record<LucideIconName, number>> = createIconSet<Record<LucideIconName, number>>(
    lucideGlyphMap as Record<LucideIconName, number>,
    {
        // The font's own PostScript name, which is also its fontello config name.
        postScriptName: 'lucide-icons',
        fontFileName: 'lucide-icons.ttf',
        fontSource: require('../../assets/fonts/lucide-icons.ttf'),
    },
);

export default LucideIcon;
