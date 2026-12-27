import type { ColumnFilterValue, DateFilterValue, FilterJoin, NumberFilterValue, SetFilterValue, TextFilterValue } from '@gridwise/core';

/** A text, number or date filter. Split, one of its conditions as a filter of its own. */
export type ConditionFilter = Exclude<ColumnFilterValue, SetFilterValue>;

/** Each condition of a filter as a filter of its own, in order. */
export function splitConditions(filter: ConditionFilter): ConditionFilter[] {
  const first = { ...filter };
  delete first.join;
  delete first.more;
  return [first, ...(filter.more ?? []).map((condition) => ({ ...condition, kind: filter.kind }))] as ConditionFilter[];
}

/** The opposite of `splitConditions`: one filter with every condition. */
export function joinConditions([first, ...rest]: ConditionFilter[], join: FilterJoin): ConditionFilter | undefined {
  if (!first || rest.length === 0) return first;
  const more = rest.map((filter) => {
    const condition: Partial<ConditionFilter> = { ...filter };
    delete condition.kind;
    return condition;
  });
  return { ...first, join, more } as TextFilterValue | NumberFilterValue | DateFilterValue;
}
