import type { ApplicationRef, EnvironmentInjector } from '@angular/core';
import { createComponent } from '@angular/core';
import type { CellMenuOptions } from '@lightfastgrid/core';

import { logEvent } from '../../event-log/eventLogStore.ts';

import { GridDemoCellMenuPanelComponent } from './grid-demo-cell-menu-panel.component.ts';
import { ownMountedView } from './ownMountedView.ts';

/** Core owns the host and session; this bridge owns exactly one Angular view per open panel. */
export function createGridDemoCellMenu(
  application: ApplicationRef,
  injector: EnvironmentInjector,
  isLive: () => boolean,
): CellMenuOptions {
  return {
    enabled: true,
    trigger: 'contextmenu-and-button',
    placement: 'bottom-end',
    triggerButton: { icon: '⋮', ariaLabel: 'Open cell menu', className: 'grid-demo-cell-menu-trigger', placement: 'right-center' },
    getActions: (context) => [
      { id: 'copy-cell', label: 'Copy cell', icon: '⧉' },
      { id: 'copy-row', label: 'Copy row JSON', icon: '{}' },
      { id: 'log-cell', label: `Log ${context.field}`, icon: '⌕' },
    ],
    onAction: (context) => {
      if (!isLive()) return;
      switch (context.actionId) {
        case 'copy-cell':
          void navigator.clipboard.writeText(String(context.value ?? '')).catch((error: unknown) => {
            if (isLive()) logEvent({ source: 'cell-menu', summary: 'Clipboard error', payload: String(error) });
          });
          logEvent({ source: 'cell-menu', summary: `Copied cell · ${context.field}`, payload: { rowId: context.rowId, rowIndex: context.rowIndex, field: context.field, value: context.value } });
          break;
        case 'copy-row':
          void navigator.clipboard.writeText(JSON.stringify(context.row)).catch((error: unknown) => {
            if (isLive()) logEvent({ source: 'cell-menu', summary: 'Clipboard error', payload: String(error) });
          });
          logEvent({ source: 'cell-menu', summary: `Copied row · ${context.rowId}`, payload: { rowId: context.rowId, rowIndex: context.rowIndex } });
          break;
        case 'log-cell':
          logEvent({ source: 'cell-menu', summary: `Log ${context.field}`, payload: { rowId: context.rowId, rowIndex: context.rowIndex, field: context.field, value: context.value } });
          break;
      }
      context.close();
    },
    renderPanel: (host, context) => {
      if (!isLive()) return () => {};
      const ref = createComponent(GridDemoCellMenuPanelComponent, { environmentInjector: injector, hostElement: host });
      try {
        ref.setInput('context', context);
        return ownMountedView(
          ref.hostView,
          application,
          () => ref.changeDetectorRef.detectChanges(),
          () => ref.destroy(),
        );
      } catch (error) {
        if (!ref.hostView.destroyed) ref.destroy();
        throw error;
      }
    },
  };
}
