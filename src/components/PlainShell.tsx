import type {ReactNode} from 'react';
import GtkPicture from '@/components/adw/GtkPicture';
import GtkScrolledWindow from '@/components/adw/GtkScrolledWindow';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * Port of web-runtime/src/components/PlainShell.vue — the centered single-card
 * shell used by auth-flow style screens (bare layout, no top/side bars).
 *
 * Vue reads the active theme's background image, logo and footer slogan from
 * `useThemeStore()`; this repo has no `src/state/theme.ts` yet (see
 * PORT_CHECKLIST.md), so those are props instead. The background image is
 * also dropped — RN has no CSS `background-image` shorthand, and this repo
 * has no image-background primitive yet; pass `banner` for anything that
 * needs to sit above the content instead.
 */
export default function PlainShell({
    title,
    logoImg,
    footerSlogan,
    banner,
    children,
    testID,
}: {
    testID?: string;
    title: string;
    logoImg?: string;
    footerSlogan?: string;
    banner?: ReactNode;
    children: ReactNode;
}) {
    return (
        <GtkScrolledWindow className='flex-1' contentContainerClassName='grow' testID={testID}>
            {banner}
            <GtkLabel className='sr-only' accessibilityRole='header'>
                {title}
            </GtkLabel>
            <GtkBox className='grow items-center justify-center gap-8 p-4'>
                {logoImg ? (
                    <GtkPicture
                        source={{uri: logoImg}}
                        accessibilityElementsHidden
                        className='h-10 w-auto max-w-full'
                        resizeMode='contain'
                    />
                ) : null}
                {children}
                {footerSlogan ? <GtkLabel className='text-center'>{footerSlogan}</GtkLabel> : null}
            </GtkBox>
        </GtkScrolledWindow>
    );
}
