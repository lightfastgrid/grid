import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

import { formatEventLogTime } from '../../event-log/createEventLogEntry.ts';
import {
  clearEventLog,
  getEventLogEntries,
  subscribeEventLog,
} from '../../event-log/eventLogStore.ts';
import { summarizeEventLogPayload } from '../../event-log/eventLogValue.ts';
import type { EventLogEntry } from '../../event-log/types.ts';

import { renderEventLogValue } from './renderEventLogValue.ts';

@Component({
  selector: 'lfg-grid-demo-event-log',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="event-log"
      [class.is-expanded]="expanded()"
      [class.is-collapsed]="!expanded()"
      aria-labelledby="grid-demo-event-log-title"
    >
      <button
        type="button"
        class="event-log-collapse-toggle"
        [attr.aria-expanded]="expanded()"
        aria-controls="grid-demo-event-log-panel"
        (mousedown)="preserveGridFocus($event)"
        (click)="expanded.set(!expanded())"
      >
        <span class="event-log-bolt" aria-hidden="true">⚡</span>
        <span id="grid-demo-event-log-title" class="event-log-live-label">Live events</span>
        <span class="event-log-count" aria-live="polite">{{ eventCountLabel() }}</span>
        <span class="event-log-chevron" aria-hidden="true">{{ expanded() ? '▴' : '▾' }}</span>
      </button>

      @if (expanded()) {
        <div id="grid-demo-event-log-panel" class="event-log-panel">
          <header class="event-log-header">
            <div class="event-log-title-block">
              <h2 class="event-log-title">Event log</h2>
              <p class="event-log-subtitle">Live callbacks · newest first</p>
            </div>
            <button
              type="button"
              class="event-log-clear"
              [disabled]="entries().length === 0"
              (mousedown)="preserveGridFocus($event)"
              (click)="clear()"
            >Clear</button>
          </header>

          @if (entries().length === 0) {
            <p class="event-log-empty">Interact with the grid to inspect typed events.</p>
          } @else {
            <ul class="event-log-list">
              @for (entry of entries(); track entry.id) {
                <li class="event-log-row" [class.is-open]="isEntryOpen(entry.id)">
                  <button
                    type="button"
                    class="event-log-row-toggle"
                    [attr.aria-expanded]="isEntryOpen(entry.id)"
                    (mousedown)="preserveGridFocus($event)"
                    (click)="toggleEntry(entry.id)"
                  >
                    <span class="event-log-tree-toggle" aria-hidden="true">
                      {{ isEntryOpen(entry.id) ? '−' : '+' }}
                    </span>
                    <time class="event-log-time" [attr.datetime]="isoTime(entry.at)">
                      {{ formatTime(entry.at) }}
                    </time>
                    <span class="event-log-source">{{ entry.source }}</span>
                    <span class="event-log-summary">{{ entry.summary }}</span>
                    <span class="event-log-payload-badge" [class.is-empty]="!payloadBadge(entry)">
                      {{ payloadBadge(entry) ?? 'no payload' }}
                    </span>
                  </button>
                  @if (isEntryOpen(entry.id) && payloadBadge(entry)) {
                    <pre class="event-log-payload event-log-tree">{{ payloadText(entry) }}</pre>
                  }
                </li>
              }
            </ul>
          }
        </div>
      }
    </section>
  `,
})
export class GridDemoEventLogComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly entries = signal(getEventLogEntries());
  readonly expanded = signal(false);
  private readonly openEntries = signal<ReadonlySet<string>>(new Set());

  constructor() {
    const unsubscribe = subscribeEventLog(() => {
      this.entries.set(getEventLogEntries());
    });
    this.destroyRef.onDestroy(unsubscribe);
  }

  eventCountLabel(): string {
    const count = this.entries().length;
    if (count === 0) return 'No events';
    return `${count} event${count === 1 ? '' : 's'}`;
  }

  clear(): void {
    clearEventLog();
    this.openEntries.set(new Set());
  }

  toggleEntry(id: string): void {
    const next = new Set(this.openEntries());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.openEntries.set(next);
  }

  isEntryOpen(id: string): boolean {
    return this.openEntries().has(id);
  }

  payloadBadge(entry: EventLogEntry): string | null {
    return summarizeEventLogPayload(entry.payload).badge;
  }

  payloadText(entry: EventLogEntry): string {
    return renderEventLogValue(entry.payload);
  }

  formatTime(at: number): string {
    return formatEventLogTime(at);
  }

  isoTime(at: number): string {
    return new Date(at).toISOString();
  }

  preserveGridFocus(event: MouseEvent): void {
    event.preventDefault();
  }
}
