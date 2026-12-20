import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import EmojiPickerModal from '@/components/logged_in/modals/EmojiPickerModal';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import {setSpaceIcon} from '@/actions/spaces';
import {observeSpaces} from '@/queries/servers/drive';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@/api/domain';

type Props = {driveId: string; drives: Space[]};

function SpaceEmojiInner({driveId, drives}: Props) {
    const drive = drives.find((d) => d.id === driveId);
    if (!drive) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }
    return (
        <EmojiPickerModal
            onCancel={() => void navigateBack()}
            onConfirm={(emoji: string) => {
                void navigateBack();
                void setSpaceIcon(drive, emoji);
            }}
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
