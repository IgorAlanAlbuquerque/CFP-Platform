import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private isFirstPage = true;

  /**
   * The link that was followed is gone, so the focus goes to the new page's
   * title. The first page is left to the browser.
   */
  protected focusTitle(): void {
    if (this.isFirstPage) {
      this.isFirstPage = false;
      return;
    }
    afterNextRender(
      { write: () => this.host.nativeElement.querySelector('h1')?.focus() },
      { injector: this.injector },
    );
  }
}
