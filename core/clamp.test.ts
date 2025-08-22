import { clamp } from './clamp';

describe('clamp', () => {
    it('returns n when n is within [lo, hi]', () => {
        expect(clamp(5, 1, 10)).toBe(5);
    });

    it('returns lo when n < lo', () => {
        expect(clamp(-3, 0, 7)).toBe(0);
    });

    it('returns hi when n > hi', () => {
        expect(clamp(15, 0, 10)).toBe(10);
    });

    it('returns lo when n === lo', () => {
        expect(clamp(2, 2, 8)).toBe(2);
    });

    it('returns hi when n === hi', () => {
        expect(clamp(8, 2, 8)).toBe(8);
    });
});