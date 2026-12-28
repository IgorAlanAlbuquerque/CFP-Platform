import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  EVENT_CAPACITY,
  EVENT_RULES,
  type EventDTO,
  type EventFieldError,
} from 'shared-types';
import { EventPage } from './event-page';

const VALID: Record<string, string> = {
  Nome: 'Centro de Convenções',
  Endereço: 'Rua das Flores, 100',
  Capacidade: '500',
  Data: '2026-12-31',
};

const EVENT: EventDTO = {
  nome: 'Centro de Convenções',
  endereco: 'Rua das Flores, 100',
  capacidade: 500,
  data: '2026-12-31',
};

describe('EventPage', () => {
  let fixture: ComponentFixture<EventPage>;
  let host: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EventPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventPage);
    host = fixture.nativeElement;
    TestBed.tick();
  });

  afterEach(() => http.verify());

  function query<T extends HTMLElement>(selector: string): T {
    const element = host.querySelector<T>(selector);
    if (!element) {
      throw new Error(`"${selector}" not found`);
    }
    return element;
  }

  function field(label: string): HTMLInputElement {
    const element = Array.from(host.querySelectorAll('label')).find(
      (candidate) => candidate.textContent?.trim() === label,
    );
    if (!element) {
      throw new Error(`Label "${label}" not found`);
    }
    return query<HTMLInputElement>(`#${element.htmlFor}`);
  }

  function button(name: string): HTMLButtonElement {
    const element = Array.from(host.querySelectorAll('button')).find(
      (candidate) => candidate.textContent?.trim() === name,
    );
    if (!element) {
      throw new Error(`Button "${name}" not found`);
    }
    return element;
  }

  function type(label: string, value: string): void {
    const input = field(label);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    TestBed.tick();
  }

  function leave(label: string): void {
    field(label).dispatchEvent(new Event('blur'));
    TestBed.tick();
  }

  function fillValid(): void {
    Object.entries(VALID).forEach(([label, value]) => type(label, value));
  }

  function submit() {
    button('Cadastrar evento').click();
    TestBed.tick();
    return http.expectOne('/api/events');
  }

  function succeed(): void {
    submit().flush(EVENT, { status: 201, statusText: 'Created' });
    TestBed.tick();
  }

  function fail(): void {
    submit().error(new ProgressEvent('error'));
    TestBed.tick();
  }

  function reject(errors: EventFieldError[]): void {
    submit().flush(
      { statusCode: 400, message: 'Dados do evento inválidos.', errors },
      { status: 400, statusText: 'Bad Request' },
    );
    TestBed.tick();
  }

  function errorOf(label: string): string | null {
    const input = field(label);
    const id = input.getAttribute('aria-describedby');
    expect(input.getAttribute('aria-invalid')).toBe(id ? 'true' : null);
    return id ? (query(`#${id}`).textContent?.trim() ?? null) : null;
  }

  function expectInitialState(): void {
    expect(fixture.componentInstance.registration()).toEqual({
      status: 'idle',
    });
    Object.keys(VALID).forEach((label) => {
      expect(field(label).value).toBe('');
      expect(errorOf(label)).toBeNull();
    });
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(button('Cadastrar evento').disabled).toBe(true);
  }

  describe('registering an event', () => {
    it('should start empty, idle, without errors and blocked', () => {
      expectInitialState();
      expect(fixture.componentInstance.eventForm.invalid).toBe(true);
    });

    it('should explain why the button is blocked', () => {
      const id = button('Cadastrar evento').getAttribute('aria-describedby');
      expect(query(`#${id}`).textContent).toContain('obrigatórios');
    });

    it('should enable the button only when every field is valid', () => {
      fillValid();
      expect(button('Cadastrar evento').disabled).toBe(false);
    });

    it.each([
      ['Nome', 'A'],
      ['Nome', '   '],
      ['Endereço', 'A'],
      ['Capacidade', '0'],
      ['Capacidade', '-5'],
      ['Capacidade', ''],
      ['Data', ''],
    ])('should block the button when %s is "%s"', (label, value) => {
      fillValid();
      type(label, value);
      expect(button('Cadastrar evento').disabled).toBe(true);
    });

    it('should send the values with capacity as a number', () => {
      fillValid();

      const request = submit();
      expect(request.request.body).toEqual(EVENT);
      request.flush(EVENT);
    });

    it('should block the button and ignore a second submit while saving', () => {
      fillValid();
      const request = submit();

      expect(button('Cadastrar evento').disabled).toBe(true);
      query('form').dispatchEvent(new Event('submit', { cancelable: true }));
      http.expectNone('/api/events');

      request.flush(EVENT);
    });

    it('should lock the fields only while saving', () => {
      const locked = () =>
        Object.keys(VALID).map((label) => field(label).disabled);
      fillValid();
      const request = submit();
      expect(locked()).toEqual([true, true, true, true]);

      request.error(new ProgressEvent('error'));
      TestBed.tick();
      expect(locked()).toEqual([false, false, false, false]);
    });

    it('should not send an invalid form', () => {
      query('form').dispatchEvent(new Event('submit', { cancelable: true }));
      http.expectNone('/api/events');
    });

    it('should replace the form with a confirmation showing the event name', () => {
      fillValid();
      succeed();

      expect(host.querySelector('form')).toBeNull();
      expect(host.textContent).toContain('Evento cadastrado');
      expect(host.textContent).toContain(EVENT.nome);
    });

    it('should return to the initial state for another event', () => {
      fillValid();
      succeed();
      button('Cadastrar outro evento').click();
      TestBed.tick();

      expectInitialState();
    });
  });

  describe('correcting errors and recovering from failures', () => {
    it.each([
      ['Nome', 'A', EVENT_RULES.nome.message],
      ['Endereço', 'A', EVENT_RULES.endereco.message],
      ['Capacidade', '0', EVENT_CAPACITY.message],
    ])(
      'should show the %s error only after leaving it, until corrected',
      (label, value, message) => {
        type(label, value);
        expect(errorOf(label)).toBeNull();

        leave(label);
        expect(errorOf(label)).toBe(message);

        type(label, VALID[label]);
        expect(errorOf(label)).toBeNull();
      },
    );

    it('should show the error of an empty field that was visited', () => {
      leave('Nome');
      expect(errorOf('Nome')).toBe(EVENT_RULES.nome.message);
    });

    it('should show API errors next to their fields until each one changes', () => {
      fillValid();
      reject([
        { field: 'endereco', messages: ['Endereço recusado.'] },
        { field: 'data', messages: ['Data recusada.'] },
      ]);

      expect(errorOf('Nome')).toBeNull();
      expect(errorOf('Endereço')).toBe('Endereço recusado.');
      expect(errorOf('Data')).toBe('Data recusada.');
      expect(host.querySelector('[role="alert"]')).not.toBeNull();
      expect(field('Endereço').value).toBe(EVENT.endereco);
      expect(button('Cadastrar evento').disabled).toBe(false);

      type('Endereço', 'Rua Nova, 200');
      expect(errorOf('Endereço')).toBeNull();
      expect(errorOf('Data')).toBe('Data recusada.');
    });

    it('should report a rejection whose errors match no field', () => {
      fillValid();
      reject([{ field: 'constructor', messages: ['Não prevista.'] }]);

      expect(query('[role="alert"]').textContent).toContain('recusado');
      Object.keys(VALID).forEach((label) => expect(errorOf(label)).toBeNull());
    });

    it('should keep the data after a failure and allow a new attempt', () => {
      fillValid();
      fail();

      expect(query('[role="alert"]').textContent).toContain('tente novamente');
      Object.entries(VALID).forEach(([label, value]) =>
        expect(field(label).value).toBe(value),
      );

      succeed();
      expect(host.querySelector('[role="alert"]')).toBeNull();
      expect(host.textContent).toContain('Evento cadastrado');
    });

    it('should show markup as plain text', () => {
      fillValid();
      reject([{ field: 'nome', messages: ['<b>recusado</b>'] }]);

      expect(errorOf('Nome')).toBe('<b>recusado</b>');
      expect(host.querySelector('b')).toBeNull();
    });
  });

  describe('using assistive technology', () => {
    it('should announce the progress in a status region that already exists', () => {
      const status = query('[role="status"]');
      expect(status.textContent?.trim()).toBe('');
      expect(query('form').getAttribute('aria-busy')).not.toBe('true');

      fillValid();
      const request = submit();
      expect(query('[role="status"]')).toBe(status);
      expect(status.textContent?.trim()).toBe('Salvando evento…');
      expect(query('form').getAttribute('aria-busy')).toBe('true');

      request.error(new ProgressEvent('error'));
      TestBed.tick();
      expect(query('[role="status"]')).toBe(status);
      expect(status.textContent?.trim()).toBe('');
      expect(query('form').getAttribute('aria-busy')).not.toBe('true');
    });

    it('should focus the confirmation title', () => {
      fillValid();
      succeed();
      expect(document.activeElement).toBe(query('h2'));
    });

    it('should focus the alert on every failure', () => {
      fillValid();
      fail();
      expect(document.activeElement).toBe(query('[role="alert"]'));

      button('Cadastrar evento').focus();
      fail();
      expect(document.activeElement).toBe(query('[role="alert"]'));
    });

    it('should focus the name when starting another event', () => {
      fillValid();
      succeed();
      button('Cadastrar outro evento').click();
      TestBed.tick();
      expect(document.activeElement).toBe(field('Nome'));
    });
  });
});
