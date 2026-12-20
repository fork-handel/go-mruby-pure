import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import {PopoverPanel, useAnchor} from '@/components/Popover';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

export type LocationId = (typeof SearchLocationFilterConstants)[keyof typeof SearchLocationFilterConstants];

export const SearchLocationFilterConstants = {
    currentFolder: 'currentFolder',
    allFiles: 'allFiles',
} as const;

export default function SearchBarFilter({
    currentFolderAvailable = false,
    currentFolderIsInVault = false,
    value,
    onChange,
}: {
    currentFolderAvailable?: boolean;
    currentFolderIsInVault?: boolean;
    value: LocationId;
    onChange: (value: LocationId) => void;
}) {
    const menu = useAnchor();
    const currentFolderUsable = currentFolderAvailable && !currentFolderIsInVault;

    const options: {id: LocationId; title: string; enabled: boolean}[] = [
        {id: SearchLocationFilterConstants.currentFolder, title: 'Current folder', enabled: currentFolderUsable},
        {id: SearchLocationFilterConstants.allFiles, title: 'All files', enabled: true},
    ];

    const currentTitle = options.find((o) => o.id === value)?.title ?? 'All files';

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <GtkButton onPress={menu.open} className='flex-row items-center gap-1 border px-3 py-1.5'>
                <GtkLabel className=''>Location filter: {currentTitle}</GtkLabel>
            </GtkButton>

            <PopoverPanel anchor={menu.anchor} onClose={menu.close} width={240}>
                <GtkBox className='px-3'>
                    {options.map((option) => {
                        const selected = option.id === value;
                        return (
                            <GtkButton
                                key={option.id}
                                disabled={!option.enabled}
                                onPress={() => {
                                    onChange(option.id);
                                    menu.close();
                                }}
                                className={`my-0.5 flex-row items-center justify-between rounded-sm px-2 py-2 ${
                                    !option.enabled ? '' : ''
                                } ${selected ? '' : ''}`}
                            >
                                <GtkLabel className={selected ? '' : ''}>{option.title}</GtkLabel>
                                {selected ? <GtkImage name='check' className='' /> : null}
                            </GtkButton>
                        );
                    })}
                </GtkBox>
            </PopoverPanel>
        </GtkBox>
    );
}
