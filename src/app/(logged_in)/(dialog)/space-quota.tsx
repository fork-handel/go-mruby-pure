import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import QuotaModal from '@/components/logged_in/spaces/QuotaModal';
import AdwSpinner from '@/components/adw/AdwSpinner';
import GtkBox from '@/components/adw/GtkBox';
import {updateSpaceQuota} from '@/actions/spaces';
import {errorMessage} from '@/api/error';
import {observeSpaces} from '@/queries/servers/drive';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {showErrorMessage, showMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@/api/domain';

type Props = {driveId: string; drives: Space[]};

function SpaceQuotaInner({driveId, drives}: Props) {
    const drive = drives.find((d) => d.id === driveId);
    if (!drive) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }
    const close = () => void navigateBack();
    return (
        <QuotaModal
            spaceName={drive.name}
            initialTotal={drive.quota?.total ?? 0}
            onCancel={close}
            onConfirm={async (total: number) => {
                try {
                    await updateSpaceQuota(drive, total);
                    showMessage({title: 'Space quota was changed successfully'});
                } catch (e) {
                    showErrorMessage({title: 'Failed to change space quota', desc: errorMessage(e)});
                } finally {
                    close();
                }
            }}
        />
    );
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
}));

const Enhanced = withDatabase(enhance(SpaceQuotaInner));

export default function SpaceQuota() {
    const {driveId} = usePropsFromParams<{driveId: string}>();
    return <Enhanced driveId={driveId} />;
}
