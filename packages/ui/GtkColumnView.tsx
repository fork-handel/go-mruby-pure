import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import type {ReactElement, ReactNode} from 'react';
import type {NativeScrollEvent, NativeSyntheticEvent, RefreshControlProps} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import {cn} from '@plaatfm/ui/cn';

import {debug} from '@plaatfm/ui/debug';
import {columnView} from '@plaatfm/ui/gtk';

/** `className` carries the width, so a column can hide at a breakpoint. */
export type GtkColumn = {key: string; label: string; className?: string};

export {columnView};
const log = debug('plaat:render');

/** The column headers: plain dim labels on the window, no rule beneath. */
export function GtkColumnViewHeader({
    columns,
    sortKey,
    sortAscending = true,
    onSort,
    selectable = false,
    allSelected = false,
    someSelected = false,
    onToggleAll,
    className,
}: {
    columns: GtkColumn[];
    sortKey?: string;
    sortAscending?: boolean;
    onSort?: (key: string) => void;
    selectable?: boolean;
    allSelected?: boolean;
    someSelected?: boolean;
    onToggleAll?: () => void;
    className?: string;
}) {
    const styles = columnView();
    return (
        <GtkBox className={cn(styles.header(), className)}>
            {selectable ? (
                <GtkBox className={styles.select()}>
                    <GtkCheckButton
                        checked={allSelected}
                        indeterminate={someSelected && !allSelected}
                        label='Select all'
                        onPress={() => onToggleAll?.()}
                    />
                </GtkBox>
            ) : null}
            {columns.map((column) => {
                const sorted = sortKey === column.key;

                return (
                    <GtkButton
                        key={column.key}
                        variant='flat'
                        accessibilityRole='button'
                        onPress={() => onSort?.(column.key)}
                        className={cn(styles.columnButton(), column.className)}
                    >
                        <GtkLabel data-sorted={sorted} className={styles.columnLabel()}>
                            {column.label}
                        </GtkLabel>
                        {sorted ? (
                            <GtkImage
                                name={sortAscending ? 'chevron-up' : 'chevron-down'}
                                size={11}
                                className={styles.sortIcon()}
                            />
                        ) : null}
                    </GtkButton>
                );
            })}
        </GtkBox>
    );
}

/** The list sits straight on the window background: no card, no border, no row separators. */
export default function GtkColumnView<T>({
    columns,
    data,
    renderRow,
    keyExtractor,
    sortKey,
    sortAscending,
    onSort,
    selectable,
    allSelected,
    someSelected,
    onToggleAll,
    refreshControl,
    empty,
    className,
    onScroll,
    scrollEventThrottle,
}: {
    columns: GtkColumn[];
    data: T[];
    renderRow: (item: T) => ReactElement;
    keyExtractor: (item: T) => string;
    sortKey?: string;
    sortAscending?: boolean;
    onSort?: (key: string) => void;
    selectable?: boolean;
    allSelected?: boolean;
    someSelected?: boolean;
    onToggleAll?: () => void;
    refreshControl?: ReactElement<RefreshControlProps>;
    empty?: ReactNode;
    className?: string;
    onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    scrollEventThrottle?: number;
}) {
    log('GtkColumnView render', {rows: data?.length});
    const styles = columnView();

    return (
        <GtkBox className={cn(styles.root(), className)}>
            <GtkBox className={styles.headerWrap()}>
                <GtkColumnViewHeader
                    columns={columns}
                    sortKey={sortKey}
                    sortAscending={sortAscending}
                    onSort={onSort}
                    selectable={selectable}
                    allSelected={allSelected}
                    someSelected={someSelected}
                    onToggleAll={onToggleAll}
                />
            </GtkBox>
            <FlashList
                data={data}
                keyExtractor={keyExtractor}
                // flexGrow so an empty table centres its status page rather than
                // pinning it to the top.
                contentContainerStyle={{paddingHorizontal: 14, flexGrow: 1}}
                refreshControl={refreshControl}
                onScroll={onScroll}
                scrollEventThrottle={scrollEventThrottle}
                ListEmptyComponent={empty ? <AdwStatusPage icon='inbox' title={empty} /> : undefined}
                renderItem={({item}) => renderRow(item)}
            />
        </GtkBox>
    );
}
