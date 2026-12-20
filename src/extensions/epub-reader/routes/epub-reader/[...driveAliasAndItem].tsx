import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import {useWindowDimensions} from 'react-native';
import {useColorScheme} from 'react-native';

import {fetchDrives} from '@/actions/remote/drive';
import {fetchResourcesByPath} from '@/actions/remote/resource';
import type {Space} from '@/api/domain';
import type {Resource} from '@/api/rest/webdav';
import AdwOverlaySplitView from '@/components/adw/AdwOverlaySplitView';
import GtkBox from '@/components/adw/GtkBox';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import {useServerUrl} from '@/context/server';
import type ResourceModel from '@/database/models/server/resource';
import {formatSize} from '@/extensions/files/components/ResourceSize';
import ChapterList from '@/extensions/epub-reader/components/ChapterList';
import ReaderProgressBar from '@/extensions/epub-reader/components/ReaderProgressBar';
import ReaderTextSearch from '@/extensions/epub-reader/components/ReaderTextSearch';
import ReaderTools from '@/extensions/epub-reader/components/ReaderTools';
import ReaderView from '@/extensions/epub-reader/components/ReaderView';
import {useEpubBook} from '@/extensions/epub-reader/useEpubBook';
import useDidMount from '@/hooks/useDidMount';
import {fetchFileBytes} from '@/actions/remote/file';
import {observeSpaces} from '@/queries/servers/drive';
import {observeResourcesByPath} from '@/queries/servers/resource';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {folderHref} from '@/utils/navigation';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';

type WithDatabaseArgs = {database: Database};
type RouteProps = {drives: Space[]};
type ResourceProps = {
    driveId: string;
    driveAlias?: string;
    path: string;
    resourceModels: ResourceModel[];
};

const CONTENTS_BREAKPOINT = 900;

const enhanceResource = withObservables(['driveId', 'path'], ({database, driveId, path}: {database: Database; driveId: string; path: string}) => ({
    resourceModels: observeResourcesByPath(database, driveId, path),
}));
const EpubReaderForDrive = withDatabase(enhanceResource(EpubReaderForDriveInner));
const enhance = withObservables([], ({database}: WithDatabaseArgs) => ({drives: observeSpaces(database)}));

function EpubReaderRoute({drives}: RouteProps) {
    const params = useLocalSearchParams<{driveAliasAndItem?: string | string[]}>();
    const segments = ([] as string[]).concat(params.driveAliasAndItem ?? []);
    const serverUrl = useServerUrl();
    const [drivesLoading, setDrivesLoading] = useState(!drives.length);
    const [drivesError, setDrivesError] = useState<unknown>();
    useDidMount(() => {
        fetchDrives(serverUrl).then((result) => {
            if ('error' in result) {setDrivesError(result.error);}
        }).finally(() => setDrivesLoading(false));
    });
    const {drive, path} = resolveDriveAlias(drives, segments);
    if (drivesError && !drive) {
        return <AppWrapper isLoading={false} loadingError={{message: (drivesError as Error).message}}>{null}</AppWrapper>;
    }
    if (!drive) {
        return <AppWrapper isLoading={drivesLoading} loadingError={!drivesLoading ? {message: 'File not found'} : null}>{null}</AppWrapper>;
    }
    return <EpubReaderForDrive driveId={drive.id} driveAlias={(drive as Space & {driveAlias?: string}).driveAlias} path={path}/>;
}

/**
 * Ported from web-app-epub-reader/src/App.vue. The book itself is
 * `useEpubBook`, which is where epubjs lives; this screen fetches the bytes
 * and wires the chrome to it.
 */
function EpubReaderForDriveInner({driveId, driveAlias, path, resourceModels}: ResourceProps) {
    const serverUrl = useServerUrl();
    const [loading, setLoading] = useState(!resourceModels.length);
    const [error, setError] = useState<unknown>();
    const [bytes, setBytes] = useState<ArrayBuffer | undefined>();

    const load = useCallback(() => {
        return fetchResourcesByPath(serverUrl, driveId, path).then((result) => {
            if ('error' in result) {setError(result.error);}
        });
    }, [driveId, path, serverUrl]);
    useDidMount(() => { load().finally(() => setLoading(false)); });

    const self = resourceModels[0] ? resourceModelToResource(resourceModels[0]) : undefined;

    useEffect(() => {
        if (!serverUrl || !self) {return;}
        let cancelled = false;
        fetchFileBytes(serverUrl, driveId, path).then(({bytes: data, error}) => {
            if (cancelled) {return;}
            if (error) {setError(error);}
            else if (data) {setBytes(data);}
        });
        return () => { cancelled = true; };
    }, [driveId, path, self?.id, serverUrl]);

    const [fontSizePercentage, setFontSizePercentage] = useState(100);
    const [showContents, setShowContents] = useState(true);
    const [searchOpen, setSearchOpen] = useState(false);
    const narrow = useWindowDimensions().width < CONTENTS_BREAKPOINT;
    const [isFullScreenModeActivated, setIsFullScreenModeActivated] = useState(false);
    const fontSizeStep = 10;

    const book = useEpubBook({
        data: bytes,
        fontSizePercentage,
        dark: useColorScheme() === 'dark',
        storageKey: `oc_epubReader_resource_${self?.id ?? path}`,
    });

    const currentChapter = book.chapters.find((c) => c.href === book.currentChapterHref);
    const failure = error;
    const loadingError = failure
        ? {message: (failure as Error).message}
        : !loading && !self
            ? {message: 'File not found'}
            : null;

    return (
        <AppWrapper
            isLoading={loading}
            loadingError={loadingError}
            resource={self}
            subtitle={self ? formatSize(self.size) : undefined}
            closeHref={folderHref(driveAlias, path)}
            details={self ? <ViewerDetails resource={self} driveId={driveId}/> : null}
            tools={
                <ReaderTools
                    fontSizePercentage={fontSizePercentage}
                    searchOpen={searchOpen}
                    onToggleSearch={() => setSearchOpen((v) => !v)}
                    navigateLeftDisabled={book.atStart}
                    navigateRightDisabled={book.atEnd}
                    decreaseFontSizeDisabled={fontSizePercentage <= 50}
                    increaseFontSizeDisabled={fontSizePercentage >= 200}
                    fullscreen={isFullScreenModeActivated}
                    contents={showContents}
                    onToggleContents={() => setShowContents((v) => !v)}
                    onNavigateLeft={book.prev}
                    onNavigateRight={book.next}
                    onDecreaseFontSize={() => setFontSizePercentage((v) => Math.max(50, v - fontSizeStep))}
                    onResetFontSize={() => setFontSizePercentage(100)}
                    onIncreaseFontSize={() => setFontSizePercentage((v) => Math.min(200, v + fontSizeStep))}
                    onToggleFullscreen={() => setIsFullScreenModeActivated((v) => !v)}
                />
            }
        >
            {self ? (
                <GtkBox className="min-h-0 flex-1">
                    <AdwOverlaySplitView
                        sidebarWidth={280}
                        collapsed={narrow}
                        showSidebar={showContents && !!book.chapters.length}
                        onHide={() => setShowContents(false)}
                        sidebar={
                            <ChapterList
                                chapters={book.chapters}
                                currentChapter={currentChapter}
                                onChapterSelected={(chapter) => {
                                    book.goToChapter(chapter.href);
                                    if (narrow) {setShowContents(false);}
                                }}
                            />
                        }
                    >
                        <GtkBox className="min-h-0 flex-1">
                            <ReaderTextSearch
                                visible={searchOpen}
                                onRequestClose={() => setSearchOpen(false)}
                                searching={book.searching}
                                resultCount={book.searchResultCount}
                                hasMoreResults={book.hasMoreSearchResults}
                                currentResultIndex={book.currentSearchResultIndex}
                                canNavigateThroughResults={book.searchResultCount > 0}
                                onSearchTermChanged={book.search}
                                onGoToPreviousResult={book.previousSearchResult}
                                onGoToNextResult={book.nextSearchResult}
                                onCloseSearch={book.closeSearch}
                            />
                            <ReaderView
                                bookContainerRef={book.ref}
                                navigateLeftDisabled={book.atStart}
                                navigateRightDisabled={book.atEnd}
                                onNavigateLeft={book.prev}
                                onNavigateRight={book.next}
                            />
                            <ReaderProgressBar
                                readingProgressPercent={book.progress}
                                enabled={book.progress !== null}
                                onSeek={book.seek}
                            />
                        </GtkBox>
                    </AdwOverlaySplitView>
                </GtkBox>
            ) : null}
        </AppWrapper>
    );
}

export default withDatabase(enhance(EpubReaderRoute));
