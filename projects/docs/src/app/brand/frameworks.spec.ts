import { CURRENT_FRAMEWORK, FRAMEWORKS, OTHER_FRAMEWORKS, frameworkCount, listNames } from './frameworks';

describe('frameworks', () => {
  it('lists React, Vue, Angular, Svelte and Solid with their packages, docs and repos; this site is Angular', () => {
    expect(FRAMEWORKS.map((f) => [f.id, f.pkg, f.docs, f.repo])).toEqual([
      ['react', '@gridwise/react', 'https://normanaranez.github.io/react-gridwise/', 'https://github.com/normanaranez/react-gridwise'],
      ['vue', '@gridwise/vue', 'https://normanaranez.github.io/vue-gridwise/', 'https://github.com/normanaranez/vue-gridwise'],
      ['angular', '@gridwise/angular', 'https://normanaranez.github.io/angular-gridwise/', 'https://github.com/normanaranez/angular-gridwise'],
      ['svelte', '@gridwise/svelte', 'https://normanaranez.github.io/svelte-gridwise/', 'https://github.com/normanaranez/svelte-gridwise'],
      ['solid', '@gridwise/solid', 'https://normanaranez.github.io/solid-gridwise/', 'https://github.com/normanaranez/solid-gridwise'],
    ]);
    expect(CURRENT_FRAMEWORK).toBe('angular');
    expect(OTHER_FRAMEWORKS.map((f) => f.id)).toEqual(['react', 'vue', 'svelte', 'solid']);
  });

  it('names the frameworks in prose', () => {
    expect(frameworkCount).toBe('five');
    expect(listNames(FRAMEWORKS)).toBe('React, Vue, Angular, Svelte and Solid');
    expect(listNames(OTHER_FRAMEWORKS)).toBe('React, Vue, Svelte and Solid');
  });
});
