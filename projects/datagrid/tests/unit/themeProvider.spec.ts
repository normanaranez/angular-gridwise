// Angular-only: React tests its DataGridThemeProvider only through <DataGrid>; the directive and DI provider are Angular's.
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DataGridThemeProvider, injectThemeContext, provideDataGridTheme } from '../../src/lib/theme/ThemeProvider';
import { themes } from '../../src/lib/theme/presets';

@Component({ selector: 'gw-theme-probe', template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Probe {
  readonly theme = injectThemeContext();
}

@Component({
  selector: 'gw-theme-host',
  imports: [DataGridThemeProvider, Probe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<gw-data-grid-theme [theme]="theme" colorMode="dark"><gw-theme-probe /></gw-data-grid-theme>`,
})
class Host {
  readonly theme = themes.material;
}

describe('DataGridThemeProvider', () => {
  it('a grid below the provider takes its theme', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const probe = fixture.debugElement.query((d) => d.componentInstance instanceof Probe).componentInstance as Probe;
    expect(probe.theme().theme).toBe(themes.material);
    expect(probe.theme().colorMode).toBe('dark');
    expect(probe.theme().density).toBeUndefined();
  });

  it('provideDataGridTheme sets the theme for the injector', () => {
    TestBed.configureTestingModule({ providers: [provideDataGridTheme({ theme: themes.antd, density: 'compact' })] });
    const ctx = TestBed.runInInjectionContext(() => injectThemeContext());
    expect(ctx()).toEqual({ theme: themes.antd, density: 'compact' });
  });

  it('without a provider the context is empty', () => {
    const ctx = TestBed.runInInjectionContext(() => injectThemeContext());
    expect(ctx()).toEqual({});
  });
});
