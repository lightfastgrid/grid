import type {
  ColumnDef,
  ColumnFilterModel,
  ColumnFilterOperator,
  ColumnFilterType,
  FilterModel,
  RowData,
  SortDirection,
  SortModel,
} from '@lightfastgrid/core';

export interface ToolbarColumn {
  field: string;
  label: string;
  visible: boolean;
  pinned: 'left' | 'right' | false;
  pinnable: boolean;
}

export interface ToolbarFilterColumn {
  field: string;
  label: string;
  type: ColumnFilterType;
  defaultOperator: ColumnFilterOperator;
  selectOptions: string[];
}

export function readFilterSelectOptions(floatingFilter: unknown): string[] {
  if (!floatingFilter || typeof floatingFilter !== 'object') return [];
  const options = (floatingFilter as { options?: unknown }).options;
  if (!Array.isArray(options)) return [];
  return options.flatMap((option) => {
    if (typeof option === 'string') return [option];
    if (option && typeof option === 'object' && 'value' in option) {
      return [String((option as { value: unknown }).value)];
    }
    return [];
  });
}

export function buildSelectionFilter(
  type: ColumnFilterType,
  values: readonly string[],
): ColumnFilterModel | null {
  if (values.length === 0) return null;
  return {
    type,
    operator: 'and',
    conditions: [],
    selection: { operator: 'in', values: [...values] },
  };
}

export function createToolbarRow(seed: number): RowData {
  const id = `demo-${seed.toString(36)}`;
  const name = `New Customer ${seed.toString(36).slice(-4).toUpperCase()}`;
  return {
    id,
    name,
    nameText: name,
    email: `${id}@example.com`,
    emailText: `${id}@example.com`,
    status: 'Pending',
    country: 'Ireland',
    bankBalance: 0,
    bankBalanceFormatted: '$0',
    bankBalanceText: '0',
    createdAt: new Date(seed).toISOString().slice(0, 10),
    progressPct: 0,
    progressText: '0',
    rating: 0,
    ratingText: '0',
  };
}

export function listToolbarColumns(
  columns: readonly ColumnDef[],
  visibility: readonly { field: string; visible: boolean }[],
  pinning: readonly { field: string; pinned: 'left' | 'right' | false }[],
): ToolbarColumn[] {
  const visibleByField = new Map(visibility.map((item) => [item.field, item.visible]));
  const pinnedByField = new Map(pinning.map((item) => [item.field, item.pinned]));
  return columns
    .filter((column) => !column.internal)
    .map((column) => ({
      field: column.field,
      label: column.headerName?.trim() || column.field,
      visible: visibleByField.get(column.field) ?? column.visible !== false,
      pinned: pinnedByField.get(column.field) ?? column.pinned ?? false,
      pinnable: column.pinnable !== false,
    }));
}

export function filterToolbarColumns(
  columns: readonly ToolbarColumn[],
  query: string,
): ToolbarColumn[] {
  const value = query.trim().toLowerCase();
  if (!value) return [...columns];
  return columns.filter(
    (column) =>
      column.field.toLowerCase().includes(value) ||
      column.label.toLowerCase().includes(value),
  );
}

export function moveSortEntry(
  model: SortModel,
  from: number,
  to: number,
): SortModel {
  if (from === to || from < 0 || to < 0 || from >= model.length || to >= model.length) {
    return model;
  }
  const next = model.map((entry) => ({ ...entry }));
  const [entry] = next.splice(from, 1);
  if (!entry) return model;
  next.splice(to, 0, entry);
  return next;
}

export function replaceSortEntry(
  model: SortModel,
  index: number,
  patch: { field?: string; sort?: SortDirection },
): SortModel {
  return model.map((entry, entryIndex) =>
    entryIndex === index ? { ...entry, ...patch } : { ...entry },
  );
}

export function removeSortEntry(model: SortModel, index: number): SortModel {
  return model.filter((_, entryIndex) => entryIndex !== index);
}

export function filterCount(model: FilterModel): number {
  return Object.keys(model).length;
}

export function operatorsForType(type: ColumnFilterType): ColumnFilterOperator[] {
  if (type === 'number') return ['equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'isNull', 'isNotNull'];
  if (type === 'date') return ['equals', 'notEquals', 'before', 'after', 'isNull', 'isNotNull'];
  if (type === 'boolean') return ['equals', 'notEquals', 'isNull', 'isNotNull'];
  return ['equals', 'notEquals', 'contains', 'notContains', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty'];
}

export function operatorNeedsValue(operator: ColumnFilterOperator): boolean {
  return !['isEmpty', 'isNotEmpty', 'isNull', 'isNotNull'].includes(operator);
}

export function buildToolbarFilter(
  type: ColumnFilterType,
  operator: ColumnFilterOperator,
  value: string,
): ColumnFilterModel | null {
  if (!operatorNeedsValue(operator)) {
    return { type, operator: 'and', conditions: [{ operator }] };
  }
  if (type === 'number') {
    if (!value.trim() || Number.isNaN(Number(value))) return null;
    return { type, operator: 'and', conditions: [{ operator, value: Number(value) }] };
  }
  if (type === 'boolean') {
    if (value !== 'true' && value !== 'false') return null;
    return { type, operator: 'and', conditions: [{ operator, value: value === 'true' }] };
  }
  if (!value.trim()) return null;
  return { type, operator: 'and', conditions: [{ operator, value }] };
}

export function firstFilterValue(model: ColumnFilterModel): string {
  const value = model.conditions[0]?.value;
  return value === undefined || value === null || Array.isArray(value) ? '' : String(value);
}
