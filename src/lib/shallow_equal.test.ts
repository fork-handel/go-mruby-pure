import {shallowEqual} from '@/lib/shallow_equal';

describe('shallowEqual', () => {
    it('compares primitives by value', () => {
        expect(shallowEqual(1, 1)).toBe(true);
        expect(shallowEqual('a', 'b')).toBe(false);
    });

    it('compares top-level fields, not identities', () => {
        expect(shallowEqual({open: true, panel: 'details'}, {open: true, panel: 'details'})).toBe(true);
        expect(shallowEqual({open: true, panel: 'details'}, {open: true, panel: 'files'})).toBe(false);
        expect(shallowEqual({open: true}, {open: true, extra: 1})).toBe(false);
    });

    it('treats a rebuilt array with the same entries as equal', () => {
        expect(shallowEqual(['a', 'b'], ['a', 'b'])).toBe(true);
        expect(shallowEqual(['a', 'b'], ['a'])).toBe(false);
        expect(shallowEqual([{id: 1}], [{id: 1}])).toBe(false);
    });

    it('handles null and undefined', () => {
        expect(shallowEqual(null, null)).toBe(true);
        expect(shallowEqual(null, {})).toBe(false);
    });
});
