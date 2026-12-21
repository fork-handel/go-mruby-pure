import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import {useLocalSearchParams} from 'expo-router';
import {useCallback, useEffect, useState} from 'react';
import {useWindowDimensions} from 'react-native';
import {useColorScheme} from 'react-native';

import type {Space} from '@/api/domain';
import type {Resource} from '@/api/rest/webdav';
import AdwOverlaySplitView from '@plaatfm/ui/AdwOverlaySplitView';
import GtkBox from '@plaatfm/ui/GtkBox';
import AppWrapper from '@/components/logged_in/shell/AppWrapper';
import ViewerDetails from '@/components/logged_in/shell/ViewerDetails';
import type ResourceModel from '@/database/models/server/resource';
import {formatSize} from '@/components/logged_in/files/ResourceSize';
import ChapterList from '@plaatfm/preview-extension-epub-reader/components/ChapterList';
import ReaderProgressBar from '@plaatfm/preview-extension-epub-reader/components/ReaderProgressBar';
import ReaderTextSearch from '@plaatfm/preview-extension-epub-reader/components/ReaderTextSearch';
import ReaderTools from '@plaatfm/preview-extension-epub-reader/components/ReaderTools';
import ReaderView from '@plaatfm/preview-extension-epub-reader/components/ReaderView';
import {useEpubBook} from '@plaatfm/preview-extension-epub-reader/useEpubBook';
import useDidMount from '@/hooks/useDidMount';
import {resolveDriveAlias} from '@/utils/drive_alias';
import {folderHref} from '@/utils/navigation';
import {resourceModelToResource} from '@/utils/resources';

import type {Database} from '@nozbe/watermelondb';
import type { PreviewViewProps } from "@plaatfm/extension-system";

const CONTENTS_BREAKPOINT = 900;

export default function EpubReaderView({driveId, driveAlias, path, resource, onClose: shellClose, setChrome}: PreviewViewProps) {
    const { request } = useExtensionBus();
    const [error, setError] = useState<unknown>();
    const [bytes, setBytes] = useState<ArrayBuffer | undefined>();

    const self = resource;

    useEffect(() => {
        if (!self) {return;}
        let cancelled = false;
        request("file.readBytes", {driveId, path}).then((bytes) => {
            if (cancelled) {return;}
            if (bytes) {setBytes(bytes);}
        }).catch((error) => {
            if (!cancelled) {setError(error);}
        });
        return () => { cancelled = true; };
    }, [driveId, path, self?.id ]);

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
    const loadingError = failure ? {message: (failure as Error).message} : null;

    useEffect(() => {
        setChrome({ tools: <ReaderTools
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
                /> });
    }, [fontSizePercentage, searchOpen, showContents, isFullScreenModeActivated, book.atStart, book.atEnd]);

    if (loadingError) {
        return <GtkLabel>{loadingError.message}</GtkLabel>;
    }

    return (
        <>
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
        </>
    );
}
