import type { CsvExportParams, CsvLineEnding } from '@lightfastgrid/core';

export type ExportScope = 'allRows' | 'allColumns' | 'visibleColumns';
export interface ExportOptions {
  scope: ExportScope;
  includeColumnHeaders: boolean;
  includeRowNumbers: boolean;
  includeUtilityColumns: boolean;
  useValueFormatter: boolean;
  delimiter: ',' | ';' | '|' | '\t';
  utf8Bom: boolean;
  lineEnding: CsvLineEnding;
  output: 'download' | 'copy';
  fileName: string;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  scope: 'visibleColumns',
  includeColumnHeaders: true,
  includeRowNumbers: true,
  includeUtilityColumns: true,
  useValueFormatter: true,
  delimiter: ',',
  utf8Bom: true,
  lineEnding: '\r\n',
  output: 'download',
  fileName: 'lightfastgrid-export.csv',
};

export interface ExportColumn {
  field: string;
  visible: boolean;
}

export function buildExportParams(options: ExportOptions, columns: readonly ExportColumn[]): CsvExportParams {
  const fields = columns
    .filter((column) => options.scope === 'allColumns' || column.visible)
    .map((column) => column.field)
    .filter((field) => options.includeRowNumbers || field !== '__rowNumber');
  const name = options.fileName.trim() || DEFAULT_EXPORT_OPTIONS.fileName;
  return {
    fileName: name.toLowerCase().endsWith('.csv') ? name : `${name}.csv`,
    rows: { mode: options.scope === 'allRows' ? 'all' : 'filteredAndSorted' },
    columns: { mode: 'fields', fields },
    includeColumnHeaders: options.includeColumnHeaders,
    includeRowNumbers: false,
    includeUtilityColumns: options.includeUtilityColumns,
    useValueFormatter: options.useValueFormatter,
    delimiter: options.delimiter,
    utf8Bom: options.utf8Bom,
    lineEnding: options.lineEnding,
  };
}
