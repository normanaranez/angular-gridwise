import { effect, untracked } from '@angular/core';
import { warnOnce } from '@gridwise/core';

/** Logs `message` once per page load while `condition` holds, in development only. */
export function injectWarnOnce(condition: () => boolean, message: () => string): void {
  effect(() => {
    const text = message();
    if (condition()) untracked(() => warnOnce(text));
  });
}
