import { h, type VNode } from "vue";

type IconProps = {
  class?: string;
  className?: string;
};

const svgProps = {
  width: 18,
  height: 18,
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

export function IconAddOneRow(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 5v14" }),
    h("path", { d: "M5 12h14" }),
  ]);
}

export function IconAddManyRows(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M8 6h13" }),
    h("path", { d: "M8 12h13" }),
    h("path", { d: "M8 18h13" }),
    h("path", { d: "M3 6h.01" }),
    h("path", { d: "M3 12h.01" }),
    h("path", { d: "M3 18h.01" }),
  ]);
}

export function IconUpdateRow(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M12 20h9" }),
    h("path", { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" }),
  ]);
}

export function IconRemoveRows(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M3 6h18" }),
    h("path", { d: "M8 6V4h8v2" }),
    h("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }),
    h("path", { d: "M10 11v6" }),
    h("path", { d: "M14 11v6" }),
  ]);
}

export function IconAsyncBatch(props: IconProps = {}): VNode {
  return h("svg", { ...svgProps, class: iconClass(props) }, [
    h("path", { d: "M21 12a9 9 0 1 1-2.6-6.2" }),
    h("path", { d: "M21 3v6h-6" }),
  ]);
}
