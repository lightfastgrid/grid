import { h, type VNode } from "vue";

type IconProps = {
  class?: string;
  className?: string;
};

const svgProps = {
  width: 14,
  height: 14,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 1.75,
  "stroke-linecap": "round" as const,
  "stroke-linejoin": "round" as const,
  "aria-hidden": true as const,
};

function iconClass(props: IconProps): string | undefined {
  return props.class ?? props.className;
}

export function IconShowAllColumns(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M8 6h13" }),
    h("path", { d: "M8 12h13" }),
    h("path", { d: "M8 18h13" }),
    h("path", { d: "M3 6h.01" }),
    h("path", { d: "M3 12h.01" }),
    h("path", { d: "M3 18h.01" }),
  ]);
}

export function IconHideSelectedColumns(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M8 6h13" }),
    h("path", { d: "M8 12h13" }),
    h("path", { d: "M8 18h8" }),
    h("path", { d: "M3 6h.01" }),
    h("path", { d: "M3 12h.01" }),
    h("path", { d: "M3 18h.01" }),
    h("path", { d: "m18 16 4 4" }),
    h("path", { d: "m22 16-4 4" }),
  ]);
}

export function IconAutoSizeColumns(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M8 3v18" }),
    h("path", { d: "M16 3v18" }),
    h("path", { d: "m3 12 3-3 3 3" }),
    h("path", { d: "M6 15V9" }),
    h("path", { d: "m15 12 3-3 3 3" }),
    h("path", { d: "M18 15V9" }),
  ]);
}

export function IconFitColumns(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    h("path", { d: "M9 4v16" }),
    h("path", { d: "M15 4v16" }),
  ]);
}

export function IconResetColumnWidths(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }),
    h("path", { d: "M3 3v5h5" }),
  ]);
}

export function IconClearPinning(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 17v5" }),
    h("path", { d: "M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89" }),
    h("path", { d: "m2 2 20 20" }),
    h("path", { d: "M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11" }),
  ]);
}
