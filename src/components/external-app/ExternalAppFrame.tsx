import {useEffect, useMemo, useRef, useState} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import {WebView} from 'react-native-webview';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import AdwStatusPage from '@plaatfm/ui/AdwStatusPage';
import GtkButton from '@plaatfm/ui/GtkButton';
import {pairWebView, type WebViewPairing} from '@/lib/external-app/pair_webview';
import {dropContributions} from '@/components/external-app/externalContributions';
import {autoSubmitForm, type ExternalAppFrameProps} from '@/components/external-app/form';

/**
 * An external app in a WebView, native side, loaded by a one-line document
 * that posts the token form to the url -- the only shape a WebView can express
 * on both platforms. The channel to the app is
 * src/lib/external-app/pair_webview.ts.
 */
export default function ExternalAppFrame({appId, name, url, formParameters, view, icon, allow}: ExternalAppFrameProps) {
    const [error, setError] = useState<string | null>(null);
    const wantsMedia = !!allow && /camera|microphone|display-capture/.test(allow);
    const webViewRef = useRef<WebView | null>(null);
    const pairing = useRef<WebViewPairing | null>(null);
    const origin = useMemo(() => new URL(url).origin, [url]);
    const source = useMemo(
        () => ({html: autoSubmitForm(url, formParameters), baseUrl: url}),
        // The first session only: a re-open must not reload the page.
        [],
    );

    useEffect(() => {
        pairing.current = pairWebView(webViewRef, origin, appId);
        return () => {
            pairing.current?.dispose();
            pairing.current = null;
            dropContributions(appId);
        };
    }, [origin, appId]);

    // A contributed entry fires at the app rather than routing, which would
    // reload the frame; arriving cold, the view comes in off the route instead.
    useEffect(() => {
        if (view) pairing.current?.setView(view);
    }, [view]);

    if (error) {
        return (
            <AdwStatusPage icon={icon ?? 'app-window'} title={name} description={error}>
                <GtkButton accessibilityRole='button' onPress={() => setError(null)} className='px-5 py-2.5'>
                    <GtkLabel className=''>Try again</GtkLabel>
                </GtkButton>
            </AdwStatusPage>
        );
    }

    return (
        <WebView<object>
            ref={webViewRef}
            onMessage={(event) => pairing.current?.onMessage(event)}
            source={source}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback={wantsMedia}
            mediaPlaybackRequiresUserAction={!wantsMedia}
            mediaCapturePermissionGrantType={wantsMedia ? 'grant' : 'deny'}
            allowsFullscreenVideo
            startInLoadingState
            renderLoading={() => (
                <GtkBox className='flex-1 items-center justify-center'>
                    <AdwSpinner />
                </GtkBox>
            )}
            onError={({nativeEvent}) => setError(nativeEvent.description || `${name} could not be loaded.`)}
            onHttpError={({nativeEvent}) => setError(`${name} returned ${nativeEvent.statusCode}.`)}
            style={{flex: 1}}
        />
    );
}
