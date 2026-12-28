import { Route } from '@angular/router';
import { CfpDashboardComponent } from './cfp-dashboard/cfp-dashboard.component';
import { SubmissionPage } from './submission/submission-page';

export const appRoutes: Route[] = [
  { path: '', title: 'Submeter palestra', component: SubmissionPage },
  {
    path: 'dashboard',
    title: 'Palestras submetidas',
    component: CfpDashboardComponent,
  },
];
