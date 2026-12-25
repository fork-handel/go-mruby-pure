const mockNetInfoListeners = new Set<(state: {isConnected: boolean | null}) => void>();

jest.mock('@react-native-community/netinfo', () => ({
    __esModule: true,
    default: {
        addEventListener: jest.fn((callback: (state: {isConnected: boolean | null}) => void) => {
            mockNetInfoListeners.add(callback);
            return () => mockNetInfoListeners.delete(callback);
        }),
    },
}));
jest.mock('@plaatfm/core/managers/network_manager', () => ({
    __esModule: true,
    default: {getClient: jest.fn(), openStream: jest.fn()},
}));
jest.mock('@plaatfm/core/utils/credentials', () => ({getServerCredentials: jest.fn()}));
jest.mock('@plaatfm/core/auth/token_refresh', () => ({
    onRefreshFailed: jest.fn(),
    refreshServerToken: jest.fn(),
}));

import {parseSseBuffer, subscribeToServerEvents} from '@plaatfm/core/client/rest/sse';
import {advanceTimers, disableFakeTimers, enableFakeTimers} from '@test/timer_helpers';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';

describe('parseSseBuffer', () => {
    it('parses a typed event with JSON data', () => {
        const {events, rest} = parseSseBuffer('event: space-created\ndata: {"id":"s1"}\n\n');

        expect(events).toEqual([{type: 'space-created', data: {id: 's1'}, id: undefined}]);
        expect(rest).toBe('');
    });

    it('defaults the type to message and joins multi-line data', () => {
        const {events} = parseSseBuffer('data: first\ndata: second\n\n');

        expect(events).toEqual([{type: 'message', data: 'first\nsecond', id: undefined}]);
    });

    it('keeps the event id and the server retry hint', () => {
        const {events, retry} = parseSseBuffer('id: 42\nretry: 5000\ndata: ok\n\n');

        expect(events[0].id).toBe('42');
        expect(retry).toBe(5000);
    });

    it('ignores comments and empty events, and leaves the partial tail', () => {
        const {events, rest} = parseSseBuffer(': keep-alive\n\nevent: no-data\n\ndata: partial');

        expect(events).toEqual([]);
        expect(rest).toBe('data: partial');
    });

    it('reports sawComment only when a comment frame was consumed', () => {
        expect(parseSseBuffer(':keepalive\n\n').sawComment).toBe(true);
        expect(parseSseBuffer('data: ok\n\n').sawComment).toBe(false);
    });
});

describe('subscribeToServerEvents resilience', () => {
    const serverUrl = 'https://example.com';
    let unsubscribe: (() => void) | undefined;

    const flush = async () => {
        for (let i = 0; i < 25; i++) {
            await Promise.resolve();
        }
    };

    function streamResponse(chunks: string[]) {
        const encoder = new TextEncoder();
        let index = 0;
        const reader = {
            read: jest.fn(async (): Promise<{done: boolean; value?: Uint8Array}> => {
                if (index < chunks.length) {
                    return {done: false, value: encoder.encode(chunks[index++])};
                }
                // Silent stream: never resolves again.
                return new Promise<never>(() => {});
            }),
        };
        return {status: 200, ok: true, body: {getReader: () => reader}};
    }

    beforeEach(() => {
        enableFakeTimers();
        jest.spyOn(Math, 'random').mockReturnValue(0);
        mockNetInfoListeners.clear();
        (NetworkManager.getClient as jest.Mock).mockReturnValue({
            getBaseUrl: () => serverUrl,
            getRequestHeaders: () => ({}),
            setClientCredentials: jest.fn(),
        });
        (getServerCredentials as jest.Mock).mockResolvedValue(null);
    });

    afterEach(() => {
        unsubscribe?.();
        unsubscribe = undefined;
        disableFakeTimers();
        jest.restoreAllMocks();
    });

    it('watchdog reconnects a stream that goes silent after keepalives', async () => {
        const fetchMock = jest.fn(async () => streamResponse([':keepalive\n\n']));
        (NetworkManager.openStream as jest.Mock).mockImplementation(fetchMock);

        unsubscribe = subscribeToServerEvents(serverUrl, jest.fn());
        await flush();
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await advanceTimers(90_000);
        await flush();
        await advanceTimers(1_000);
        await flush();

        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('does not trip the watchdog on a silent stream that never sent keepalives', async () => {
        const fetchMock = jest.fn(async () => streamResponse(['event: folder-created\ndata: {}\n\n']));
        (NetworkManager.openStream as jest.Mock).mockImplementation(fetchMock);

        unsubscribe = subscribeToServerEvents(serverUrl, jest.fn());
        await flush();
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await advanceTimers(600_000);
        await flush();

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('connectivity returning interrupts the backoff sleep and reconnects immediately', async () => {
        const fetchMock = jest
            .fn()
            .mockRejectedValueOnce(new Error('network down'))
            .mockImplementation(async () => streamResponse([]));
        (NetworkManager.openStream as jest.Mock).mockImplementation(fetchMock);

        unsubscribe = subscribeToServerEvents(serverUrl, jest.fn());
        await flush();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(mockNetInfoListeners.size).toBe(1);

        // Backoff (1s) has not elapsed, but the network is back.
        mockNetInfoListeners.forEach((callback) => callback({isConnected: true}));
        await flush();

        expect(fetchMock).toHaveBeenCalledTimes(2);

        unsubscribe();
        unsubscribe = undefined;
        expect(mockNetInfoListeners.size).toBe(0);
    });
});
