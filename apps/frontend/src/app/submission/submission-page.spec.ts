import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SUBMISSION_RULES, type SubmissionFieldError } from 'shared-types';
import { SubmissionPage } from './submission-page';

const VALID = {
  Nome: 'Ana Souza',
  'E-mail': 'ana@example.com',
  'Título da palestra': 'Signals na prática',
};
const GDE = 'Sou Google Developer Expert (GDE)';

describe('SubmissionPage', () => {
  let fixture: ComponentFixture<SubmissionPage>;
  let host: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SubmissionPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SubmissionPage);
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
    button('Enviar proposta').click();
    TestBed.tick();
    return http.expectOne('/api/submissions');
  }

  function succeed(id = 'abc-123'): void {
    submit().flush({ id }, { status: 201, statusText: 'Created' });
    TestBed.tick();
  }

  function fail(): void {
    submit().error(new ProgressEvent('error'));
    TestBed.tick();
  }

  function reject(errors: SubmissionFieldError[]): void {
    submit().flush(
      { statusCode: 400, message: 'Dados da submissão inválidos.', errors },
      { status: 400, statusText: 'Bad Request' },
    );
    TestBed.tick();
  }

  /** Text that `aria-describedby` associates with the field. */
  function errorOf(label: string): string | null {
    const input = field(label);
    const id = input.getAttribute('aria-describedby');
    expect(input.getAttribute('aria-invalid')).toBe(id ? 'true' : null);
    return id ? (query(`#${id}`).textContent?.trim() ?? null) : null;
  }

  function expectInitialState(): void {
    expect(fixture.componentInstance.proposal()).toEqual({
      name: '',
      email: '',
      talkTitle: '',
      isGDE: false,
    });
    expect(fixture.componentInstance.submission()).toEqual({ status: 'idle' });
    Object.keys(VALID).forEach((label) => {
      expect(field(label).value).toBe('');
      expect(errorOf(label)).toBeNull();
    });
    expect(field(GDE).checked).toBe(false);
    expect(errorOf(GDE)).toBeNull();
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(button('Enviar proposta').disabled).toBe(true);
  }

  describe('submitting a talk', () => {
    it('should start empty, idle, without errors and blocked', () => {
      expectInitialState();
    });

    it('should explain why the button is blocked', () => {
      const id = button('Enviar proposta').getAttribute('aria-describedby');
      expect(query(`#${id}`).textContent).toContain('obrigatórios');
    });

    it('should enable the button only when every field is valid', () => {
      fillValid();
      expect(button('Enviar proposta').disabled).toBe(false);
    });

    it.each([
      ['Nome', 'A'],
      ['Nome', '   '],
      ['E-mail', 'ana@example'],
      ['Título da palestra', 'Oi'],
    ])('should block the button when %s is "%s"', (label, value) => {
      fillValid();
      type(label, value);
      expect(button('Enviar proposta').disabled).toBe(true);
    });

    it('should send the values, including the GDE answer', () => {
      fillValid();
      field(GDE).click();
      TestBed.tick();

      const request = submit();
      expect(request.request.body).toEqual({
        name: 'Ana Souza',
        email: 'ana@example.com',
        talkTitle: 'Signals na prática',
        isGDE: true,
      });
      request.flush({ id: 'abc-123' });
    });

    it('should block the button and ignore a second submit while sending', () => {
      fillValid();
      const request = submit();

      expect(button('Enviar proposta').disabled).toBe(true);
      query('form').dispatchEvent(new Event('submit', { cancelable: true }));
      http.expectNone('/api/submissions');

      request.flush({ id: 'abc-123' });
    });

    it('should not send an invalid form', () => {
      query('form').dispatchEvent(new Event('submit', { cancelable: true }));
      http.expectNone('/api/submissions');
    });

    it('should replace the form with a confirmation showing the id', () => {
      fillValid();
      succeed('abc-123');

      expect(host.querySelector('form')).toBeNull();
      expect(host.textContent).toContain('abc-123');
    });

    it('should return to the initial state for another talk', () => {
      fillValid();
      Object.keys(VALID).forEach(leave);
      field(GDE).click();
      succeed();
      button('Submeter outra palestra').click();
      TestBed.tick();

      expectInitialState();
    });
  });

  describe('correcting errors and recovering from failures', () => {
    it.each([
      ['Nome', 'A', SUBMISSION_RULES.name.message],
      ['E-mail', 'ana', SUBMISSION_RULES.email.message],
      ['Título da palestra', 'Oi', SUBMISSION_RULES.talkTitle.message],
    ])(
      'should show the %s error only after leaving it, until corrected',
      (label, value, message) => {
        type(label, value);
        expect(errorOf(label)).toBeNull();

        leave(label);
        expect(errorOf(label)).toBe(message);

        type(label, VALID[label as keyof typeof VALID]);
        expect(errorOf(label)).toBeNull();
      },
    );

    it('should show the error of an empty field that was visited', () => {
      leave('Nome');
      expect(errorOf('Nome')).toBe(SUBMISSION_RULES.name.message);
    });

    it('should show API errors next to their fields until each one changes', () => {
      fillValid();
      reject([
        { field: 'email', messages: ['E-mail recusado.'] },
        { field: 'isGDE', messages: ['Resposta recusada.'] },
      ]);

      expect(errorOf('Nome')).toBeNull();
      expect(errorOf('E-mail')).toBe('E-mail recusado.');
      expect(errorOf(GDE)).toBe('Resposta recusada.');
      expect(host.querySelector('[role="alert"]')).not.toBeNull();
      expect(field('E-mail').value).toBe('ana@example.com');
      expect(button('Enviar proposta').disabled).toBe(false);

      type('E-mail', 'ana@example.org');
      expect(errorOf('E-mail')).toBeNull();
      expect(errorOf(GDE)).toBe('Resposta recusada.');

      field(GDE).click();
      TestBed.tick();
      expect(errorOf(GDE)).toBeNull();
    });

    it('should report a rejection whose errors match no field', () => {
      fillValid();
      reject([{ field: 'constructor', messages: ['Não prevista.'] }]);

      expect(query('[role="alert"]').textContent).toContain('recusada');
      Object.keys(VALID).forEach((label) => expect(errorOf(label)).toBeNull());
    });

    it('should keep the data after a failure and allow a new attempt', () => {
      fillValid();
      field(GDE).click();
      fail();

      expect(query('[role="alert"]').textContent).toContain('tente novamente');
      Object.entries(VALID).forEach(([label, value]) =>
        expect(field(label).value).toBe(value),
      );
      expect(field(GDE).checked).toBe(true);

      succeed('second-try');
      expect(host.querySelector('[role="alert"]')).toBeNull();
      expect(host.textContent).toContain('second-try');
    });

    it('should show markup as plain text', () => {
      fillValid();
      reject([{ field: 'name', messages: ['<b>recusado</b>'] }]);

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
      expect(status.textContent?.trim()).toBe('Enviando proposta…');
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

      button('Enviar proposta').focus();
      fail();
      expect(document.activeElement).toBe(query('[role="alert"]'));
    });

    it('should focus the name when starting another talk', () => {
      fillValid();
      succeed();
      button('Submeter outra palestra').click();
      TestBed.tick();
      expect(document.activeElement).toBe(field('Nome'));
    });
  });

  describe('navigating to the dashboard', () => {
    function expectDashboardLink(): void {
      const link = query<HTMLAnchorElement>('nav a');
      expect(link.textContent?.trim()).toBe('Ver palestras submetidas');
      expect(link.getAttribute('href')).toBe('/dashboard');
      expect(link.closest('form')).toBeNull();
    }

    it('should offer the link while the form is invalid', () => {
      expect(button('Enviar proposta').disabled).toBe(true);
      expectDashboardLink();
    });

    it('should offer the link next to the confirmation', () => {
      fillValid();
      succeed();
      expectDashboardLink();
    });
  });
});
