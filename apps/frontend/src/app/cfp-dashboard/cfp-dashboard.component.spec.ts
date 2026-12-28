import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { SubmissionSummaryDTO } from 'shared-types';
import { CfpDashboardComponent } from './cfp-dashboard.component';

const ANA: SubmissionSummaryDTO = {
  id: 'id-ana',
  name: 'Ana Souza',
  talkTitle: 'Signals na prática',
  isGDE: true,
};
const JOAO: SubmissionSummaryDTO = {
  id: 'id-joao',
  name: 'João Lima',
  talkTitle: 'Acessibilidade na web',
  isGDE: false,
};
const EMPTY_MESSAGE = 'Ainda não há palestras submetidas.';

describe('CfpDashboardComponent', () => {
  let fixture: ComponentFixture<CfpDashboardComponent>;
  let host: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CfpDashboardComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CfpDashboardComponent);
    host = fixture.nativeElement;
    TestBed.tick();
  });

  afterEach(() => http.verify());

  function request() {
    return http.expectOne({ method: 'GET', url: '/api/submissions' });
  }

  function load(submissions: SubmissionSummaryDTO[]): void {
    request().flush(submissions);
    TestBed.tick();
  }

  function fail(): void {
    request().error(new ProgressEvent('error'));
    TestBed.tick();
  }

  function status(): string | undefined {
    return host.querySelector('[role="status"]')?.textContent?.trim();
  }

  function texts(selector: string): (string | undefined)[] {
    return Array.from(host.querySelectorAll(selector)).map((element) =>
      element.textContent?.trim(),
    );
  }

  describe('listing the submissions', () => {
    it('should start loading, with an empty list', () => {
      expect(fixture.componentInstance.submissions()).toEqual([]);
      expect(fixture.componentInstance.situation()).toBe('loading');
      expect(host.querySelector('ul')).toBeNull();
      expect(host.textContent).not.toContain(EMPTY_MESSAGE);
      request();
    });

    it('should show each submission, in the order received', () => {
      load([JOAO, ANA]);

      expect(fixture.componentInstance.submissions()).toEqual([JOAO, ANA]);
      expect(fixture.componentInstance.situation()).toBe('loaded');
      expect(texts('li h2')).toEqual([JOAO.talkTitle, ANA.talkTitle]);
      expect(texts('li dt')).toEqual([
        'Palestrante',
        'GDE',
        'Palestrante',
        'GDE',
      ]);
      expect(texts('li dd')).toEqual(['João Lima', 'Não', 'Ana Souza', 'Sim']);
    });

    it('should expose the submissions as a named list', () => {
      load([ANA]);

      const list = host.querySelector('ul');
      expect(list?.getAttribute('role')).toBe('list');
      const label = list?.getAttribute('aria-labelledby');
      expect(host.querySelector(`#${label}`)?.textContent?.trim()).toBe(
        'Palestras submetidas',
      );
    });

    it('should tell the total', () => {
      load([JOAO, ANA]);
      expect(status()).toBe('2 palestras submetidas');
    });

    it('should tell the total of a single submission', () => {
      load([ANA]);
      expect(status()).toBe('1 palestra submetida');
    });

    it('should tell that there are no submissions', () => {
      load([]);
      expect(status()).toBe(EMPTY_MESSAGE);
      expect(host.querySelector('ul')).toBeNull();
    });

    it('should not take a failure for an empty list', () => {
      fail();
      expect(fixture.componentInstance.situation()).toBe('error');
      expect(host.textContent).not.toContain(EMPTY_MESSAGE);
    });

    it('should show markup as plain text', () => {
      load([{ ...ANA, name: '<b>Ana</b>', talkTitle: '<i>Signals</i>' }]);

      expect(texts('li h2')).toEqual(['<i>Signals</i>']);
      expect(texts('li dd')).toEqual(['<b>Ana</b>', 'Sim']);
      expect(host.querySelector('li b, li i')).toBeNull();
    });
  });

  describe('navigating to the form', () => {
    it.each<[string, () => void]>([
      ['loading', () => void request()],
      ['listing submissions', () => load([ANA])],
      ['the list is empty', () => load([])],
      ['showing an error', () => fail()],
    ])('should offer the link while %s', (_situation, reach) => {
      reach();
      const link = host.querySelector('nav a');
      expect(link?.textContent?.trim()).toBe('Submeter palestra');
      expect(link?.getAttribute('href')).toBe('/');
    });
  });

  describe('waiting and recovering from failures', () => {
    const alert = () => host.querySelector('[role="alert"]');

    function retry(): void {
      const button = host.querySelector('button');
      expect(button?.textContent?.trim()).toBe('Tentar novamente');
      button?.focus();
      button?.click();
      TestBed.tick();
    }

    function expectFailure(): void {
      expect(alert()?.textContent?.trim()).toBe(
        'Não foi possível carregar as palestras. Verifique sua conexão e tente novamente.',
      );
      expect(status()).toBe('');
    }

    it('should announce the progress in the status region', () => {
      const region = host.querySelector('[role="status"]');
      expect(status()).toBe('Carregando palestras…');
      expect(alert()).toBeNull();

      load([ANA]);
      expect(host.querySelector('[role="status"]')).toBe(region);
    });

    it('should report a network failure', () => {
      fail();
      expectFailure();
    });

    it('should report an API failure', () => {
      request().flush(null, { status: 500, statusText: 'Server Error' });
      TestBed.tick();
      expectFailure();
    });

    it('should show the list after a successful new attempt', () => {
      fail();
      retry();

      expect(alert()).toBeNull();
      expect(host.querySelector('button')).toBeNull();
      expect(status()).toBe('Carregando palestras…');
      expect(document.activeElement).toBe(host.querySelector('h1'));

      load([ANA]);
      expect(status()).toBe('1 palestra submetida');
      expect(texts('li h2')).toEqual([ANA.talkTitle]);
    });

    it('should report a second failure', () => {
      fail();
      retry();
      fail();
      expectFailure();
    });

    describe('without an answer', () => {
      beforeEach(() => {
        // Replaces the component created with real timers and its request.
        http.match('/api/submissions');
        fixture.destroy();
        vi.useFakeTimers();
        fixture = TestBed.createComponent(CfpDashboardComponent);
        host = fixture.nativeElement;
        TestBed.tick();
      });

      afterEach(() => vi.useRealTimers());

      it('should give up after 15 seconds', () => {
        const pending = request();

        vi.advanceTimersByTime(14_999);
        TestBed.tick();
        expect(alert()).toBeNull();

        vi.advanceTimersByTime(1);
        TestBed.tick();
        expectFailure();
        expect(pending.cancelled).toBe(true);
      });
    });
  });
});
