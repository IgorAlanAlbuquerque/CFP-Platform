import { HttpClient } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { timeout } from 'rxjs';
import type { SubmissionSummaryDTO } from 'shared-types';

const TIMEOUT_MS = 15_000;

type Situation = 'loading' | 'loaded' | 'error';

@Component({
  imports: [RouterLink],
  selector: 'app-cfp-dashboard',
  templateUrl: './cfp-dashboard.component.html',
  styleUrls: ['../shared/page.css', './cfp-dashboard.component.css'],
})
export class CfpDashboardComponent {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly submissions: WritableSignal<SubmissionSummaryDTO[]> = signal<
    SubmissionSummaryDTO[]
  >([]);
  /** Kept apart from the list, so a failure is never taken for an empty one. */
  readonly situation = signal<Situation>('loading');

  protected readonly statusMessage = computed(() => {
    switch (this.situation()) {
      case 'loading':
        return 'Carregando palestras…';
      case 'error':
        return '';
    }
    const total = this.submissions().length;
    switch (total) {
      case 0:
        return 'Ainda não há palestras submetidas.';
      case 1:
        return '1 palestra submetida';
      default:
        return `${total} palestras submetidas`;
    }
  });

  private readonly title =
    viewChild.required<ElementRef<HTMLElement>>('title');

  constructor() {
    this.load();
  }

  protected retry(): void {
    // The button is about to disappear, and the focus would be lost with it.
    this.title().nativeElement.focus();
    this.situation.set('loading');
    this.load();
  }

  private load(): void {
    this.http
      .get<SubmissionSummaryDTO[]>('/api/submissions')
      .pipe(timeout(TIMEOUT_MS), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (submissions) => {
          this.submissions.set(submissions);
          this.situation.set('loaded');
        },
        error: () => this.situation.set('error'),
      });
  }
}
