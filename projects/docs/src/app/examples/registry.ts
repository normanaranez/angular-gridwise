import { Type } from '@angular/core';

/** Live examples by name, as used in pages: `<gw-example name="Hello"></gw-example>`. Loaded on demand. */
export const EXAMPLES: Record<string, () => Promise<Type<unknown>>> = {
  Hello: () => import('./hello').then((m) => m.Hello),
};
