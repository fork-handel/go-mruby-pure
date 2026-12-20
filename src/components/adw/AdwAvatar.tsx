import {useState} from 'react';
import {Image as ExpoImage} from 'expo-image';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import {cn} from '@/lib/cn';
import {avatar} from '@/components/adw/gtk';

/**
 * AdwAvatar - circular avatar with image or initials fallback.
 *
 * Migrated from @gtk-js/adwaita@0.1.11 spec (generated/adwaita/spec.json).
 */
export type AdwAvatarProps = {
    name: string;
    /** Pixels, as Adwaita's own `size` property. */
    size?: number;
    /** A plain uri, or the {uri, headers} an authed endpoint needs. */
    source?: string | {uri: string; headers?: Record<string, string>};
    className?: string;
};

export {avatar};

const palette = ['bg-[#613583]', 'bg-[#1c71d8]', 'bg-[#2ec27e]', 'bg-[#c64600]', 'bg-[#a51d2d]', 'bg-[#865e3c]'];

function initials(name: string) {
    return (
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || '?'
    );
}

function hue(name: string) {
    let sum = 0;
    for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
    return palette[sum % palette.length];
}

export default function AdwAvatar({name, size = 32, source, className}: AdwAvatarProps) {
    const box = {width: size, height: size, borderRadius: size / 2};
    const [failed, setFailed] = useState(false);
    const image = failed || !source ? undefined : typeof source === 'string' ? {uri: source} : source;
    const styles = avatar({hasImage: !!image});

    return (
        <GtkBox accessibilityLabel={name} style={box} className={cn(styles.root(), !image && hue(name), className)}>
            {image ? (
                <ExpoImage
                    source={image}
                    accessibilityLabel={name}
                    onError={() => setFailed(true)}
                    contentFit='cover'
                    style={{width: '100%', height: '100%'}}
                />
            ) : (
                <GtkLabel style={{fontSize: size * 0.4}} className={styles.initials()}>
                    {initials(name)}
                </GtkLabel>
            )}
        </GtkBox>
    );
}
