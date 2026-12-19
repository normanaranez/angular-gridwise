import type { ColumnFilterValue } from './filterFns';
import type { GridLocale } from '../i18n/locales/en';

export function describeFilter(v: ColumnFilterValue, t: GridLocale): string {
  switch (v.kind) {
    case 'text': {
      const ops = { contains: t.filterContains, notContains: t.filterNotContains, equals: t.filterEquals, startsWith: t.filterStartsWith, endsWith: t.filterEndsWith, blank: t.filterBlank, notBlank: t.filterNotBlank };
      return v.op === 'blank' || v.op === 'notBlank' ? ops[v.op] : `${ops[v.op].toLowerCase()} “${v.value ?? ''}”`;
    }
    case 'number': {
      const sym = { equals: '=', notEquals: '≠', lessThan: '<', lessThanOrEqual: '≤', greaterThan: '>', greaterThanOrEqual: '≥' };
      const op = v.op;
      if (op === 'blank') return t.filterBlank;
      if (op === 'notBlank') return t.filterNotBlank;
      if (op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return `${sym[op as keyof typeof sym]} ${v.value ?? ''}`;
    }
    case 'date': {
      const ops = { on: t.filterOn, before: t.filterBefore, after: t.filterAfter, between: t.filterBetween, today: t.filterToday, last7Days: t.filterLast7Days, thisMonth: t.filterThisMonth, blank: t.filterBlank, notBlank: t.filterNotBlank };
      if (v.op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return v.value ? `${ops[v.op].toLowerCase()} ${v.value}` : ops[v.op];
    }
    case 'set':
      return v.values.length > 3 ? `${v.values.slice(0, 3).join(', ')} +${v.values.length - 3}` : v.values.join(', ');
  }
}

