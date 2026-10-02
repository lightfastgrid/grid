// @vitest-environment jsdom

import '@angular/compiler';

import {
  Component,
  provideZonelessChangeDetection,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { afterEach, describe, expect, it } from 'vitest';

import { LightFastGridComponent } from '../LightFastGridComponent';
import { ANGULAR_GRID_NOT_READY } from '../types';

import { flushGridMount } from './mountTestGrid';

@Component({
  selector: 'host-root',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `
    <light-fast-grid
      class="orders-grid"
      id="orders"
      data-testid="orders-grid"
      style="background-color: rgb(1, 2, 3)"
    />
  `,
})
class HostRoot {
  @ViewChild(LightFastGridComponent, { static: true })
  grid!: LightFastGridComponent;
  apiErrorDuringInit: unknown;

  ngOnInit(): void {
    try {
      this.grid.api.getRows();
    } catch (error) {
      this.apiErrorDuringInit = error;
    }
  }
}

@Component({
  selector: 'height-root',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `<light-fast-grid [height]="420" />`,
})
class NumericHeightRoot {}

afterEach(() => {
  document.body.replaceChildren();
});

function bootstrappedHost(appRef: { components: Array<{ instance: unknown }> }): HostRoot {
  const component = appRef.components[0];
  if (!component) {
    throw new Error('expected a bootstrapped host component');
  }
  return component.instance as HostRoot;
}

describe('LightFastGridComponent host', () => {
  it('renders one host with default height, skip-hydration, and fallthrough attrs', async () => {
    document.body.innerHTML = '<host-root></host-root>';
    const appRef = await bootstrapApplication(HostRoot, {
      providers: [provideZonelessChangeDetection()],
    });
    await flushGridMount();
    const host = document.querySelector('light-fast-grid') as HTMLElement | null;
    expect(host).not.toBeNull();
    expect(host?.style.display).toBe('block');
    expect(host?.style.height).toBe('100%');
    expect(host?.classList.contains('orders-grid')).toBe(true);
    expect(host?.id).toBe('orders');
    expect(host?.getAttribute('data-testid')).toBe('orders-grid');
    expect(host?.style.backgroundColor).toBe('rgb(1, 2, 3)');
    const skipAttr =
      host?.getAttribute('ngskiphydration') ??
      host?.getAttribute('ngSkipHydration');
    expect(skipAttr).not.toBeNull();
    expect(host?.querySelector('.lfg-grid-surface')).not.toBeNull();
    appRef.destroy();
  });

  it('treats a numeric height as CSS pixels', async () => {
    document.body.innerHTML = '<height-root></height-root>';
    const appRef = await bootstrapApplication(NumericHeightRoot, {
      providers: [provideZonelessChangeDetection()],
    });
    const host = document.querySelector('light-fast-grid') as HTMLElement | null;
    expect(host?.style.height).toBe('420px');
    appRef.destroy();
  });

  it('leaves omitted optional booleans undefined and throws not-ready before mount', async () => {
    document.body.innerHTML = '<host-root></host-root>';
    const appRef = await bootstrapApplication(HostRoot, {
      providers: [provideZonelessChangeDetection()],
    });
    const gridHost = bootstrappedHost(appRef);
    expect(gridHost.grid.pagination).toBeUndefined();
    expect(gridHost.grid.loading).toBeUndefined();
    expect(gridHost.grid.floatingFilters).toBeUndefined();
    expect(gridHost.grid.columnGroupHeaders).toBeUndefined();
    expect(gridHost.grid.suppressRowVirtualization).toBeUndefined();
    expect(gridHost.apiErrorDuringInit).toEqual(
      expect.objectContaining({ code: ANGULAR_GRID_NOT_READY }),
    );
    await flushGridMount();
    expect(() => gridHost.grid.api.getRows()).not.toThrow();
    appRef.destroy();
  });
});
