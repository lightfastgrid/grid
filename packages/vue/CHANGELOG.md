# Changelog

All notable changes to `@lightfastgrid/vue` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

The package manifest currently targets `0.1.0`; publication and release date
are not yet confirmed.

### Added

- Vue 3.5+ `LightFastGrid` component with typed props, 23 Core event emits, and
  a component-ref API for Core grid commands.
- Shallow row/configuration updates, stable row identity, and automatic Grid
  disposal on unmount. Commands are available after `gridReady` and reject
  calls after disposal.
- Vue custom content for row actions, header actions, grid overlays, and
  cell-shell overlays; ordinary cells remain Core-rendered.
- Empty-host server rendering and client Grid initialization in supported Vue
  SSR environments.
- ESM/CommonJS entries, TypeScript declarations, and the default theme CSS.

### Compatibility and known limits

- Requires Vue `^3.5.0`; `@lightfastgrid/core` is an installed runtime
  dependency. Direct Core imports in an application need a direct dependency.
- The shared Core queued-scroll popup issue can immediately dismiss a
  row-action menu when clicking an offscreen trigger during horizontal
  auto-scroll. It is not fixed by this release documentation.
