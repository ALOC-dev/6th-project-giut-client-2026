import { placeNewShowcaseItem } from '../showcaseOrder';

describe('placeNewShowcaseItem', () => {
  it('puts the new item right below the representative', () => {
    expect(placeNewShowcaseItem([1, 2, 3], 1, 9)).toEqual([1, 9, 2, 3]);
  });

  it('puts the new item first when there is no representative, like the server', () => {
    expect(placeNewShowcaseItem([1, 2, 3], null, 9)).toEqual([9, 1, 2, 3]);
  });

  it('puts the new item first when the representative is not public', () => {
    expect(placeNewShowcaseItem([1, 2], 5, 9)).toEqual([9, 1, 2]);
  });

  it('pushes the last item out when six are already public', () => {
    expect(placeNewShowcaseItem([1, 2, 3, 4, 5, 6], 1, 9)).toEqual([1, 9, 2, 3, 4, 5]);
  });

  it('never pushes the representative out, even when it is last', () => {
    expect(placeNewShowcaseItem([1, 2, 3, 4, 5, 6], 6, 9)).toEqual([1, 2, 3, 4, 6, 9]);
  });

  it('works with an empty showcase', () => {
    expect(placeNewShowcaseItem([], null, 9)).toEqual([9]);
  });
});
