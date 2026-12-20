import AdwActionRow from '@/components/adw/AdwActionRow';
import GtkBox from '@/components/adw/GtkBox';
import GtkImage from '@/components/adw/GtkImage';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkModelButton from '@/components/adw/GtkModelButton';
import Drop from '@/components/logged_in/shell/topbar/Drop';
import {comboRow} from '@/components/adw/gtk';

export type AdwComboOption = {id: string; label: string; subtitle?: string};
export type AdwComboRowProps = {
    title: string;
    subtitle?: string;
    options: AdwComboOption[];
    selectedId?: string;
    selected?: string;
    onSelect?: (id: string) => void;
    onSelected?: (id: string) => void;
    /** The toggle's testID; each option's testID is its label. */
    testID?: string;
};
export {comboRow};

export default function AdwComboRow({
    title,
    subtitle,
    options,
    selectedId,
    selected,
    onSelect,
    onSelected,
    testID,
}: AdwComboRowProps) {
    const styles = comboRow();
    const selectedKey = selectedId ?? selected;
    const current = options.find((option) => option.id === selectedKey) ?? options[0];
    const pick = onSelect ?? onSelected;
    return (
        <AdwActionRow
            title={title}
            subtitle={subtitle}
            activatable
            suffix={
                <Drop
                    label={title}
                    toggleClassName='shrink-0'
                    toggleTestID={testID}
                    toggle={
                        <GtkBox className={styles.toggle()}>
                            <GtkLabel numberOfLines={1} className={styles.value()}>
                                {current?.label ?? ''}
                            </GtkLabel>
                            <GtkImage name='chevron-down' size={14} className={styles.chevron()} />
                        </GtkBox>
                    }
                >
                    {(close) => (
                        <GtkBox className={styles.list()}>
                            {options.map((option) => (
                                <GtkModelButton
                                    key={option.id}
                                    testID={option.label}
                                    label={option.label}
                                    checked={option.id === current?.id}
                                    onPress={() => {
                                        pick?.(option.id);
                                        close();
                                    }}
                                />
                            ))}
                        </GtkBox>
                    )}
                </Drop>
            }
        />
    );
}
