import { Route } from '@angular/router';
import { CfpDashboardComponent } from './cfp-dashboard/cfp-dashboard.component';
import { EventPage } from './event/event-page';
import { SubmissionPage } from './submission/submission-page';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: 'talks/new' },
  {
    path: 'talks/new',
    title: 'Submeter palestra',
    component: SubmissionPage,
  },
  {
    path: 'event/new',
    title: 'Cadastro de Evento',
    component: EventPage,
  },
  {
    path: 'dashboard',
    title: 'Palestras submetidas',
    component: CfpDashboardComponent,
  },
];
