import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  Signal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
  SUBMISSION_RULES,
  trimSubmissionText,
  type NewSpeakerDTO,
  type SubmissionFieldError,
} from 'shared-types';
import { SubmissionResult, SubmissionService } from './submission.service';

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success'; id: string }
  | { status: 'error'; message: string };

type ProposalField = keyof NewSpeakerDTO;

const EMPTY_PROPOSAL: NewSpeakerDTO = {
  name: '',
  email: '',
  talkTitle: '',
  isGDE: false,
};

const REJECTED_MESSAGE =
  'A proposta foi recusada. Seus dados foram mantidos. Revise-os e tente novamente.';
// After a timeout the proposal may have been recorded, so this does not deny it.
const UNAVAILABLE_MESSAGE =
  'Não foi possível confirmar o envio. Seus dados foram mantidos. Verifique sua conexão e tente novamente.';

@Component({
  imports: [FormField, RouterLink],
  selector: 'app-submission-page',
  templateUrl: './submission-page.html',
  styleUrls: ['../shared/page.css', './submission-page.css'],
})
export class SubmissionPage {
  private readonly service = inject(SubmissionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  readonly proposal = signal<NewSpeakerDTO>(EMPTY_PROPOSAL);
  readonly submission = signal<SubmissionState>({ status: 'idle' });

  protected readonly proposalForm = form(this.proposal, (path) => {
    for (const field of ['name', 'email', 'talkTitle'] as const) {
      const { pattern, message } = SUBMISSION_RULES[field];
      validate(path[field], ({ value }) =>
        pattern.test(trimSubmissionText(value()))
          ? undefined
          : { kind: 'submissionRule', message },
      );
    }
  });

  /** Kept out of the form's validity, so a rejection does not block a retry. */
  private readonly apiErrors = signal<SubmissionFieldError[]>([]);

  protected readonly errors = {
    name: this.errorOf('name'),
    email: this.errorOf('email'),
    talkTitle: this.errorOf('talkTitle'),
    isGDE: this.errorOf('isGDE'),
  };

  protected readonly submitting = computed(
    () => this.submission().status === 'submitting',
  );
  protected readonly blocked = computed(
    () => !this.proposalForm().valid() || this.submitting(),
  );

  private readonly nameInput =
    viewChild<ElementRef<HTMLElement>>('nameInput');
  private readonly successTitle =
    viewChild<ElementRef<HTMLElement>>('successTitle');
  private readonly failureAlert =
    viewChild<ElementRef<HTMLElement>>('failureAlert');

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.blocked()) {
      return;
    }

    this.apiErrors.set([]);
    this.submission.set({ status: 'submitting' });
    this.service
      .submit(this.proposal())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.showResult(result));
  }

  protected startAnother(): void {
    this.proposalForm().reset(EMPTY_PROPOSAL);
    this.submission.set({ status: 'idle' });
    this.focusAfterRender(this.nameInput);
  }

  protected clearApiError(field: ProposalField): void {
    this.apiErrors.update((errors) =>
      errors.filter((error) => error.field !== field),
    );
  }

  private showResult(result: SubmissionResult): void {
    switch (result.kind) {
      case 'accepted':
        this.submission.set({ status: 'success', id: result.id });
        this.focusAfterRender(this.successTitle);
        break;
      case 'rejected':
        this.apiErrors.set(result.errors);
        this.showFailure(REJECTED_MESSAGE);
        break;
      case 'unavailable':
        this.showFailure(UNAVAILABLE_MESSAGE);
        break;
    }
  }

  private showFailure(message: string): void {
    this.submission.set({ status: 'error', message });
    this.focusAfterRender(this.failureAlert);
  }

  private focusAfterRender(
    target: Signal<ElementRef<HTMLElement> | undefined>,
  ): void {
    afterNextRender(
      { write: () => target()?.nativeElement.focus() },
      { injector: this.injector },
    );
  }

  /** The page's own rule takes precedence over what the API last reported. */
  private errorOf(field: ProposalField): Signal<string | null> {
    return computed(() => {
      const state = this.proposalForm[field]();
      const messages = state.touched()
        ? state.errors().map((error) => error.message)
        : [];
      if (messages.length === 0) {
        messages.push(
          ...this.apiErrors()
            .filter((error) => error.field === field)
            .flatMap((error) => error.messages),
        );
      }
      return messages.join(' ') || null;
    });
  }
}
