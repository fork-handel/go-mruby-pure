import {useMemo, useState} from 'react';

/**
 * Stands in for the design system's `OcEmojiPicker`, which this port does not
 * have. Same contract: a grid that calls back with the chosen character.
 *
 * Not components/modals/EmojiPickerModal.tsx, which does the same job for the
 * space-icon picker: that one is built from Gtk components, and this renders
 * inside the editor's DOM component, where a react-native view cannot go.
 */
const GROUPS: [string, string[]][] = [
    ['Smileys', '😀 😃 😄 😁 😆 😅 😂 🙂 🙃 😉 😊 😍 😘 😗 🤔 🤨 😐 😴 😷 🤒'.split('')],
    ['Gestures', '👍 👎 👌 ✌️ 🤞 👋 🙌 👏 🙏 💪 ✍️ 🤝'.split('')],
    ['Objects', '📁 📄 📝 📎 📌 🔑 🔒 💡 🔧 🖥️ ⌨️ 🖱️'.split('')],
    ['Symbols', '✅ ❌ ⚠️ ❗ ❓ ⭐ ❤️ 🔥 ✨ 🎉 ➡️ ⬅️'.split('')],
];

export default function EmojiPicker({
    onEmojiSelect,
}: {
    theme?: 'light' | 'dark';
    onEmojiSelect: (emoji: string) => void;
}) {
    const [query, setQuery] = useState('');
    const groups = useMemo(
        () => (query ? [['Results', GROUPS.flatMap(([, list]) => list)] as [string, string[]]] : GROUPS),
        [query],
    );

    return (
        <div className='flex max-h-[320px] min-w-[280px] flex-col gap-2 overflow-auto p-2'>
            <input
                className='border px-2 py-1'
                placeholder='Search emoji'
                aria-label='Search emoji'
                value={query}
                onChange={(event) => setQuery(event.target.value)}
            />
            {groups.map(([title, list]) => (
                <div key={title}>
                    <div className='mb-1'>{title}</div>
                    <div className='flex flex-wrap gap-1'>
                        {list.map((emoji) => (
                            <button
                                key={emoji}
                                type='button'
                                aria-label={emoji}
                                className='p-1'
                                onClick={() => onEmojiSelect(emoji)}
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
