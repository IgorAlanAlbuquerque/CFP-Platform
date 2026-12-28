import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  Signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { merge } from 'rxjs';
import {
  EVENT_CAPACITY,
  EVENT_RULES,
  isValidEventCapacity,
  isValidEventDate,
  trimEventText,
  type EventDTO,
  type EventFieldError,
} from 'shared-types';
import { EventResult, EventService } from './event.service';

type EventField = keyof EventDTO;

type RegistrationState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'success'; event: EventDTO }
  | { status: 'error'; message: string };

const EMPTY_EVENT = {
  nome: '',
  endereco: '',
  capacidade: null,
  data: '',
};

const REJECTED_MESSAGE =
  'O evento foi recusado. Seus dados foram mantidos. Revise-os e tente novamente.';
const UNAVAILABLE_MESSAGE =
  'Não foi possível confirmar o cadastro. Seus dados foram mantidos. Verifique sua conexão e tente novamente.';

function eventTextValidator(field: 'nome' | 'endereco' | 'data'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    const valid =
      typeof value === 'string' &&
      (field === 'data'
        ? isValidEventDate(trimEventText(value))
        : EVENT_RULES[field].pattern.test(trimEventText(value)));
    return valid ? null : { eventRule: EVENT_RULES[field].message };
  };
}

function eventCapacityValidator(
  control: AbstractControl,
): ValidationErrors | null {
  return isValidEventCapacity(control.value)
    ? null
    : { eventRule: EVENT_CAPACITY.message };
}

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-event-page',
  templateUrl: './event-page.html',
  styleUrls: ['../shared/page.css', '../submission/submission-page.css'],
})
export class EventPage {
  private readonly service = inject(EventService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly builder = inject(FormBuilder);

  readonly eventForm: FormGroup = this.builder.group({
    nome: this.builder.nonNullable.control('', eventTextValidator('nome')),
    endereco: this.builder.nonNullable.control(
      '',
      eventTextValidator('endereco'),
    ),
    capacidade: this.builder.control<number | null>(
      EMPTY_EVENT.capacidade,
      eventCapacityValidator,
    ),
    data: this.builder.nonNullable.control('', eventTextValidator('data')),
  });

  readonly registration = signal<RegistrationState>({ status: 'idle' });

  /** Kept out of the form's validity, so a rejection does not block a retry. */
  private readonly apiErrors = signal<EventFieldError[]>([]);

  /** Bridges every control's Reactive Forms events into the Signals graph. */
  private readonly formEvents = toSignal(
    merge(
      this.eventForm.events,
      ...Object.values(this.eventForm.controls).map(
        (control) => control.events,
      ),
    ),
    { initialValue: null },
  );

  protected readonly errors: Record<EventField, Signal<string | null>> = {
    nome: this.errorOf('nome'),
    endereco: this.errorOf('endereco'),
    capacidade: this.errorOf('capacidade'),
    data: this.errorOf('data'),
  };

  protected readonly saving = computed(
    () => this.registration().status === 'saving',
  );
  protected readonly blocked = computed(() => {
    this.formEvents();
    return this.eventForm.invalid || this.saving();
  });

  private readonly nomeInput = viewChild<ElementRef<HTMLElement>>('nomeInput');
  private readonly successTitle =
    viewChild<ElementRef<HTMLElement>>('successTitle');
  private readonly failureAlert =
    viewChild<ElementRef<HTMLElement>>('failureAlert');

  protected submit(event: Event): void {
    event.preventDefault();
    this.eventForm.markAllAsTouched();
    if (this.blocked()) {
      return;
    }

    this.apiErrors.set([]);
    this.registration.set({ status: 'saving' });
    // The values sent must stay the ones on screen until the answer arrives.
    this.eventForm.disable();
    this.service
      .create(this.toEvent())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.showResult(result));
  }

  protected startAnother(): void {
    this.eventForm.reset(EMPTY_EVENT);
    this.apiErrors.set([]);
    this.registration.set({ status: 'idle' });
    this.focusAfterRender(this.nomeInput);
  }

  protected clearApiError(field: EventField): void {
    this.apiErrors.update((errors) =>
      errors.filter((error) => error.field !== field),
    );
  }

  private toEvent(): EventDTO {
    const { nome, endereco, capacidade, data } = this.eventForm.getRawValue();
    return {
      nome: String(nome),
      endereco: String(endereco),
      capacidade: Number(capacidade),
      data: String(data),
    };
  }

  private showResult(result: EventResult): void {
    this.eventForm.enable();
    switch (result.kind) {
      case 'accepted':
        this.registration.set({ status: 'success', event: result.event });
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
    this.registration.set({ status: 'error', message });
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
  private errorOf(field: EventField): Signal<string | null> {
    return computed(() => {
      this.formEvents();
      const control = this.eventForm.controls[field];
      if (control?.touched && control.invalid) {
        const ruleError = control.errors?.['eventRule'];
        if (typeof ruleError === 'string') {
          return ruleError;
        }
      }
      const messages = this.apiErrors()
        .filter((error) => error.field === field)
        .flatMap((error) => error.messages);
      return messages.join(' ') || null;
    });
  }
}
