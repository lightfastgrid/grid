# Changelog

All notable changes to `@lightfastgrid/angular` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

The package manifest currently targets `0.1.0`; publication and release date
are not yet confirmed.

### Added

- Standalone `LightFastGridComponent` for Angular with typed inputs, 23 typed
  outputs, and a stable `api` handle for Core grid commands after `gridReady`.
- Shallow input reconciliation, stable row identity, and client Grid cleanup on
  component destruction, including pending-work output suppression.
- Angular template content for row actions, header actions, grid overlays, and
  cell-shell overlays, including live `api.setOverlays` support.
- Host-only server rendering followed by one client Grid during hydration;
  surrounding Angular parent DOM and handlers remain hydrated.
- Partial-compiled Angular Package Format output, TypeScript declarations, and
  compatibility coverage in zone and zoneless applications.

### Compatibility and known limits

- Requires `@angular/core` and `@angular/common`
  `^20.3.0 || ^21.0.0 || ^22.0.0`, plus a compatible Angular compiler/linker.
  Consumers import the Core theme CSS in global styles.
- A nested user component constructor that throws can prevent an already-made
  sibling's Angular destruction callbacks from running; adaptor-owned
  resources are still released.
- The shared Core queued-scroll popup issue can immediately dismiss a
  row-action menu when clicking an offscreen trigger during horizontal
  auto-scroll. It is not fixed by this release documentation.
