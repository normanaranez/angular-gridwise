// Angular-only: React tests useWarnOnce only through the grid (e.g. ServerGrouping's "warns once").
import { signal } from '@angular/core';
import { resetWarnings } from '@gridwise/core';
import { injectWarnOnce } from '../../src/lib/core/warnOnce';
import { act, renderHook } from '../helpers/renderHook';

afterEach(() => {
  resetWarnings();
  vi.restoreAllMocks();
});

it('injectWarnOnce warns once, when the condition turns true', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const on = signal(false);
  renderHook(() => injectWarnOnce(on, () => '[test] message'));
  expect(warn).not.toHaveBeenCalled();
  act(() => on.set(true));
  act(() => on.set(false));
  act(() => on.set(true));
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith('[test] message');
});
