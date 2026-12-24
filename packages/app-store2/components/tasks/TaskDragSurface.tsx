import {createContext, type ReactNode, useContext, useMemo, useRef, useState} from 'react';
import {type LayoutChangeEvent, ScrollView, type ScrollViewInstance, View, type ViewInstance} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import {scheduleOnRN} from 'react-native-worklets';

import {TaskRow} from './TaskRow';
import type {Row} from '@/utils/tasks/tree';

type Rect = {x: number; y: number; width: number; height: number};
type Preview = {row: Row; rect: Rect; root: Rect; expanded: boolean};

type Surface = {
    scrollY: {current: number};
    viewport: {current: Rect};
    startPreview: (row: Row, rect: Rect, expanded: boolean) => void;
    movePreview: (dx: number, dy: number) => void;
    finishPreview: (target: Rect | undefined, onFinish: () => void) => void;
    scrollBy: (dy: number) => void;
};

const Context = createContext<Surface | null>(null);

export function useTaskDragSurface() {
    const surface = useContext(Context);
    if (!surface) throw new Error('TaskList must be inside TaskDragSurface');
    return surface;
}

/** One scroll owner and a fixed overlay for the task snapshot, like Planify's drag icon. */
export function TaskDragSurface({children}: {children: ReactNode}) {
    const rootRef = useRef<ViewInstance>(null);
    const scrollRef = useRef<ScrollViewInstance>(null);
    const scrollY = useRef(0);
    const viewport = useRef<Rect>({x: 0, y: 0, width: 0, height: 0});
    const contentHeight = useRef(0);
    const [preview, setPreview] = useState<Preview | null>(null);
    const previewRef = useRef<Preview | null>(null);
    const x = useSharedValue(0);
    const y = useSharedValue(0);
    const style = useAnimatedStyle(() => ({
        transform: [{translateX: x.value}, {translateY: y.value}],
    }));

    const surface = useMemo<Surface>(
        () => ({
            scrollY,
            viewport,
            startPreview: (row, rect, expanded) => {
                x.value = 0;
                y.value = 0;
                rootRef.current?.measureInWindow((rootX, rootY, width, height) => {
                    const root = {x: rootX, y: rootY, width, height};
                    viewport.current = root;
                    const next = {row, rect, root, expanded};
                    previewRef.current = next;
                    setPreview(next);
                });
            },
            movePreview: (dx, dy) => {
                x.value = dx;
                y.value = dy;
            },
            finishPreview: (target, onFinish) => {
                if (!target) {
                    x.value = withTiming(0, {duration: 150});
                    y.value = withTiming(0, {duration: 150}, (finished) => {
                        if (finished) {
                            scheduleOnRN(setPreview, null);
                            scheduleOnRN(onFinish);
                        }
                    });
                    return;
                }
                x.value = withTiming(target.x - (previewRef.current?.rect.x ?? target.x), {duration: 150});
                y.value = withTiming(
                    target.y - (previewRef.current?.rect.y ?? target.y),
                    {duration: 150},
                    (finished) => {
                        if (finished) {
                            scheduleOnRN(setPreview, null);
                            scheduleOnRN(onFinish);
                        }
                    },
                );
            },
            scrollBy: (dy) => {
                scrollY.current = Math.max(
                    0,
                    Math.min(contentHeight.current - viewport.current.height, scrollY.current + dy),
                );
                scrollRef.current?.scrollTo({y: scrollY.current, animated: false});
            },
        }),
        [x, y],
    );

    const onLayout = (_event: LayoutChangeEvent) => {
        rootRef.current?.measureInWindow((rootX, rootY, width, height) => {
            viewport.current = {x: rootX, y: rootY, width, height};
        });
    };

    return (
        <Context.Provider value={surface}>
            <View ref={rootRef} className='flex-1 bg-window-bg-color' onLayout={onLayout}>
                <ScrollView
                    ref={scrollRef}
                    className='flex-1'
                    contentContainerClassName='items-center p-6'
                    scrollEventThrottle={16}
                    onScroll={(event) => {
                        scrollY.current = event.nativeEvent.contentOffset.y;
                    }}
                    onContentSizeChange={(_width, height) => {
                        contentHeight.current = height;
                    }}
                >
                    {children}
                </ScrollView>
                {preview ? (
                    <Animated.View
                        pointerEvents='none'
                        style={[
                            {
                                position: 'absolute',
                                left: preview.rect.x - preview.root.x,
                                top: preview.rect.y - preview.root.y,
                                width: preview.rect.width,
                                zIndex: 100,
                            },
                            style,
                        ]}
                    >
                        <View className='rounded-xl border border-window-fg-color bg-window-bg-color shadow-lg'>
                            <TaskRow
                                task={preview.row.task}
                                open={false}
                                expanded={preview.expanded}
                                onOpen={() => {}}
                            />
                        </View>
                    </Animated.View>
                ) : null}
            </View>
        </Context.Provider>
    );
}
