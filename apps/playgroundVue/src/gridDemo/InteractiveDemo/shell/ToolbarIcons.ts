/** Lightweight stroke icons for InteractiveDemo toolbar chrome. */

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
  "stroke-width": 2,
  "stroke-linecap": "round" as const,
  "stroke-linejoin": "round" as const,
  "aria-hidden": true as const,
};

function iconClass(props: IconProps): string | undefined {
  return props.class ?? props.className;
}

export function IconPlus(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 5v14" }),
    h("path", { d: "M5 12h14" }),
  ]);
}

export function IconChevronDown(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, width: 12, height: 12, class: iconClass(props) }, [
    h("path", { d: "m6 9 6 6 6-6" }),
  ]);
}

export function IconColumns(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("rect", { x: "3", y: "3", width: "7", height: "18", rx: "1" }),
    h("rect", { x: "14", y: "3", width: "7", height: "18", rx: "1" }),
  ]);
}

export function IconFilters(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z" }),
  ]);
}

export function IconSort(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "m3 8 4-4 4 4" }),
    h("path", { d: "M7 4v16" }),
    h("path", { d: "m21 16-4 4-4-4" }),
    h("path", { d: "M17 20V4" }),
  ]);
}

export function IconDensity(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M4 6h16" }),
    h("path", { d: "M4 12h16" }),
    h("path", { d: "M4 18h16" }),
  ]);
}

export function IconExport(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 3v12" }),
    h("path", { d: "m8 7 4-4 4 4" }),
    h("path", { d: "M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" }),
  ]);
}

export function IconSearch(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("circle", { cx: "11", cy: "11", r: "7" }),
    h("path", { d: "m20 20-3.5-3.5" }),
  ]);
}

export function IconSettings(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", {
      d: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    }),
    h("path", {
      d: "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
    }),
  ]);
}

export function IconFullscreen(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M8 3H5a2 2 0 0 0-2 2v3" }),
    h("path", { d: "M16 3h3a2 2 0 0 1 2 2v3" }),
    h("path", { d: "M8 21H5a2 2 0 0 1-2-2v-3" }),
    h("path", { d: "M16 21h3a2 2 0 0 0 2-2v-3" }),
  ]);
}
