import {useMemo, useState} from 'react';
import GtkEntry from '@/components/adw/GtkEntry';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import {PopoverPanel, useAnchor} from '@/components/Popover';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

type Option = {value: number; displayValue: string; selectable?: boolean};

const PRESET_GB = [1, 2, 5, 10, 50, 100];

export default function QuotaSelect({
    totalQuota = 0,
    maxQuota = 0,
    onSelectedOptionChange,
}: {
    totalQuota?: number;
    maxQuota?: number;
    onSelectedOptionChange: (option: Option) => void;
}) {
    const menu = useAnchor();
    const [customGb, setCustomGb] = useState('');
    const [customError, setCustomError] = useState<string | undefined>();

    const quotaLimit = maxQuota || 1e15;

    const options = useMemo<Option[]>(() => {
        let available: Option[] = [
            ...PRESET_GB.map((gb) => ({value: gb * 1e9, displayValue: formatSize(gb * 1e9)})),
            {value: 0, displayValue: 'No restriction'},
        ];

        if (maxQuota) {
            available = available.filter((o) => {
                if (totalQuota === 0 && o.value === 0) return true;
                return o.value !== 0 && o.value <= maxQuota;
            });
        }

        if (!available.some((o) => o.value === totalQuota)) {
            available.push({
                value: totalQuota,
                displayValue: formatSize(totalQuota),
                selectable: totalQuota <= quotaLimit,
            });
        }

        return [
            ...available.filter((o) => o.value).sort((a, b) => a.value - b.value),
            ...available.filter((o) => !o.value),
        ];
    }, [maxQuota, totalQuota, quotaLimit]);

    const selected = options.find((o) => o.value === totalQuota) ?? options[0];

    const select = (option: Option) => {
        if (option.selectable === false) return;
        onSelectedOptionChange(option);
        menu.close();
    };

    const applyCustom = () => {
        const normalized = customGb.replace(',', '.');
        if (!/^[0-9]\d*([.]\d+)?$/.test(normalized)) {
            setCustomError('Please enter only numbers');
            return;
        }
        const value = parseFloat(normalized) * 1e9;
        if (value > quotaLimit) {
            setCustomError(`Please enter a value equal to or less than ${formatSize(quotaLimit)}`);
            return;
        }
        setCustomError(undefined);
        select({value, displayValue: formatSize(value)});
        setCustomGb('');
    };

    return (
        <GtkBox ref={menu.ref} collapsable={false}>
            <GtkLabel className='mb-1'>Quota</GtkLabel>
            <GtkButton onPress={() => menu.open()} className='flex-row items-center justify-between border px-3 py-2'>
                <GtkLabel className=''>{selected?.displayValue}</GtkLabel>
                <GtkImage name='chevron-down' className='' />
            </GtkButton>

            <PopoverPanel anchor={menu.anchor} onClose={menu.close} width={260}>
                <GtkBox className='px-3'>
                    {options.map((option, index) => (
                        <GtkButton
                            key={index}
                            disabled={option.selectable === false}
                            onPress={() => select(option)}
                            className={`my-0.5 flex-row items-center justify-between rounded-sm px-2 py-2 ${
                                option.selectable === false ? '' : ''
                            } ${option.value === totalQuota ? '' : ''}`}
                        >
                            <GtkLabel className={option.value === totalQuota ? '' : ''}>{option.displayValue}</GtkLabel>
                        </GtkButton>
                    ))}

                    <GtkBox className='mt-2 flex-row items-center gap-2 border-t pt-2'>
                        <GtkEntry
                            value={customGb}
                            onChangeText={(v) => {
                                setCustomGb(v);
                                setCustomError(undefined);
                            }}
                            placeholder='Custom (GB)'
                            keyboardType='decimal-pad'
                            className='flex-1 border px-3 py-2'
                        />
                        <GtkButton onPress={applyCustom} className='px-3 py-2'>
                            <GtkLabel className=''>Set</GtkLabel>
                        </GtkButton>
                    </GtkBox>
                    {customError ? <GtkLabel className='mt-1'>{customError}</GtkLabel> : null}
                </GtkBox>
            </PopoverPanel>
        </GtkBox>
    );
}
