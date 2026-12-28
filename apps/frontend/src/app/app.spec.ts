import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { appRoutes } from './app.routes';

describe('App', () => {
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(appRoutes),
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    host = fixture.nativeElement;
  });

  async function open(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    TestBed.tick();
  }

  const title = () => host.querySelector('h1');

  it('should render the routed content inside the main landmark', () => {
    expect(host.querySelectorAll('main')).toHaveLength(1);
    expect(host.querySelector('main router-outlet')).not.toBeNull();
  });

  it('should show a menu with exactly the three expected options', () => {
    const links = Array.from(
      host.querySelectorAll<HTMLAnchorElement>('nav a'),
      (link) => [link.textContent?.trim(), link.getAttribute('href')],
    );

    expect(links).toEqual([
      ['Cadastro de Evento', '/event/new'],
      ['Cadastro de Palestra', '/talks/new'],
      ['Dashboard', '/dashboard'],
    ]);
  });

  it('should redirect / to the talk registration page', async () => {
    await open('/');

    expect(TestBed.inject(Router).url).toBe('/talks/new');
    expect(host.querySelector('main app-submission-page')).not.toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('should open the event page by its address', async () => {
    await open('/event/new');

    expect(TestBed.inject(Router).url).toBe('/event/new');
    expect(host.querySelector('main app-event-page')).not.toBeNull();
    expect(document.title).toBe('Cadastro de Evento');
  });

  it('should open the dashboard by its address, without moving the focus', async () => {
    await open('/dashboard');

    expect(host.querySelector('main app-cfp-dashboard')).not.toBeNull();
    expect(document.title).toBe('Palestras submetidas');
    expect(document.activeElement).toBe(document.body);
  });

  it('should focus the title of each page reached by navigation', async () => {
    await open('/talks/new');

    await open('/dashboard');
    expect(title()?.textContent).toBe('Palestras submetidas');
    expect(document.activeElement).toBe(title());
    expect(document.title).toBe('Palestras submetidas');

    await open('/event/new');
    expect(title()?.textContent).toBe('Cadastro de Evento');
    expect(document.activeElement).toBe(title());
    expect(document.title).toBe('Cadastro de Evento');

    await open('/talks/new');
    expect(title()?.textContent).toBe('Submeter palestra');
    expect(document.activeElement).toBe(title());
    expect(document.title).toBe('Submeter palestra');
  });
});
