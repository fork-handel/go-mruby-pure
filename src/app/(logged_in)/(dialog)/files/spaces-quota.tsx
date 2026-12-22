import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useState} from 'react';
import QuotaModal from '@/screens/logged_in/spaces/QuotaModal';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkBox from '@plaatfm/ui/GtkBox';
import {useFormRequest} from '@/hooks/form_request';
import {observeSpaces} from '@plaatfm/core/queries/servers/drive';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@plaatfm/core/utils/navigation';

import type {Database} from '@nozbe/watermelondb';
import type {Space} from '@plaatfm/core/client/domain';

type Props = {driveId: string; drives: Space[]};

function SpaceQuotaForm({drive}: {drive: Space}) {
    const [total, setTotal] = useState(drive.quota?.total ?? 0);
    const [customInput, setCustomInput] = useState('');
    const [customError, setCustomError] = useState<string>();
    const request = useFormRequest();

    function submit() {
        let bytes = total;
        if (customInput.trim() !== '') {
            bytes = Number(customInput);
            if (!Number.isFinite(bytes) || bytes <= 0) return setCustomError('Enter a positive number of bytes');
        }
        void request.send(
            [['space.edit-quota', [drive.id, {quota: {total: bytes}}]]],
            'Space quota was changed successfully',
        );
    }

    return (
        <QuotaModal
            spaceName={drive.name}
            total={total}
            customInput={customInput}
            customError={customError}
            saving={request.saving}
            error={request.error}
            onSelectTotal={(value) => {
                setTotal(value);
                setCustomInput('');
                setCustomError(undefined);
            }}
            onCustomChange={(text) => {
                setCustomInput(text);
                setCustomError(undefined);
            }}
            onSubmit={submit}
            onCancel={() => void navigateBack()}
        />
    );
}

function SpaceQuotaInner({driveId, drives}: Props) {
    const drive = drives.find((d) => d.id === driveId);
    if (!drive) {
        return (
            <GtkBox className='flex-1 items-center justify-center'>
                <AdwSpinner />
            </GtkBox>
        );
    }
    return <SpaceQuotaForm drive={drive} />;
}

const enhance = withObservables([], ({database}: {database: Database}) => ({
    drives: observeSpaces(database),
}));

const Enhanced = withDatabase(enhance(SpaceQuotaInner));

export default function SpaceQuota() {
    const {driveId} = usePropsFromParams<{driveId: string}>();
    return <Enhanced driveId={driveId} />;
}
