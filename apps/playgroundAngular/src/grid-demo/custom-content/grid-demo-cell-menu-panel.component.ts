import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { CellMenuPanelRenderContext } from '@lightfastgrid/core';

import { logEvent } from '../../event-log/eventLogStore.ts';

@Component({
  selector: 'lfg-grid-demo-cell-menu-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cell-menu-custom-panel">
      <p class="cell-menu-custom-panel-kicker">Cell links <span aria-hidden="true">·</span> {{ context.field }}</p>
      <div class="cell-menu-custom-card">
        <div class="cell-menu-custom-card-header">
          <div class="cell-menu-custom-identity">
            @if (avatar) { <img class="cell-menu-custom-avatar" [src]="avatar" alt="" width="28" height="28"> }
            @else { <span class="cell-menu-custom-avatar cell-menu-custom-avatar-fallback">{{ initials }}</span> }
            <span class="cell-menu-custom-name">{{ name }}</span>
          </div>
          <span class="cell-menu-custom-chip" [class]="'cell-menu-custom-chip cell-menu-custom-chip-' + tone">{{ status }}</span>
        </div>
        <p class="cell-menu-custom-value" [title]="valueText">{{ valueText }}</p>
        <div class="cell-menu-custom-divider" role="separator"></div>
        <ul class="cell-menu-custom-links">
          @if (email.includes('@')) {
            <li><a [href]="'mailto:' + email" (click)="logMail()">Email {{ name }}</a></li>
          }
          <li><a [href]="profileHref" (click)="openProfile($event)">Open profile</a></li>
          <li><a href="https://github.com/lightfastai/lightfastgrid" target="_blank" rel="noreferrer" (click)="logDocs()">Grid docs ↗</a></li>
        </ul>
      </div>
    </div>
  `,
})
export class GridDemoCellMenuPanelComponent {
  @Input({ required: true }) context!: CellMenuPanelRenderContext;
  get name(): string { return typeof this.context.row.name === 'string' ? this.context.row.name : '—'; }
  get status(): string { return typeof this.context.row.status === 'string' ? this.context.row.status : '—'; }
  get email(): string { return typeof this.context.row.email === 'string' ? this.context.row.email : ''; }
  get avatar(): string { return typeof this.context.row.avatar === 'string' ? this.context.row.avatar : ''; }
  get initials(): string {
    const parts = this.name.trim().split(/\s+/).filter(Boolean);
    return parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase() : (parts[0] ?? '?').slice(0, 2).toUpperCase();
  }
  get tone(): string {
    const status = this.status.toLowerCase();
    return status === 'active' || status === 'pending' ? status : status === 'inactive' || status === 'suspended' ? 'danger' : 'neutral';
  }
  get valueText(): string {
    return this.context.value === null || this.context.value === undefined || this.context.value === '' ? '—' : String(this.context.value);
  }
  get profileHref(): string { return `#/demo/people/${encodeURIComponent(this.context.rowId)}`; }
  logMail(): void {
    logEvent({ source: 'cell-menu', summary: `mailto · ${this.email}`, payload: { rowId: this.context.rowId, rowIndex: this.context.rowIndex, field: this.context.field, email: this.email } });
  }
  openProfile(event: MouseEvent): void {
    event.preventDefault();
    logEvent({ source: 'cell-menu', summary: `Profile link · ${this.name}`, payload: { rowId: this.context.rowId, rowIndex: this.context.rowIndex, field: this.context.field, href: this.profileHref } });
    this.context.close();
  }
  logDocs(): void {
    logEvent({ source: 'cell-menu', summary: 'External docs from cell menu', payload: { rowId: this.context.rowId, rowIndex: this.context.rowIndex, field: this.context.field } });
  }
}
