// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Helper functions to handle Jest timer issues with async code
// These are needed because Jest's fake timers don't play well with Promise-based code.
// The combination of fake timers for time advancement + real timers for nextTick
// allows us to properly test async timing behavior.

export const enableFakeTimers = () => {
    jest.useFakeTimers({doNotFake: ['nextTick']});
};

export const disableFakeTimers = () => {
    jest.useRealTimers();
};

export const advanceTimers = async (ms: number) => {
    jest.advanceTimersByTime(ms);
    await new Promise(process.nextTick);
};

// Extension of Mattermost's helper (which has no run-all equivalent):
// run every pending timer to exhaustion, yielding to promise continuations
// between timers so a timer whose rejection schedules the next retry
// (backoff) plays out fully, then flush a nextTick. This is the one place
// jest.runAllTimersAsync is called directly — in the helper, not in tests.
export const flushAllTimers = async () => {
    await jest.runAllTimersAsync();
    await new Promise(process.nextTick);
};
