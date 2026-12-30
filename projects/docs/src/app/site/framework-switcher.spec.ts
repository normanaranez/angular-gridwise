import { Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { FrameworkSwitcher } from './framework-switcher';

@Component({ selector: 'gw-blank', template: `<h1>Page</h1>` })
class Blank {}

async function setup(url = '/features/sorting') {
  const r = await render(`<gw-framework-switcher /><p>Outside</p>`, {
    imports: [FrameworkSwitcher],
    providers: [provideRouter([{ path: '**', component: Blank }])],
    initialRoute: url,
  });
  const nav = screen.getByRole('navigation', { name: 'Framework' });
  return { ...r, nav, button: within(nav).getByRole('button', { name: /Angular/ }) };
}

describe('FrameworkSwitcher', () => {
  it('is one closed button showing this site’s framework', async () => {
    const { nav, button } = await setup();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(within(nav).queryAllByRole('link')).toHaveLength(0);
  });

  it('lists every framework, linking to the same page in its docs', async () => {
    const { fixture, nav, button } = await setup();
    // Testing Library's initialRoute would encode the '#'.
    await TestBed.inject(Router).navigateByUrl('/features/sorting#multi');
    fireEvent.click(button);
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    // Name and package are stacked spans, so the text runs together.
    expect(within(nav).getAllByRole('link').map((a) => a.textContent?.replace(/\s+/g, '').trim())).toEqual([
      'React@gridwise/react',
      'Vue@gridwise/vue',
      'Angular@gridwise/angular',
      'Svelte@gridwise/svelte',
      'Solid@gridwise/solid',
    ]);
    expect(within(nav).getByRole('link', { name: /React/ }).getAttribute('href')).toBe('https://normanaranez.github.io/react-gridwise/features/sorting#multi');
    expect(within(nav).getByRole('link', { name: /Svelte/ }).getAttribute('href')).toBe('https://normanaranez.github.io/svelte-gridwise/features/sorting#multi');
    expect(within(nav).getByRole('link', { name: /Angular/ }).getAttribute('aria-current')).toBe('page');
    expect(button.getAttribute('aria-controls')).toBe(within(nav).getByRole('list').parentElement?.id);
  });

  it('Escape closes the list and focuses the button', async () => {
    const { fixture, nav, button } = await setup();
    fireEvent.click(button);
    await fixture.whenStable();
    fireEvent.keyDown(within(nav).getByRole('link', { name: /Vue/ }), { key: 'Escape' });
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button).toHaveFocus();
  });

  it('closes on a pointer down outside and on navigation', async () => {
    const { fixture, button } = await setup();
    fireEvent.click(button);
    await fixture.whenStable();
    fireEvent.pointerDown(screen.getByText('Outside'));
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(button);
    await fixture.whenStable();
    await TestBed.inject(Router).navigateByUrl('/features/tree-data');
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    await fixture.whenStable();
    expect(screen.getByRole('link', { name: /Vue/ }).getAttribute('href')).toBe('https://normanaranez.github.io/vue-gridwise/features/tree-data');
  });
});
