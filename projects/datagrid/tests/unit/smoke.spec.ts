import { GRIDWISE_VERSION } from '../../src/public-api';

it('exposes the package version', () => {
  expect(GRIDWISE_VERSION).toBe('0.1.0');
});
