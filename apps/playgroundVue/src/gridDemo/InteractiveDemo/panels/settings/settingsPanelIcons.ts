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

export function IconGroupedHeaders(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 3 4 7v10l8 4 8-4V7l-8-4Z" }),
    h("path", { d: "M12 12 4 8" }),
    h("path", { d: "m12 12 8-4" }),
    h("path", { d: "M12 12v10" }),
  ]);
}

export function IconFloatingFilters(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", {
      d: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",
    }),
    h("path", { d: "M3.3 7 12 12l8.7-5" }),
    h("path", { d: "M12 22V12" }),
  ]);
}

export function IconPagination(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 2 4 6l8 4 8-4-8-4Z" }),
    h("path", { d: "m4 12 8 4 8-4" }),
    h("path", { d: "m4 18 8 4 8-4" }),
  ]);
}

export function IconThemeLight(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("circle", { cx: "12", cy: "12", r: "4" }),
    h("path", { d: "M12 2v2" }),
    h("path", { d: "M12 20v2" }),
    h("path", { d: "m4.9 4.9 1.4 1.4" }),
    h("path", { d: "m17.7 17.7 1.4 1.4" }),
    h("path", { d: "M2 12h2" }),
    h("path", { d: "M20 12h2" }),
    h("path", { d: "m4.9 19.1 1.4-1.4" }),
    h("path", { d: "m17.7 6.3 1.4-1.4" }),
  ]);
}

export function IconThemeDark(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5Z" }),
  ]);
}

export function IconThemeSystem(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("circle", { cx: "12", cy: "12", r: "9" }),
    h("path", { d: "M12 3v18" }),
    h("path", { d: "M12 3a9 9 0 0 1 0 18" }),
  ]);
}

export function IconOverlayLoading(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("rect", { x: "4", y: "4", width: "16", height: "16", rx: "2" }),
    h("path", { d: "M8 9h8" }),
    h("path", { d: "M8 13h5" }),
  ]);
}

export function IconOverlayNoRows(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("rect", { x: "4", y: "4", width: "16", height: "16", rx: "2" }),
  ]);
}

export function IconOverlayNoMatching(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("circle", { cx: "11", cy: "11", r: "6" }),
    h("path", { d: "m20 20-3.5-3.5" }),
  ]);
}

export function IconOverlayHide(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("rect", { x: "4", y: "4", width: "16", height: "16", rx: "2" }),
    h("path", { d: "m7 7 10 10" }),
  ]);
}

export function IconResetDemo(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M3 12a9 9 0 1 0 3-6.7" }),
    h("path", { d: "M3 4v5h5" }),
  ]);
}
