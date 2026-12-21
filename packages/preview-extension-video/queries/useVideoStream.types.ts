import type {VideoSource} from 'expo-video';
import type {RefObject} from 'react';

/**
 * What `VideoView`'s ref carries on web: the `<video>` it rendered
 * (VideoView.web.js's imperative handle). Declared here rather than taken
 * from expo-video because `VideoView` is a class in the native typings and a
 * forwardRef const in the web ones, so neither tsconfig can name the other's
 * ref type.
 */
export type VideoViewHandle = {nativeRef?: RefObject<HTMLVideoElement | null>};

/**
 * `source` is null on web whenever hls.js is driving the element, and null on
 * either platform while there is nothing to play yet -- so `ready` is what
 * says whether to render the view or a spinner.
 */
export type VideoStream = {source: VideoSource | null; ready: boolean};
