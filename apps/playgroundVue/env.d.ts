/// <reference types="vite/client" />

export {};

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

declare module "*.css";
declare module "@lightfastgrid/core/themes/default.css";

declare module "vue" {
  interface HTMLAttributes {
    "data-demo-theme"?: string;
    "data-demo-anchor"?: string;
    "data-align"?: string;
    popover?: "" | "auto" | "manual" | "hint" | boolean;
  }

  interface ButtonHTMLAttributes {
    "data-demo-anchor"?: string;
  }

  interface InputHTMLAttributes {
    "data-demo-anchor"?: string;
  }
}
