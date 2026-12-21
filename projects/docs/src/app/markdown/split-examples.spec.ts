import { splitExamples } from './split-examples';

describe('splitExamples', () => {
  it('returns one markdown chunk when there are no markers', () => {
    expect(splitExamples('# Title\n\nText')).toEqual([{ kind: 'md', text: '# Title\n\nText' }]);
  });

  it('splits around an example marker', () => {
    expect(splitExamples('a\n<gw-example name="Basic"></gw-example>\nb')).toEqual([
      { kind: 'md', text: 'a\n' },
      { kind: 'example', name: 'Basic' },
      { kind: 'md', text: '\nb' },
    ]);
  });

  it('ignores markers inside fenced code', () => {
    const md = 'a\n```html\n<gw-example name="Basic"></gw-example>\n```\nb';
    expect(splitExamples(md)).toEqual([{ kind: 'md', text: md }]);
  });

  it('drops empty markdown chunks between adjacent examples', () => {
    expect(splitExamples('<gw-example name="A"></gw-example><gw-example name="B"></gw-example>')).toEqual([
      { kind: 'example', name: 'A' },
      { kind: 'example', name: 'B' },
    ]);
  });

  it('carries a marker title, as React\'s <Example title>', () => {
    expect(splitExamples('<gw-example name="Virtualization" title="100,000 rows × 49 columns"></gw-example>')).toEqual([
      { kind: 'example', name: 'Virtualization', title: '100,000 rows × 49 columns' },
    ]);
  });

  it('splits around a props-table marker, with only and exclude lists', () => {
    expect(splitExamples('a\n<gw-props-table of="SidebarOptions" only="columns, views" exclude="tabs"></gw-props-table>')).toEqual([
      { kind: 'md', text: 'a\n' },
      { kind: 'props', of: 'SidebarOptions', only: ['columns', 'views'], exclude: ['tabs'] },
    ]);
  });

  it('reads attributes in any order', () => {
    expect(splitExamples('<gw-example title="Two words" name="Basic"></gw-example>')).toEqual([
      { kind: 'example', name: 'Basic', title: 'Two words' },
    ]);
  });

  it('turns a marker it cannot read into an error chunk instead of dropping it', () => {
    expect(splitExamples("<gw-example name='Basic' />")).toEqual([{ kind: 'error', text: "<gw-example name='Basic' />" }]);
  });
  it('splits around an install-tabs marker, React\'s <InstallTabs />', () => {
    expect(splitExamples('# Install\n<gw-install-tabs></gw-install-tabs>\nMore')).toEqual([
      { kind: 'md', text: '# Install\n' },
      { kind: 'install' },
      { kind: 'md', text: '\nMore' },
    ]);
  });
  it('splits around an other-frameworks marker, React\'s <OtherFrameworks />', () => {
    expect(splitExamples('Intro\n\n<gw-other-frameworks></gw-other-frameworks>\n\nMore')).toEqual([
      { kind: 'md', text: 'Intro\n\n' },
      { kind: 'other-frameworks' },
      { kind: 'md', text: '\n\nMore' },
    ]);
  });
});
