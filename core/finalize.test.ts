import { finalize } from './finalize';
import type { WeightSeg } from './types';

describe('finalize', () => {
    it('coalesces consecutive slack segments', () => {
        const segs: WeightSeg[] = [
            { id: 'a', weight: 10, slack: false },
            { id: 'b', weight: 2, slack: true },
            { id: 'c', weight: 3, slack: true },
            { id: 'd', weight: 5, slack: false },
        ];
        const out = finalize(segs, 20, 0);
        expect(out).toEqual([
            { id: 'a', weight: 10, slack: false },
            { id: 'b', weight: 5, slack: true },
            { id: 'd', weight: 5, slack: false },
        ]);
    });

    it('removes segments below minPx by merging', () => {
        const segs: WeightSeg[] = [
            { id: 'a', weight: 10, slack: false },
            { id: 'b', weight: 1, slack: true },
            { id: 'c', weight: 9, slack: false },
        ];
        const out = finalize(segs, 20, 5);
        expect(out).toEqual([
            { id: 'a', weight: 11, slack: false },
            { id: 'c', weight: 9, slack: false },
        ]);
    });

    it('throws if negative weight is present', () => {
        const segs: WeightSeg[] = [
            { id: 'a', weight: 10, slack: false },
            { id: 'b', weight: -2, slack: true },
        ];
        expect(() => finalize(segs, 20, 0)).toThrow('Invalid weight found.');
    });

    it('throws if consecutive slack segments remain', () => {
        const segs: WeightSeg[] = [
            { id: 'a', weight: 1, slack: true },
            { id: 'b', weight: 2, slack: true },
        ];
        expect(() => finalize(segs, 10, 0)).not.toThrow();
    });

    it('returns empty array if input is empty', () => {
        expect(finalize([], 10, 0)).toEqual([]);
    });
});