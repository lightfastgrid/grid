import { createApp, h } from 'vue';

import { LightFastGrid } from '../../src/LightFastGrid';

createApp({
  setup() {
    return () =>
      h(LightFastGrid, {
        suppressRowVirtualization: true,
        suppressColumnVirtualization: true,
        height: 400,
        columns: [
          {
            field: 'name',
            headerName: 'Name',
            headerActions: [{ id: 'inspect', rendererKey: 'inspect' }],
          },
          {
            field: 'actions',
            cellKind: 'actions',
            actionsKey: 'row',
            actionTrigger: { icon: '⋯' },
          },
        ],
        rows: [{ id: 'r1', name: 'Alpha' }],
        getRowId: (row) => String(row.id),
        cellRenderers: {
          row: {
            kind: 'actions',
            mode: 'custom',
            render: () =>
              h(
                'button',
                { class: 'row-popup-cmd', type: 'button' },
                'Row command',
              ),
          },
        },
        headerRenderers: {
          inspect: {
            kind: 'header-action',
            mode: 'custom',
            render: () =>
              h(
                'button',
                { class: 'header-popup-cmd', type: 'button' },
                'Header command',
              ),
          },
        },
      });
  },
}).mount('#app');
