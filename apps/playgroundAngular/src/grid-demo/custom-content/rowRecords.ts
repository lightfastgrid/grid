import type { RowData } from '@lightfastgrid/core';

export const EDIT_STATUSES = ['Active', 'Inactive', 'Pending', 'Suspended'] as const;
export const EDIT_COUNTRIES = [
  'Argentina', 'Belgium', 'Brazil', 'Colombia', 'France', 'Germany', 'Greece',
  'Iceland', 'Ireland', 'Italy', 'Luxembourg', 'Malta', 'Norway', 'Peru',
  'Portugal', 'Spain', 'Sweden', 'United Kingdom', 'Uruguay', 'Venezuela',
] as const;

export interface RowEditFields {
  name: string;
  email: string;
  status: string;
  country: string;
}
export interface RowDialogState {
  mode: 'view' | 'edit';
  rowId: string;
  row: RowData;
}

export function fieldsFromRow(row: RowData): RowEditFields {
  return {
    name: typeof row.name === 'string' ? row.name : '',
    email: typeof row.email === 'string' ? row.email : '',
    status: typeof row.status === 'string' ? row.status : 'Active',
    country: typeof row.country === 'string' ? row.country : 'Ireland',
  };
}

function avatarUrlFromName(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  return `https://api.dicebear.com/7.x/notionists/svg?seed=grid-${hash % 48}`;
}

export function updatedRow(row: RowData, fields: RowEditFields): RowData {
  return {
    ...row, ...fields, nameText: fields.name, emailText: fields.email,
    avatar: avatarUrlFromName(fields.name),
  };
}

let duplicateSequence = 0;
export function duplicateRow(row: RowData, rowId: string): RowData {
  const name = typeof row.name === 'string' ? `${row.name} (copy)` : `Copy of ${rowId}`;
  return {
    ...row,
    id: `${rowId}-copy-${Date.now().toString(36)}-${++duplicateSequence}`,
    name, nameText: name, avatar: avatarUrlFromName(name),
  };
}
