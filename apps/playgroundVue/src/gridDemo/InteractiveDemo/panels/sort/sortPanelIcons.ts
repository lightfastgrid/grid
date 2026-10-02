import { h, type VNode } from "vue";

type IconProps = {
  class?: string;
  className?: string;
};

function iconClass(props: IconProps): string | undefined {
  return props.class ?? props.className;
}

export function IconSortDrag(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 10,
      height: 14,
      viewBox: "0 0 10 14",
      fill: "currentColor",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("circle", { cx: "3", cy: "2", r: "1.15" }),
      h("circle", { cx: "7", cy: "2", r: "1.15" }),
      h("circle", { cx: "3", cy: "7", r: "1.15" }),
      h("circle", { cx: "7", cy: "7", r: "1.15" }),
      h("circle", { cx: "3", cy: "12", r: "1.15" }),
      h("circle", { cx: "7", cy: "12", r: "1.15" }),
    ],
  );
}

export function IconClearSort(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 1.75,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }),
      h("path", { d: "M3 3v5h5" }),
    ],
  );
}
