import { Admin } from './app/admin';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(location.pathname.startsWith('/admin') ? Admin : App, appConfig)
  .catch((err) => console.error(err));
