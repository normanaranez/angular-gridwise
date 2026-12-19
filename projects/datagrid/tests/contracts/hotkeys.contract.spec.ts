// What the grid relies on from @tanstack/angular-hotkeys (React: @tanstack/react-hotkeys in useGridHotkeys.ts).
import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { formatForDisplay, injectHotkeys, type InjectHotkeyDefinition } from '@tanstack/angular-hotkeys';

const calls: { name: string; target: EventTarget | null }[] = [];

function binding(
  name: string,
  hotkey: string,
  target: () => ElementRef<HTMLElement> | undefined,
  extra: Record<string, unknown> = {},
): InjectHotkeyDefinition {
  return {
    hotkey: hotkey as InjectHotkeyDefinition['hotkey'],
    callback: (event: KeyboardEvent) => calls.push({ name, target: event.target }),
    // Same options as React's useGridHotkeys.
    options: { target: target() ?? null, ignoreInputs: true, preventDefault: false, ...extra },
  } as InjectHotkeyDefinition;
}

@Component({
  selector: 'gw-hotkeys-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #a tabindex="0" data-testid="a"><input data-testid="a-input" /></div>
    <div #b tabindex="0" data-testid="b"></div>
    <!-- A grid nested in another grid's detail panel. -->
    <div #outer tabindex="0" data-testid="outer">
      <div #inner tabindex="0" data-testid="inner"><input data-testid="inner-input" /></div>
    </div>
    <div #c tabindex="0" data-testid="c"><input data-testid="c-input" /></div>
  `,
})
class HotkeysHost {
  readonly a = viewChild.required<ElementRef<HTMLElement>>('a');
  readonly b = viewChild.required<ElementRef<HTMLElement>>('b');
  readonly outer = viewChild.required<ElementRef<HTMLElement>>('outer');
  readonly inner = viewChild.required<ElementRef<HTMLElement>>('inner');
  readonly c = viewChild.required<ElementRef<HTMLElement>>('c');
  constructor() {
    injectHotkeys(() => [
      binding('undo', 'Mod+Z', () => this.a()),
      binding('help', 'Shift+/', () => this.a()),
      binding('b-undo', 'Mod+Z', () => this.b()),
      binding('outer-undo', 'Mod+Z', () => this.outer()),
      binding('inner-undo', 'Mod+Z', () => this.inner()),
      binding('outer-copy', 'Mod+K', () => this.outer(), { conflictBehavior: 'allow' }),
      binding('inner-copy', 'Mod+K', () => this.inner(), { conflictBehavior: 'allow' }),
      binding('outer-only', 'Mod+J', () => this.outer(), { conflictBehavior: 'allow' }),
      // React registers the same key twice on one grid (navigate + action) with conflictBehavior 'allow'.
      binding('c-first', 'Mod+Y', () => this.c(), { conflictBehavior: 'allow' }),
      binding('c-second', 'Mod+Y', () => this.c(), { conflictBehavior: 'allow' }),
      binding('c-dup-1', 'Mod+U', () => this.c()),
      binding('c-dup-2', 'Mod+U', () => this.c()),
      binding('c-disabled', 'Mod+X', () => this.c(), { enabled: false }),
      binding('c-in-inputs', 'Mod+B', () => this.c(), { ignoreInputs: false }),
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

  it('fires a binding with ignoreInputs: false from an input (control for the ignoreInputs test)', async () => {
    const { press } = await setup();
    press('c-input', { key: 'b', code: 'KeyB', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['c-in-inputs']);
  });

  // Navigation bindings use the default conflictBehavior; a nested grid's key reaches only the nested binding.
  it('fires only the nested element\'s binding for a key pressed in it (default conflictBehavior)', async () => {
    const { press } = await setup();
    press('inner', { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['inner-undo']);
  });

  it('fires only the nested element\'s binding for a key both bind (conflictBehavior allow)', async () => {
    const { press } = await setup();
    press('inner', { key: 'k', code: 'KeyK', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['inner-copy']);
  });

  // An element target covers its descendants, so a key the nested grid doesn't bind reaches the enclosing grid. This is
  // why React's useGridHotkeys ignores keys from inside its own detail panels (closest('[data-dg-detail]')); the Angular
  // port keeps that guard.
  it('hands the enclosing element a key the nested one does not bind', async () => {
    const { press, el } = await setup();
    press('inner', { key: 'j', code: 'KeyJ', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['outer-only']);
    expect(calls[0]!.target).toBe(el('inner'));
  });

  it('fires only the enclosing element\'s binding for a key pressed on it', async () => {
    const { press } = await setup();
    press('outer', { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['outer-undo']);
  });

  // Both registrations of a key on one target always fire; conflictBehavior only decides whether registering the second
  // logs a development warning ('warn', the default) or not ('allow', which React's action bindings use).
  it('fires every binding of the same key on one target', async () => {
    const { press } = await setup();
    press('c', { key: 'y', code: 'KeyY', ctrlKey: true });
    press('c', { key: 'u', code: 'KeyU', ctrlKey: true });
    expect(calls.map((c) => c.name)).toEqual(['c-first', 'c-second', 'c-dup-1', 'c-dup-2']);
  });

  it('warns about a duplicate key by default and stays silent with conflictBehavior allow', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup();
    const messages = warn.mock.calls.map((args) => String(args[0]));
    warn.mockRestore();
    expect(messages.filter((m) => /\+U'/.test(m))).toHaveLength(1);
    expect(messages.filter((m) => /\+Y'/.test(m))).toEqual([]);
  });

  it('never fires a binding with enabled: false', async () => {
    const { press } = await setup();
    press('c', { key: 'x', code: 'KeyX', ctrlKey: true });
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
    expect(calls[0]!.target).toBe(el('a'));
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
