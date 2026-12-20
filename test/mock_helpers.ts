// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/**
 * Get the last call made to a Jest mock function.
 * @param mock - The Jest mock function
 * @returns The arguments array from the last call
 */
// Parameter widened from Mattermost's jest.Mock<T, U, V>: this project's
// @types/jest makes jest.mocked(fn) a MockedFunctionDeep, which is not
// assignable to jest.Mock<...>. The {mock: {calls}} shape is all we read.
export function getLastCall<U extends unknown[]>(mock: {mock: {calls: U[]}}): U {
    const allCalls = mock.mock.calls;
    return allCalls[allCalls.length - 1];
}

/**
 * Get the first call made to a Jest mock function. Counterpart to
 * Mattermost's getLastCall: several suites assert on the first (only)
 * invocation's arguments, e.g. the init factory handed to fetchDavWithRefresh.
 */
export function getFirstCall<U extends unknown[]>(mock: {mock: {calls: U[]}}): U {
    return mock.mock.calls[0];
}

/**
 * Get the last call made to a Jest mock function for a specific button ID.
 * Useful for testing navigation button handlers where the first argument is the button ID.
 * @param mock - The Jest mock function
 * @param buttonId - The button ID to filter by
 * @returns The arguments array from the last call matching the button ID
 */
export function getLastCallForButton<U extends unknown[]>(mock: {mock: {calls: U[]}}, buttonId: string): U {
    const allCalls = mock.mock.calls;
    const buttonCalls = allCalls.filter((call) => call[0] === buttonId);
    return buttonCalls[buttonCalls.length - 1];
}
