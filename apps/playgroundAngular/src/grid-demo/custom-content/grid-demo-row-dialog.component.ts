import type { OnChanges,SimpleChanges } from '@angular/core';
import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, inject, Input, Output, signal } from '@angular/core';

import { EDIT_COUNTRIES, EDIT_STATUSES, fieldsFromRow, type RowDialogState, type RowEditFields } from './rowRecords.ts';

@Component({
  selector: 'lfg-grid-demo-row-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row-record-dialog-backdrop" role="presentation" (mousedown)="onBackdrop($event)">
      <div class="row-record-dialog" role="dialog" aria-modal="true" aria-labelledby="row-record-title">
        <header class="row-record-dialog-header">
          <div><h2 id="row-record-title">{{ state.mode === 'view' ? 'View row' : 'Edit row' }}</h2><p class="row-record-dialog-sub">{{ state.rowId }}</p></div>
          <button type="button" class="row-record-dialog-icon-btn" aria-label="Close" (click)="close.emit()">×</button>
        </header>
        <form class="row-record-dialog-form" (submit)="onSubmit($event)">
          <label class="row-record-dialog-field"><span>Customer</span><input #firstField [value]="fields().name" [readOnly]="state.mode === 'view'" [required]="state.mode === 'edit'" (input)="patch('name', value($event))"></label>
          <label class="row-record-dialog-field"><span>Email</span><input type="email" [value]="fields().email" [readOnly]="state.mode === 'view'" [required]="state.mode === 'edit'" (input)="patch('email', value($event))"></label>
          <label class="row-record-dialog-field"><span>Status</span><select [value]="fields().status" [disabled]="state.mode === 'view'" (change)="patch('status', value($event))">
            @for (status of statuses; track status) { <option [value]="status">{{ status }}</option> }
          </select></label>
          <label class="row-record-dialog-field"><span>Country</span><select [value]="fields().country" [disabled]="state.mode === 'view'" (change)="patch('country', value($event))">
            @for (country of countries; track country) { <option [value]="country">{{ country }}</option> }
          </select></label>
          <footer class="row-record-dialog-footer">
            <button type="button" (click)="close.emit()">{{ state.mode === 'view' ? 'Close' : 'Cancel' }}</button>
            @if (state.mode === 'edit') { <button type="submit" class="row-record-dialog-primary">Save</button> }
          </footer>
        </form>
      </div>
    </div>
  `,
})
export class GridDemoRowDialogComponent implements OnChanges {
  @Input({ required: true }) state!: RowDialogState;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<RowEditFields>();
  readonly fields = signal<RowEditFields>({ name: '', email: '', status: 'Active', country: 'Ireland' });
  readonly statuses = EDIT_STATUSES;
  readonly countries = EDIT_COUNTRIES;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  ngOnChanges(_changes: SimpleChanges): void {
    this.fields.set(fieldsFromRow(this.state.row));
    queueMicrotask(() => {
      const selector = this.state.mode === 'edit' ? 'input' : '[aria-label="Close"]';
      this.element.nativeElement.querySelector<HTMLElement>(selector)?.focus();
    });
  }
  value(event: Event): string { return (event.target as HTMLInputElement | HTMLSelectElement).value; }
  patch(key: keyof RowEditFields, value: string): void {
    this.fields.update((current) => ({ ...current, [key]: value }));
  }
  onSubmit(event: Event): void {
    event.preventDefault();
    if (this.state.mode === 'view') this.close.emit();
    else this.save.emit(this.fields());
  }
  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close.emit();
  }
  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') { event.stopPropagation(); this.close.emit(); }
  }
}
