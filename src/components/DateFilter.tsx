import {useState} from 'react';
import type {ReactNode} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import {PopoverPanel, useAnchor} from '@/components/Popover';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

type Item = Record<string, string>;

export default function DateFilter({
    filterLabel,
    items,
    selectedItem,
    onSelectionChange,
    idAttribute = 'id',
    displayNameAttribute = 'name',
    renderItem,
}: {
    filterLabel: string;
    items: Item[];
    selectedItem: Item | undefined;
    onSelectionChange: (item: Item | undefined) => void;
    idAttribute?: string;
    displayNameAttribute?: string;
    renderItem?: (item: Item) => ReactNode;
}) {
    const menu = useAnchor();
    const [rangePanel, setRangePanel] = useState(false);
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const getId = (item: Item) => item[idAttribute];
    const isSelected = (item: Item) => selectedItem && getId(selectedItem) === getId(item);

    const parsed = (s: string) => {
        const d = new Date(s);
        return Number.isNaN(d.getTime()) ? undefined : d;
    };
    const rangeValid = () => {
        const from = parsed(fromDate);
        const to = parsed(toDate);
        return !!from && !!to && from <= to;
    };

    const dismiss = () => {
        menu.close();
        setRangePanel(false);
    };

    const toggle = (item: Item) => {
        setFromDate('');
        setToDate('');
        onSelectionChange(isSelected(item) ? undefined : item);
        dismiss();
    };

    const clear = () => {
        setFromDate('');
        setToDate('');
        setRangePanel(false);
        onSelectionChange(undefined);
    };

    const applyRange = () => {
        onSelectionChange({
            [idAttribute]: `range:${fromDate} - ${toDate}`,
            [displayNameAttribute]: `${fromDate} - ${toDate}`,
        });
        dismiss();
    };

    const rangeApplied = selectedItem && getId(selectedItem)?.startsWith('range:');

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <GtkButton
                onPress={menu.open}
                className={`flex-row items-center gap-1 rounded-full border px-3 py-1.5 ${selectedItem ? '' : ''}`}
            >
                <GtkLabel className={selectedItem ? '' : ''}>
                    {filterLabel}
                    {selectedItem ? `: ${selectedItem[displayNameAttribute]}` : ''}
                </GtkLabel>
                {selectedItem ? (
                    <GtkButton hitSlop={8} onPress={clear}>
                        <GtkImage name='x' className='' />
                    </GtkButton>
                ) : null}
            </GtkButton>

            <PopoverPanel anchor={menu.anchor} onClose={dismiss} width={320}>
                <GtkBox className='px-3'>
                    {!rangePanel ? (
                        <GtkBox>
                            <GtkLabel className='mb-2'>{filterLabel}</GtkLabel>
                            {items.map((item, index) => {
                                const selected = isSelected(item);
                                return (
                                    <GtkButton
                                        key={index}
                                        onPress={() => toggle(item)}
                                        className='my-0.5 flex-row items-center justify-between px-2 py-2'
                                    >
                                        <GtkBox className='flex-1'>
                                            {renderItem ? (
                                                renderItem(item)
                                            ) : (
                                                <GtkLabel className=''>{item[displayNameAttribute]}</GtkLabel>
                                            )}
                                        </GtkBox>
                                        {selected ? <GtkImage name='check' className='' /> : null}
                                    </GtkButton>
                                );
                            })}
                            <GtkButton
                                onPress={() => setRangePanel(true)}
                                className='my-0.5 flex-row items-center justify-between px-2 py-2'
                            >
                                <GtkLabel className=''>Custom date range</GtkLabel>
                                {rangeApplied ? <GtkImage name='check' className='' /> : null}
                            </GtkButton>
                        </GtkBox>
                    ) : (
                        <GtkBox>
                            <GtkBox className='mb-4 flex-row items-center justify-between'>
                                <GtkButton
                                    onPress={() => setRangePanel(false)}
                                    accessibilityLabel='Go back to filter options'
                                >
                                    <GtkLabel className=''>‹</GtkLabel>
                                </GtkButton>
                                <GtkLabel className=''>Custom date range</GtkLabel>
                                <GtkButton onPress={dismiss} accessibilityLabel='Close filter'>
                                    <GtkImage name='x' className='' />
                                </GtkButton>
                            </GtkBox>
                            <GtkEntry
                                value={fromDate}
                                onChangeText={setFromDate}
                                placeholder='From (YYYY-MM-DD)'
                                className='mb-2 border px-3 py-2'
                            />
                            <GtkEntry
                                value={toDate}
                                onChangeText={setToDate}
                                placeholder='To (YYYY-MM-DD)'
                                className='mb-4 border px-3 py-2'
                            />
                            <GtkButton
                                disabled={!rangeValid()}
                                onPress={applyRange}
                                className={`self-end rounded-md px-3 py-2 ${!rangeValid() ? '' : ''}`}
                            >
                                <GtkLabel className=''>Apply</GtkLabel>
                            </GtkButton>
                        </GtkBox>
                    )}
                </GtkBox>
            </PopoverPanel>
        </GtkBox>
    );
}
