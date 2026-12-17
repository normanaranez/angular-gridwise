// What the grid relies on from @tanstack/angular-hotkeys (React: @tanstack/react-hotkeys in useGridHotkeys.ts).
import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { formatForDisplay, injectHotkeys, type InjectHotkeyDefinition } from '@tanstack/angular-hotkeys';

const calls: { name: string; target: EventTarget | null }[] = [];

function binding(name: string, hotkey: string, target: () => ElementRef<HTMLElement> | undefined): InjectHotkeyDefinition {
  return {
    hotkey: hotkey as InjectHotkeyDefinition['hotkey'],
    callback: (event: KeyboardEvent) => calls.push({ name, target: event.target }),
    // Same options as React's useGridHotkeys.
    options: { target: target() ?? null, ignoreInputs: true, preventDefault: false },
  } as InjectHotkeyDefinition;
}

@Component({
  selector: 'gw-hotkeys-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #a tabindex="0" data-testid="a"><input data-testid="a-input" /></div>
    <div #b tabindex="0" data-testid="b"></div>
  `,
})
class HotkeysHost {
  readonly a = viewChild.required<ElementRef<HTMLElement>>('a');
  readonly b = viewChild.required<ElementRef<HTMLElement>>('b');
  constructor() {
    injectHotkeys(() => [
      binding('undo', 'Mod+Z', () => this.a()),
      binding('help', 'Shift+/', () => this.a()),
      binding('b-undo', 'Mod+Z', () => this.b()),
    ]);
  }
}

async function setup() {
  calls.length = 0;
  const fixture = TestBed.createComponent(HotkeysHost);
  await fixture.whenStable();
  const el = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement;
  const press = (id: string, init: KeyboardEventInit) =>
    el(id).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  return { fixture, el, press };
}

describe('angular-hotkeys contract', () => {
  it('fires Mod+Z on its element target', async () => {
    const { press } = await setup();
    press('a', { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['undo']);
  });

  it('matches modifiers exactly: Ctrl+Meta+Z does not fire Mod+Z', async () => {
    const { press } = await setup();
    press('a', { key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: true });
    expect(calls).toEqual([]);
  });

  it('ignores keys typed into an input inside the target', async () => {
    const { press } = await setup();
    press('a-input', { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls).toEqual([]);
  });

  it('keeps each binding scoped to its own element', async () => {
    const { press } = await setup();
    press('b', { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['b-undo']);
  });

  it('passes the event target to the handler', async () => {
    const { press, el } = await setup();
    press('a', { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls[0].target).toBe(el('a'));
  });

  it('fires Shift+/ (the shortcuts dialog)', async () => {
    const { press } = await setup();
    press('a', { key: '?', code: 'Slash', shiftKey: true });
    expect(calls.map((c) => c.name)).toEqual(['help']);
  });

  it('unregisters when the component is destroyed', async () => {
    const { press, fixture, el } = await setup();
    const a = el('a');
    fixture.destroy();
    document.body.appendChild(a);
    a.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'z', code: 'KeyZ', ctrlKey: true }));
    a.remove();
    void press;
    expect(calls).toEqual([]);
  });

  it('still fires on a moved element while the component lives (control for the destroy test)', async () => {
    const { el } = await setup();
    const a = el('a');
    document.body.appendChild(a);
    a.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'z', code: 'KeyZ', ctrlKey: true }));
    a.remove();
    expect(calls.map((c) => c.name)).toEqual(['undo']);
  });

  it('formats shortcuts exactly like @tanstack/react-hotkeys', () => {
    expect(formatForDisplay('Mod+Z', { platform: 'mac' })).toBe('⌘ Z');
    expect(formatForDisplay('Mod+Z', { platform: 'windows' })).toBe('Ctrl+Z');
    // `Shift+/` fires at runtime but isn't in the typed hotkey union; React casts it the same way.
    expect(formatForDisplay('Shift+/' as Parameters<typeof formatForDisplay>[0], { platform: 'linux' })).toBe('Shift+/');
  });
});
