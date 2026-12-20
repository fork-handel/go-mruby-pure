jest.mock('@/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';
import {isLivePhoto, isMotionPhoto, videoOffset} from '@/api/rest/motionPhoto';
import {spacesPath} from '@/api/rest/webdav';

import type ClientBase from '@/api/base';
import type {ClientMotionPhotoMix} from '@/api/rest/motionPhoto';
import type {Resource} from '@/api/rest/webdav';

describe('ClientMotionPhoto', () => {
    let client: ClientMotionPhotoMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
    });

    test('motionPhotoVideoBytes', async () => {
        const fetchMock = jest.fn();
        globalThis.fetch = fetchMock as unknown as typeof fetch;
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/photo.jpg'));
        const expectedOptions = {
            method: 'GET',
            headers: {...client.getRequestHeaders('get'), Range: 'bytes=70-'},
        };
        fetchMock.mockResolvedValueOnce({status: 200, arrayBuffer: async () => new ArrayBuffer(100)});

        const resource = {
            size: 100,
            path: '/photo.jpg',
            motionPhoto: {videoSize: 30},
        } as unknown as Resource;

        const bytes = await client.motionPhotoVideoBytes('d1', resource);

        expect(fetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(bytes.byteLength).toBe(30);
    });

    it('should keep motionPhotoVideoBytes helpers detecting motion and live photos', () => {
        expect(isMotionPhoto({motionPhoto: {videoSize: 10}, size: 100} as any)).toBe(true);
        expect(isLivePhoto({livePhoto: {contentId: 'c1'}, mime: 'image/jpeg'} as any)).toBe(true);
        expect(videoOffset({size: 100, motionPhoto: {videoSize: 30}} as any)).toBe(70);
    });
});
