import {useEffect, useState} from 'react';
import {navigateToFilesSearch} from '@plaatfm/core/utils/navigation';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import GtkEntry from '@plaatfm/ui/GtkEntry';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {canEditTags} from '@/utils/resource_permissions';
import {assignTags, fetchTags, unassignTags} from '@plaatfm/core/commands/remote/tag';
import {useServerUrl} from '@plaatfm/core/context/server';
import useDidMount from '@plaatfm/ui/useDidMount';
import {showErrorMessage} from '@plaatfm/core/store/messages_store';
import {closeSideBar} from '@plaatfm/core/store/side_bar_store';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';
import {cn} from '@plaatfm/ui/cn';

type Props = {
    resource: Resource;
    allTags: string[];
};

/** TagsSelect.vue's `tagsMaxCount`. */
const MAX_TAGS = 100;

/**
 * Port of web-app-files/src/components/SideBar/Details/TagsSelect.vue: an
 * editable list of tags on a resource, backed by a search-as-you-type
 * dropdown of existing tags plus free-text tag creation. A tag is a link to
 * a search for it, which closes the pane the way the source does.
 *
 * Dropped versus web: the public-link read-only mode, this app having no
 * public-link auth context.
 *
 * Data comes from the WatermelonDB tag table (observed by the connector).
 * Fresh tags are requested on mount via the remote action, which writes to
 * the DB; mutations call the remote actions directly.
 */
export default function TagsSelect({resource, allTags = []}: Props) {
    const serverUrl = useServerUrl();
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(!allTags.length);
    const [busy, setBusy] = useState(false);
    // The panel's resource is a selection-time snapshot; its `tags` never
    // refreshes when assignTags updates the DB model. Mirror assignments
    // locally so chips appear/disappear immediately, like upstream's
    // store-reactive prop.
    const [localTags, setLocalTags] = useState(resource.tags ?? []);

    useEffect(() => {
        setLocalTags(resource.tags ?? []);
    }, [resource.id]);

    useDidMount(() => {
        fetchTags(serverUrl).finally(() => setLoading(false));
    });

    const readonly = resource.locked === true || !canEditTags(resource);
    const selected = localTags;
    const full = selected.length >= MAX_TAGS;

    const term = query.trim().toLowerCase();
    const suggestions = allTags.filter((t) => !selected.includes(t) && t.toLowerCase().includes(term));

    // createOption: a tag is lower-cased and trimmed, and blanks are refused.
    const invalid = query.length > 0 && !term ? 'Tag must not consist of blanks only' : undefined;

    async function addTag(rawLabel: string) {
        const label = rawLabel.toLowerCase().trim();
        if (!label || selected.includes(label) || full || busy) return;
        setQuery('');
        setBusy(true);
        try {
            const result = await assignTags(serverUrl, resource.id, [label]);
            if ('error' in result) {
                throw result.error;
            }
            setLocalTags((prev) => [...prev, label]);
        } catch (e) {
            showErrorMessage({title: 'Failed to edit tags', desc: (e as Error).message});
        } finally {
            setBusy(false);
        }
    }

    async function removeTag(label: string) {
        if (busy) return;
        setBusy(true);
        try {
            const result = await unassignTags(serverUrl, resource.id, [label]);
            if ('error' in result) {
                throw result.error;
            }
            setLocalTags((prev) => prev.filter((t) => t !== label));
        } catch (e) {
            showErrorMessage({title: 'Failed to edit tags', desc: (e as Error).message});
        } finally {
            setBusy(false);
        }
    }

    /** generateTagLink: the search route, with the tag as a KQL pattern. */
    function openTag(tag: string) {
        closeSideBar();
        navigateToFilesSearch(`Tags:"${tag}"`);
    }

    return (
        <GtkBox>
            {selected.length > 0 ? (
                <GtkBox className={cn('mb-1 flex-row flex-wrap')}>
                    {selected.map((tag) => (
                        <GtkBox key={tag} className={cn('mb-1 mr-1 flex-row items-center gap-1 px-2 py-1')}>
                            <GtkButton
                                testID={`Search for tag ${tag}`}
                                accessibilityRole='link'
                                accessibilityLabel={`Search for tag ${tag}`}
                                onPress={() => openTag(tag)}
                                className={cn('max-w-50 flex-row items-center gap-1')}
                            >
                                <GtkImage name='tag' size={12} className={cn('')} />
                                <GtkLabel numberOfLines={1} className={cn('')}>
                                    {tag}
                                </GtkLabel>
                            </GtkButton>

                            {readonly ? (
                                <GtkImage name='lock' size={12} className={cn('')} />
                            ) : (
                                <GtkButton
                                    onPress={() => removeTag(tag)}
                                    accessibilityLabel={`Deselect ${tag}`}
                                    hitSlop={6}
                                >
                                    <GtkImage name='x' className={cn('')} />
                                </GtkButton>
                            )}
                        </GtkBox>
                    ))}
                </GtkBox>
            ) : null}

            {readonly ? null : (
                <>
                    <GtkEntry
                        testID='Tags'
                        value={query}
                        onChangeText={(next) => {
                            // select-on-key-codes: a comma commits the tag, as Enter does.
                            if (next.endsWith(',')) return void addTag(next.slice(0, -1));
                            setQuery(next);
                        }}
                        onSubmitEditing={() => addTag(query)}
                        onKeyPress={({nativeEvent}) => {
                            // keydownMethods: backspace on an empty input drops the last tag.
                            if (nativeEvent.key !== 'Backspace' || query.length || !selected.length) return;
                            void removeTag(selected[selected.length - 1]);
                        }}
                        editable={!full}
                        placeholder={full ? `A resource can carry ${MAX_TAGS} tags` : 'Enter text to create a Tag'}
                        autoCapitalize='none'
                        className={cn('border px-3 py-2')}
                    />

                    {invalid ? <GtkLabel className={cn('mt-1')}>{invalid}</GtkLabel> : null}

                    {loading ? (
                        <AdwSpinner className={cn('mt-1')} />
                    ) : term.length > 0 ? (
                        <GtkBox className={cn('mt-1 border')}>
                            {suggestions.map((tag) => (
                                <GtkButton
                                    key={tag}
                                    onPress={() => addTag(tag)}
                                    className={cn('flex-row items-center px-2 py-1.5')}
                                >
                                    <GtkImage name='tag' size={12} className={cn('mr-1')} />
                                    <GtkLabel className={cn('')}>{tag}</GtkLabel>
                                </GtkButton>
                            ))}
                            {suggestions.length === 0 ? (
                                <GtkButton onPress={() => addTag(query)} className={cn('px-2 py-1.5')}>
                                    <GtkLabel className={cn('')}>Create tag &quot;{term}&quot;</GtkLabel>
                                </GtkButton>
                            ) : null}
                        </GtkBox>
                    ) : null}
                </>
            )}
        </GtkBox>
    );
}
