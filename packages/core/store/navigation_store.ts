import {useEffect, useState} from 'react';
import {BehaviorSubject} from 'rxjs';

// ---------------------------------------------------------------------------
// Navigation stack, ported from mattermost-mobile's
// `app/store/navigation_store.ts`. The root layout subscribes to the
// navigation container's `state` event and keeps this in sync, so a rule can
// ask what is mounted without holding a navigation ref.
//
// It mirrors the navigator and nothing else: the shell's current route/viewing
// state lives in `@plaatfm/core/store/route_store`.
//
// Stack entries are plain strings, not `AvailableScreens`: extension routes
// (`account`, `files/...`) are mounted at runtime and are not part of the core
// registry (`src/constants/screens.ts`).
// ---------------------------------------------------------------------------

interface NavigationState {
    screenStack: string[];
}

const initialState: NavigationState = {
    screenStack: [],
};

class NavigationStoreSingleton {
    private stateSubject = new BehaviorSubject<NavigationState>(initialState);
    private screenSubject = new BehaviorSubject<string | undefined>(undefined);
    private tosOpen = false;

    // Observable access
    state$ = this.stateSubject.asObservable();
    currentScreen$ = this.screenSubject.asObservable();

    // Getters
    get state() {
        return this.stateSubject.value;
    }

    getVisibleScreen() {
        return this.state.screenStack[this.state.screenStack.length - 1];
    }

    getScreensInStack() {
        return this.state.screenStack;
    }

    isScreenInStack(screenId: string) {
        return this.state.screenStack.includes(screenId);
    }

    isModalOpen(): boolean {
        // mattermost checks for its `(modals)` group. This app presents these
        // screens as modals from the authenticated stack.
        return this.state.screenStack.includes('dialog') || this.state.screenStack.includes('actions');
    }

    // State management
    reset() {
        this.stateSubject.next(initialState);
        this.screenSubject.next(undefined);
        this.tosOpen = false;
    }

    updateFromNavigationState(navState: any) {
        if (!navState) {
            return;
        }

        // Update screenStack with current screens
        const screenStack: string[] = [];
        this.extractScreenIds(navState, screenStack);

        // Update the state if the screen stack has changed
        const stackChanged =
            screenStack.length !== this.state.screenStack.length ||
            screenStack.some((screen, index) => screen !== this.state.screenStack[index]);

        if (stackChanged) {
            // Get the visible screen before updating state
            const visibleScreen = screenStack[screenStack.length - 1];
            const prevVisibleScreen = this.state.screenStack[this.state.screenStack.length - 1];

            // Update the state
            this.stateSubject.next({...this.state, screenStack});

            // Update the current screen if it changed
            if (visibleScreen !== prevVisibleScreen) {
                this.screenSubject.next(visibleScreen);
            }
        }
    }

    // Async wait utilities
    waitUntilScreenHasLoaded(screenId: string): Promise<void> {
        return new Promise<void>((resolve) => {
            if (this.isScreenInStack(screenId)) {
                resolve();
                return;
            }

            const subscription = this.state$.subscribe((state) => {
                if (state.screenStack.includes(screenId)) {
                    subscription.unsubscribe();
                    resolve();
                }
            });

            setTimeout(() => {
                subscription.unsubscribe();
                resolve();
            }, 1000);
        });
    }

    waitUntilScreenIsTop(screenId: string): Promise<void> {
        return new Promise<void>((resolve) => {
            if (this.getVisibleScreen() === screenId) {
                resolve();
                return;
            }

            const subscription = this.state$.subscribe((state) => {
                const topScreen = state.screenStack[state.screenStack.length - 1];
                if (topScreen === screenId) {
                    subscription.unsubscribe();
                    resolve();
                }
            });

            setTimeout(() => {
                subscription.unsubscribe();
                resolve();
            }, 1000);
        });
    }

    waitUntilScreensIsRemoved(screenId: string): Promise<void> {
        return new Promise<void>((resolve) => {
            if (!this.isScreenInStack(screenId)) {
                resolve();
                return;
            }

            const subscription = this.state$.subscribe((state) => {
                if (!state.screenStack.includes(screenId)) {
                    subscription.unsubscribe();
                    resolve();
                }
            });

            setTimeout(() => {
                subscription.unsubscribe();
                resolve();
            }, 1000);
        });
    }

    // Terms of Service state
    isToSOpen(): boolean {
        return this.tosOpen;
    }

    setToSOpen(open: boolean) {
        this.tosOpen = open;
    }

    // Private methods
    private extractScreenIds(state: any, screenStack: string[]) {
        if (!state) {
            return;
        }

        const routes = state.routes || [];
        const currentIndex = state.index ?? 0;

        // Check if this is a tab navigator
        const isTabNavigator = state.type === 'tab';

        if (isTabNavigator) {
            // For Tab navigators: only process the active tab
            const currentRoute = routes[currentIndex];
            if (currentRoute) {
                const currentScreenId = this.getScreenIdFromRouteKey(currentRoute.key);
                if (currentScreenId && !screenStack.includes(currentScreenId)) {
                    screenStack.push(currentScreenId);
                }

                // Recurse into the active tab's state
                if (currentRoute.state) {
                    this.extractScreenIds(currentRoute.state, screenStack);
                }
            }
        } else {
            // For Stack navigators: process ALL routes in order
            // This captures the full stack including screens underneath overlays
            routes.forEach((route: any) => {
                const screenId = this.getScreenIdFromRouteKey(route.key);
                if (screenId && !screenStack.includes(screenId)) {
                    screenStack.push(screenId);
                }

                // Recurse into each route's nested state to capture the full hierarchy
                // For non-current routes, this captures underlying screens when overlays are present
                // For the current route, this captures the deepest active screens
                if (route.state) {
                    this.extractScreenIds(route.state, screenStack);
                }
            });
        }
    }

    private getScreenIdFromRouteKey(routeKey: string): string | undefined {
        // Route keys in Expo Router are like "(channel_info)/channel_notifications-abc123"
        // or "(channel_info)/index-abc123" or "channel-def456"
        // Extract the route name part before the dash
        const fullPath = routeKey.split('-')[0];

        // Split by slash to get path segments
        const segments = fullPath.split('/').filter(Boolean);

        if (segments.length === 0) {
            return undefined;
        }

        // Get the last segment
        const lastSegment = segments[segments.length - 1];

        // If the last segment is 'index', return the parent directory name
        if (lastSegment === 'index' && segments.length > 1) {
            const parentSegment = segments[segments.length - 2];

            return parentSegment;
        }

        // Otherwise return the last segment
        return lastSegment;
    }
}

// Export singleton
export const NavigationStore = new NavigationStoreSingleton();

// React hooks
export function useCurrentScreen(): string | undefined {
    const [screen, setScreen] = useState<string | undefined>(() => NavigationStore.getVisibleScreen());

    useEffect(() => {
        const subscription = NavigationStore.currentScreen$.subscribe(setScreen);
        return () => subscription.unsubscribe();
    }, []);

    return screen;
}
