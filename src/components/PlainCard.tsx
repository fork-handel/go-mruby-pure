import type {ReactNode} from 'react';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage, {type IconName} from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';

/**
 * Port of web-runtime/src/components/PlainCard.vue — the bordered white card
 * used inside PlainShell for sign-in / account-flow content.
 */
export default function PlainCard({
    title,
    description,
    icon,
    children,
    testID,
}: {
    testID?: string;
    title: string;
    description?: string;
    icon?: IconName;
    children: ReactNode;
}) {
    return (
        <GtkBox className='w-full max-w-md gap-6 border p-6 sm:p-8' testID={testID}>
            <GtkBox className='gap-4'>
                {icon ? (
                    <GtkBox className='size-11 items-center justify-center'>
                        <GtkImage name={icon} size={20} className='' />
                    </GtkBox>
                ) : null}
                <GtkBox className='gap-1'>
                    <GtkLabel className='' testID={testID ? `${testID}.title` : undefined}>
                        {title}
                    </GtkLabel>
                    {description ? (
                        <GtkLabel className='' testID={testID ? `${testID}.description` : undefined}>
                            {description}
                        </GtkLabel>
                    ) : null}
                </GtkBox>
            </GtkBox>
            {children}
        </GtkBox>
    );
}
