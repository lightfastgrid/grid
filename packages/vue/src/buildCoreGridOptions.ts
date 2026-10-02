import type {
  GridCreateOptions,
  GridHooks,
} from '@lightfastgrid/core';

import { adaptCellRenderers } from './adaptCellRenderers';
import { adaptCellShellOverlays } from './adaptCellShellOverlays';
import { adaptHeaderRenderers } from './adaptHeaderRenderers';
import { adaptOverlays } from './adaptOverlays';
import type { MountRenderer } from './createRendererLeaseOwner';
import type { VueLightFastGridProps } from './types';

export function buildCoreGridOptions(
  props: VueLightFastGridProps,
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
  } = props;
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
