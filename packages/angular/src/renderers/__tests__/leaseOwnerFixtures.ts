import { AsyncPipe } from '@angular/common';
import type { ErrorHandler } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  InjectionToken,
  Input,
  type OnInit,
  signal,
  ViewChild,
  type WritableSignal,
} from '@angular/core';

import { LightFastGridRowActionDirective } from '../../directives';

export const THEME_TOKEN = new InjectionToken<string>('lfg-lease-theme');

export interface ChildResourceCounts {
  destroyRef: number;
  effectRuns: number;
  subscriptionTicks: number;
  constructorRuns: number;
  ngOnInitRuns: number;
}

export interface ResourceCounts extends ChildResourceCounts {
  children: Record<string, ChildResourceCounts>;
}

export function createChildCounts(): ChildResourceCounts {
  return {
    destroyRef: 0,
    effectRuns: 0,
    subscriptionTicks: 0,
    constructorRuns: 0,
    ngOnInitRuns: 0,
  };
}

export function createCounts(): ResourceCounts {
  return {
    ...createChildCounts(),
    children: {},
  };
}

function childCounts(counts: ResourceCounts, id: string): ChildResourceCounts {
  const existing = counts.children[id];
  if (existing) {
    return existing;
  }
  const created = createChildCounts();
  counts.children[id] = created;
  return created;
}

function bump(
  counts: ResourceCounts,
  id: string,
  key: keyof ChildResourceCounts,
): void {
  counts[key] += 1;
  childCounts(counts, id)[key] += 1;
}

export class ListenerBus<T> {
  private readonly listeners = new Set<(value: T) => void>();
  private current: T | undefined;
  private readonly replay: boolean;

  constructor(initial?: T) {
    this.current = initial;
    this.replay = initial !== undefined;
  }

  subscribe(
    observer: { next: (value: T) => void } | ((value: T) => void),
  ): { unsubscribe(): void } {
    const next =
      typeof observer === 'function' ? observer : (value: T) => observer.next(value);
    if (this.replay && this.current !== undefined) {
      next(this.current);
    }
    this.listeners.add(next);
    return {
      unsubscribe: () => {
        this.listeners.delete(next);
      },
    };
  }

  next(value: T): void {
    this.current = value;
    for (const listener of [...this.listeners]) {
      listener(value);
    }
  }
}

export function registerManagedResources(id: string): ResourceCounts {
  const counts = inject(COUNTS);
  const source = inject(SOURCE);
  const destroyRef = inject(DestroyRef);
  bump(counts, id, 'constructorRuns');
  destroyRef.onDestroy(() => {
    bump(counts, id, 'destroyRef');
  });
  const subscription = inject(TICKS).subscribe(() => {
    bump(counts, id, 'subscriptionTicks');
  });
  destroyRef.onDestroy(() => {
    subscription.unsubscribe();
  });
  effect(() => {
    void source();
    bump(counts, id, 'effectRuns');
  });
  return counts;
}

export const COUNTS = new InjectionToken<ResourceCounts>('lfg-lease-counts');
export const SOURCE = new InjectionToken<WritableSignal<number>>(
  'lfg-lease-source',
);
export const BOOM = new InjectionToken<unknown>('lfg-lease-boom');
export const UNRELATED = new InjectionToken<Error>('lfg-lease-unrelated');
export const REACTIVE_LABEL = new InjectionToken<WritableSignal<string>>(
  'lfg-lease-reactive-label',
);
export const TICKS = new InjectionToken<ListenerBus<number>>('lfg-lease-ticks');
export const ASYNC_VALUES = new InjectionToken<ListenerBus<string>>(
  'lfg-lease-async-values',
);
export const NESTED_MOUNT = new InjectionToken<() => void>(
  'lfg-lease-nested-mount',
);

@Component({
  selector: 'resource-child',
  standalone: true,
  template: '<span class="resource">ready</span>',
})
export class ResourceChild implements OnInit {
  private readonly counts = inject(COUNTS);
  constructor() {
    registerManagedResources('resource');
  }

  ngOnInit(): void {
    bump(this.counts, 'resource', 'ngOnInitRuns');
  }
}

@Component({
  selector: 'ctor-throw-child',
  standalone: true,
  template: '',
})
export class ConstructorThrowChild {
  constructor() {
    registerManagedResources('thrower');
    throw inject(BOOM);
  }
}

@Component({
  selector: 'undefined-throw-child',
  standalone: true,
  template: '',
})
export class UndefinedThrowChild {
  constructor() {
    registerManagedResources('thrower');
    throw undefined;
  }
}

@Component({
  selector: 'cause-throw-child',
  standalone: true,
  template: '',
})
export class CauseThrowChild {
  constructor() {
    registerManagedResources('thrower');
    throw inject(BOOM);
  }
}

@Component({
  selector: 'template-throw-child',
  standalone: true,
  template: '{{ explode() }}',
})
export class TemplateThrowChild {
  private readonly boom = inject(BOOM);
  constructor() {
    registerManagedResources('thrower');
  }

  explode(): string {
    throw this.boom;
  }
}

@Component({
  selector: 'init-throw-child',
  standalone: true,
  template: '<span class="init">init</span>',
})
export class NgOnInitThrowChild implements OnInit {
  private readonly boom = inject(BOOM);
  private readonly counts = inject(COUNTS);
  constructor() {
    registerManagedResources('thrower');
  }

  ngOnInit(): void {
    bump(this.counts, 'thrower', 'ngOnInitRuns');
    throw this.boom;
  }
}

@Component({
  selector: 'effect-throw-child',
  standalone: true,
  template: '<span class="effect">effect</span>',
})
export class EffectThrowChild {
  private readonly boom = inject(BOOM);
  constructor() {
    const counts = registerManagedResources('thrower');
    const source = inject(SOURCE);
    effect(() => {
      void source();
      bump(counts, 'thrower', 'effectRuns');
      throw this.boom;
    });
  }
}

@Component({
  selector: 'on-push-child',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<span class="onpush">{{ value }}</span>',
})
export class OnPushChild {
  @Input({ required: true }) value = '';
}

@Component({
  selector: 'default-child',
  standalone: true,
  imports: [OnPushChild],
  template:
    '<span class="default">{{ label }}</span><on-push-child [value]="value()" />',
})
export class DefaultChild {
  @Input() label = '';
  readonly value = signal('signal-a');
}

@Component({
  selector: 'user-tree',
  standalone: true,
  imports: [DefaultChild, AsyncPipe],
  template: `
    <span class="theme">{{ theme }}</span>
    <span class="row">{{ ctx.rowId }}</span>
    <default-child [label]="label" />
    <span class="async">{{ asyncValues | async }}</span>
    <span class="sig">{{ count() }}</span>
    <button class="inc" type="button" (click)="inc()">inc</button>
  `,
})
export class UserTree {
  @Input({ required: true }) ctx!: { rowId: string };
  readonly label = 'from-parent';
  readonly theme = inject(THEME_TOKEN);
  readonly count = signal(0);
  readonly asyncValues = inject(ASYNC_VALUES);
  inc(): void {
    this.count.update((value) => value + 1);
  }
}

@Component({
  selector: 'success-tree',
  standalone: true,
  template: '<button class="cmd" type="button">Go</button>',
})
export class SuccessTree {}

@Component({
  selector: 'click-throw-tree',
  standalone: true,
  template: '<button class="cmd" type="button" (click)="fire()">Go</button>',
})
export class ClickThrowTree {
  private readonly error = inject(BOOM);
  fire(): void {
    throw this.error;
  }
}

@Component({
  selector: 'reactive-throw-tree',
  standalone: true,
  template: '<span class="ok">{{ label() }}</span>',
})
export class ReactiveThrowTree {
  readonly label = inject(REACTIVE_LABEL);
  private readonly boom = inject(BOOM);
  constructor() {
    const boom = this.boom;
    effect(() => {
      if (this.label() === 'boom') {
        throw boom;
      }
    });
  }
}

@Component({
  selector: 'nested-mount-child',
  standalone: true,
  template: '<span class="nested">nested</span>',
})
export class NestedMountChild {
  constructor() {
    inject(NESTED_MOUNT)();
  }
}

@Component({
  selector: 'ctor-fail-host',
  standalone: true,
  imports: [
    ResourceChild,
    ConstructorThrowChild,
    SuccessTree,
    LightFastGridRowActionDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <resource-child />
      <ctor-throw-child />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class ConstructorFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'undefined-fail-host',
  standalone: true,
  imports: [ResourceChild, UndefinedThrowChild, LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <resource-child />
      <undefined-throw-child />
    </ng-template>
  `,
})
export class UndefinedFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'cause-fail-host',
  standalone: true,
  imports: [ResourceChild, CauseThrowChild, LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <resource-child />
      <cause-throw-child />
    </ng-template>
  `,
})
export class CauseFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'template-fail-host',
  standalone: true,
  imports: [
    ResourceChild,
    TemplateThrowChild,
    SuccessTree,
    LightFastGridRowActionDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <resource-child />
      <template-throw-child />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class TemplateFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'init-fail-host',
  standalone: true,
  imports: [
    ResourceChild,
    NgOnInitThrowChild,
    SuccessTree,
    LightFastGridRowActionDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <resource-child />
      <init-throw-child />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class NgOnInitFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'effect-fail-host',
  standalone: true,
  imports: [
    ResourceChild,
    EffectThrowChild,
    SuccessTree,
    LightFastGridRowActionDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <resource-child />
      <effect-throw-child />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class EffectFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'nested-fail-host',
  standalone: true,
  imports: [
    NestedMountChild,
    ConstructorThrowChild,
    SuccessTree,
    LightFastGridRowActionDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <nested-mount-child />
      <ctor-throw-child />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class NestedFailHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'nested-invalidate-host',
  standalone: true,
  imports: [NestedMountChild, SuccessTree, LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <nested-mount-child />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class NestedInvalidateHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'baseline-ctor-fail',
  standalone: true,
  imports: [ResourceChild, ConstructorThrowChild],
  template: `
    <resource-child />
    <ctor-throw-child />
  `,
})
export class BaselineCtorFailHost {}

@Component({
  selector: 'success-host',
  standalone: true,
  imports: [UserTree, SuccessTree, LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <span class="decl">{{ declaredTitle }}</span>
      <user-tree [ctx]="ctx" />
    </ng-template>
    <ng-template lfgRowAction #plain="lfgRowAction" let-ctx>
      <success-tree />
    </ng-template>
  `,
})
export class SuccessHost {
  readonly declaredTitle = 'from-parent';
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('plain', { static: true })
  plain!: LightFastGridRowActionDirective;
}

@Component({
  selector: 'later-error-host',
  standalone: true,
  imports: [ClickThrowTree, ReactiveThrowTree, LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction #clickTpl="lfgRowAction" let-ctx>
      <click-throw-tree />
    </ng-template>
    <ng-template lfgRowAction #reactiveTpl="lfgRowAction" let-ctx>
      <reactive-throw-tree />
    </ng-template>
  `,
})
export class LaterErrorHost {
  @ViewChild('clickTpl', { static: true })
  clickTpl!: LightFastGridRowActionDirective;
  @ViewChild('reactiveTpl', { static: true })
  reactiveTpl!: LightFastGridRowActionDirective;
}

export class RecordingErrorHandler implements ErrorHandler {
  readonly errors: unknown[] = [];
  readonly handleError = (error: unknown): void => {
    this.errors.push(error);
  };
}
