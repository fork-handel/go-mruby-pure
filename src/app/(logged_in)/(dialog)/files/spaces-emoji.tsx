import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import EmojiPickerModal from '@/screens/logged_in/modals/EmojiPickerModal';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useFormRequest} from '@/hooks/form_request';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';

type Props = {driveId: string; drives: Space[]};

function SpaceEmojiInner({driveId, drives}: Props) {
    const drive = drives.find((d) => d.id === driveId);
    const form = useFormRequest();
    if (!drive) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }
    return (
        <EmojiPickerModal
            error={form.error}
            onCancel={() => void navigateBack()}
            onSelect={(emoji: string) =>
                void form.send([['space.set-icon', [driveId, emoji]]], 'Space icon was set successfully')
            }
        />
    );
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
}));

const Enhanced = withDatabase(enhance(SpaceEmojiInner));

export default function SpaceEmoji() {
    const {driveId} = usePropsFromParams<{driveId: string}>();
    return <Enhanced driveId={driveId} />;
}
