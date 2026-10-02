import type {
  CsvExportCapability,
  CsvExportResult,
  CsvExportTask,
} from '@lightfastgrid/core';
import {
  LightFastGrid,
  type VueLightFastGridHandle,
  type VueLightFastGridProps,
} from '@lightfastgrid/vue';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? (<T>() => T extends B ? 1 : 2) extends (<T>() => T extends A ? 1 : 2)
      ? true
      : false
    : false;

const exactSignatures: [
  IsExact<
    VueLightFastGridHandle['exportDataAsCsv'],
    CsvExportCapability['exportDataAsCsv']
  >,
  IsExact<
    VueLightFastGridHandle['getDataAsCsv'],
    CsvExportCapability['getDataAsCsv']
  >,
] = [true, true];

const props: VueLightFastGridProps = {
  rows: [{ id: 'one', value: 'One' }],
  columns: [{ field: 'value' }],
  csvExport: { includeColumnHeaders: false },
};

void LightFastGrid;
void exactSignatures;
void props;

function consumeBuiltHandle(handle: VueLightFastGridHandle): {
  task: CsvExportTask;
  text: Promise<string>;
  result: Promise<CsvExportResult>;
} {
  const task = handle.exportDataAsCsv({ output: { type: 'text' } });
  const text = handle.getDataAsCsv({ rows: { mode: 'all' } });
  return { task, text, result: task.promise };
}

void consumeBuiltHandle;
