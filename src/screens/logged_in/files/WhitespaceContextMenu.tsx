import {Pressable} from 'react-native';

import {openActions} from '@/screens/logged_in/files/sheets';

import type {ReactNode} from 'react';

/**
 * WhitespaceContextMenu.vue: a press on the folder's empty area opens the
 * action sheet with nothing selected, which the sheet answers with the
 * whitespace actions (new folder, paste, ...).
 */
export default function WhitespaceContextMenu({
    driveId,
    path,
    children,
}: {
    driveId: string;
    path: string;
    children: ReactNode;
}) {
    return (
        <Pressable style={{flex: 1}} onLongPress={() => openActions(driveId, path, [])}>
            {children}
        </Pressable>
    );
}
