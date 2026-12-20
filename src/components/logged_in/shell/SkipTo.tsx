import {useState, type ReactNode} from 'react';
import {Platform} from 'react-native';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

/**
 * Port of web-runtime/src/components/SkipTo.vue — an off-screen-until-focused
 * "skip to content" link, keyboard-only accessibility affordance.
 *
 * `target` is a DOM element id, which only exists under react-native-web; on
 * native there's no keyboard-driven DOM to skip around in (screen readers
 * navigate the accessibility tree directly), so `skipToTarget` is a no-op
 * there and the button still renders as a normal focusable control.
 */
export default function SkipTo({target, children}: {target: string; children: ReactNode}) {
    const [focused, setFocused] = useState(false);

    function skipToTarget() {
        if (Platform.OS !== 'web') return;
        const el = document.getElementById(target);
        if (!el) return;
        el.setAttribute('tabindex', '-1');
        el.focus();
        el.scrollIntoView();
    }

    return (
        <GtkButton
            accessibilityRole='button'
            onPress={skipToTarget}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            // SkipTo.vue parks the button at `top-[-100px]` and moves it to `top-0`
            // on `:focus`. RN has no `:focus` pseudo-class, so the focus state is
            // tracked here and drives the same two positions — otherwise the link
            // sits permanently over the top bar.
            className={`absolute left-0 z-60 bg-role-secondary px-2 py-1 ${focused ? 'top-0' : '-top-25'}`}
        >
            <GtkLabel className=''>{children}</GtkLabel>
        </GtkButton>
    );
}
