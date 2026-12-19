// The docs tests render real grids, so the library's jsdom patches must load (a side-effect import of them was
// tree-shaken away once: the library's package.json marks its files side-effect free).
describe('docs test setup', () => {
  it('loads the library jsdom patches', () => {
    expect(typeof globalThis.ResizeObserver).toBe('function');
    expect(document.createElement('div').clientWidth).toBe(1200);
  });
});
