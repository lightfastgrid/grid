import type { GridCreateOptions, GridHooks } from '@lightfastgrid/core';

import { adaptCellRenderers } from '../renderers/adaptCellRenderers';
import { adaptCellShellOverlays } from '../renderers/adaptCellShellOverlays';
import { adaptHeaderRenderers } from '../renderers/adaptHeaderRenderers';
import { adaptOverlays } from '../renderers/adaptOverlays';
import type { MountRenderer } from '../renderers/createRendererLeaseOwner';
import type { AngularLightFastGridInputs } from '../types';

export function buildCoreGridOptions(
  inputs: AngularLightFastGridInputs,
  onBeforeCellEditCommit: GridHooks['onBeforeCellEditCommit'],
  mountRenderer: MountRenderer,
): GridCreateOptions {
  const {
    height,
    immutableRows,
    cellRenderers,
    headerRenderers,
    overlays,
    cellShellOverlays,
    onBeforeCellEditCommit: _hook,
    ...coreOptions
  } = inputs;
  void height;
  void immutableRows;
  void _hook;
  return {
    ...coreOptions,
    onBeforeCellEditCommit,
    ...(cellRenderers !== undefined
      ? {
          cellRenderers: adaptCellRenderers(cellRenderers, mountRenderer),
        }
      : {}),
    ...(headerRenderers !== undefined
      ? {
          headerRenderers: adaptHeaderRenderers(headerRenderers, mountRenderer),
        }
      : {}),
    ...(cellShellOverlays !== undefined
      ? {
          cellShellOverlays: adaptCellShellOverlays(
            cellShellOverlays,
            mountRenderer,
          ),
        }
      : {}),
    ...(overlays !== undefined
      ? {
          overlays: adaptOverlays(overlays, mountRenderer),
        }
      : {}),
  };
}
