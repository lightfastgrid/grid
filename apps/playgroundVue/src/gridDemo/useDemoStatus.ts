import { type Ref, ref } from "vue";

/** Compact application-owned status text. Empty until an action needs feedback. */
export function useDemoStatus(): {
  status: Ref<string>;
  announce: (message: string) => void;
} {
  const status = ref("");
  const announce = (message: string) => {
    status.value = message;
  };
  return { status, announce };
}
