import { h, type VNode } from "vue";

type IconProps = {
  class?: string;
  className?: string;
};

function iconClass(props: IconProps): string | undefined {
  return props.class ?? props.className;
}

export function IconFilterDrag(props: IconProps = {}): VNode {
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

export function IconClearFilters(props: IconProps = {}): VNode {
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
      h("path", { d: "M3 6h18" }),
      h("path", { d: "M8 6V4h8v2" }),
      h("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }),
    ],
  );
}

export function IconFloatingFilters(props: IconProps = {}): VNode {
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
    [h("path", { d: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z" })],
  );
}
