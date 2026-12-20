import {useState} from 'react';
import type {ReactNode} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import {PopoverPanel, useAnchor} from '@/components/Popover';
import GtkCheckButton from '@/components/adw/GtkCheckButton';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

type Item = Record<string, any>;

export default function ItemFilter({
    filterLabel,
    items,
    selectedItems,
    onSelectionChange,
    allowMultiple = false,
    idAttribute = 'id',
    displayNameAttribute = 'name',
    showOptionFilter = false,
    optionFilterLabel = 'Filter list',
    renderItem,
}: {
    filterLabel: string;
    items: Item[];
    selectedItems: Item[];
    onSelectionChange: (items: Item[]) => void;
    allowMultiple?: boolean;
    idAttribute?: string;
    displayNameAttribute?: string;
    showOptionFilter?: boolean;
    optionFilterLabel?: string;
    renderItem?: (item: Item) => ReactNode;
}) {
    const menu = useAnchor();
    const [filterTerm, setFilterTerm] = useState('');

    const getId = (item: Item) => item[idAttribute];
    const isSelected = (item: Item) => selectedItems.some((s) => getId(s) === getId(item));

    const filtered = filterTerm.trim()
        ? items.filter((item) =>
              String(item[displayNameAttribute] ?? '')
                  .toLowerCase()
                  .includes(filterTerm.trim().toLowerCase()),
          )
        : items;

    const toggle = (item: Item) => {
        const next = isSelected(item)
            ? selectedItems.filter((s) => getId(s) !== getId(item))
            : allowMultiple
              ? [...selectedItems, item]
              : [item];
        onSelectionChange(next);
    };

    const clear = () => onSelectionChange([]);

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <GtkButton
                onPress={menu.open}
                className={`flex-row items-center gap-1 rounded-full border px-3 py-1.5 ${
                    selectedItems.length ? '' : ''
                }`}
            >
                <GtkLabel className={selectedItems.length ? '' : ''}>
                    {filterLabel}
                    {selectedItems.length ? `: ${selectedItems.map((i) => i[displayNameAttribute]).join(',')}` : ''}
                </GtkLabel>
                {selectedItems.length ? (
                    <GtkButton hitSlop={8} onPress={clear}>
                        <GtkImage name='x' className='' />
                    </GtkButton>
                ) : null}
            </GtkButton>

            <PopoverPanel anchor={menu.anchor} onClose={menu.close} width={320}>
                <GtkBox className='px-3'>
                    <GtkLabel className='mb-2'>{filterLabel}</GtkLabel>
                    {showOptionFilter ? (
                        <GtkEntry
                            value={filterTerm}
                            onChangeText={setFilterTerm}
                            placeholder={optionFilterLabel}
                            autoCapitalize='none'
                            className='mb-2 border px-3 py-2'
                        />
                    ) : null}
                    {filtered.map((item, index) => {
                        const selected = isSelected(item);
                        return (
                            <GtkButton
                                key={index}
                                onPress={() => toggle(item)}
                                className='my-0.5 flex-row items-center justify-between px-2 py-2'
                            >
                                <GtkBox className='flex-1 flex-row items-center gap-2'>
                                    {allowMultiple ? (
                                        <GtkCheckButton
                                            checked={selected}
                                            label='Toggle selection'
                                            onPress={() => toggle(item)}
                                        />
                                    ) : null}
                                    <GtkBox className='flex-1'>
                                        {renderItem ? (
                                            renderItem(item)
                                        ) : (
                                            <GtkLabel className=''>{item[displayNameAttribute]}</GtkLabel>
                                        )}
                                    </GtkBox>
                                </GtkBox>
                                {!allowMultiple && selected ? <GtkImage name='check' className='' /> : null}
                            </GtkButton>
                        );
                    })}
                </GtkBox>
            </PopoverPanel>
        </GtkBox>
    );
}
