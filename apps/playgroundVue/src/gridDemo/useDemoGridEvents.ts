import type {
  LightFastGridFilterChangedEvent,
  LightFastGridSortChangedEvent,
} from "@lightfastgrid/core";
import { ref } from "vue";

export function useDemoGridEvents(): {
  onFilterChanged: (event: LightFastGridFilterChangedEvent) => void;
  onSortChanged: (event: LightFastGridSortChangedEvent) => void;
  activeFilterCount: ReturnType<typeof ref<number>>;
  activeSortCount: ReturnType<typeof ref<number>>;
} {
  const activeFilterCount = ref(0);
  const activeSortCount = ref(0);
  return {
    onFilterChanged: (event) => {
      activeFilterCount.value = event.activeFilterCount;
    },
    onSortChanged: (event) => {
      activeSortCount.value = event.sortModel.length;
    },
    activeFilterCount,
    activeSortCount,
  };
}
