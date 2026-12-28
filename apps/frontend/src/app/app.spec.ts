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

  it('should open the dashboard by its address, without moving the focus', async () => {
    await open('/dashboard');

    expect(host.querySelector('main app-cfp-dashboard')).not.toBeNull();
    expect(document.title).toBe('Palestras submetidas');
    expect(document.activeElement).toBe(document.body);
  });

  it('should not move the focus when the form is the first page', async () => {
    await open('/');

    expect(document.title).toBe('Submeter palestra');
    expect(document.activeElement).toBe(document.body);
  });

  it('should focus the title of each page reached by navigation', async () => {
    await open('/');

    await open('/dashboard');
    expect(title()?.textContent).toBe('Palestras submetidas');
    expect(document.activeElement).toBe(title());
    expect(document.title).toBe('Palestras submetidas');

    await open('/');
    expect(title()?.textContent).toBe('Submeter palestra');
    expect(document.activeElement).toBe(title());
    expect(document.title).toBe('Submeter palestra');
  });
});
