import { h, type VNode } from "vue";

type IconProps = {
  class?: string;
  className?: string;
};

function iconClass(props: IconProps): string | undefined {
  return props.class ?? props.className;
}

export function IconExportDownload(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
      h("polyline", { points: "7 10 12 15 17 10" }),
      h("line", { x1: "12", x2: "12", y1: "15", y2: "3" }),
    ],
  );
}

export function IconExportChevron(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [h("polyline", { points: "9 18 15 12 9 6" })],
  );
}

export function IconExportCopy(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }),
      h("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }),
    ],
  );
}

export function IconExportHeaders(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }),
      h("path", { d: "M3 9h18" }),
    ],
  );
}

export function IconExportRows(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }),
      h("path", { d: "M9 3v18" }),
    ],
  );
}

export function IconExportGear(props: IconProps = {}): VNode {
  return h(
    "svg",
    {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
      class: iconClass(props),
    },
    [
      h("circle", { cx: "12", cy: "12", r: "3" }),
      h("path", {
        d: "M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
      }),
    ],
  );
}
