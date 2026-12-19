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
});
