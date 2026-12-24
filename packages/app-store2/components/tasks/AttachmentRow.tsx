import {View} from 'react-native';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';

import type {TaskAttachment} from '@/client/tasks/types';

/** One attachment row (Planify Widgets/AttachmentRow): file icon, name, human size, remove action. */
export function AttachmentRow({
    attachment,
    onRemove,
}: {
    attachment: TaskAttachment;
    onRemove?: (attachment: TaskAttachment) => void;
}) {
    const file = attachment.file;
    const size = file?.size ? `${Math.round(file.size / 1024)} KB` : '';
    return (
        <AdwActionRow
            title={file?.name ?? 'Attachment'}
            subtitle={size || undefined}
            prefix={
                <View className='flex-row items-center gap-2'>
                    <GtkImage name={(file?.mime ?? '').startsWith('image/') ? 'image' : 'paperclip'} size={16} />
                    <GtkLabel dimmed>{file?.mime ?? ''}</GtkLabel>
                </View>
            }
            suffix={
                onRemove ? (
                    <GtkButton
                        variant='flat'
                        accessibilityLabel={`Remove ${file?.name ?? 'attachment'}`}
                        onPress={() => onRemove(attachment)}
                    >
                        <GtkImage name='x' size={16} />
                    </GtkButton>
                ) : undefined
            }
        />
    );
}
