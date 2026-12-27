import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { environment } from './environment';

async function bootstrap() {
  if (environment.mock) {
    const { worker } = await import('./mocks/browser');
    await worker.start({
      onUnhandledFrame: 'bypass',
      serviceWorker: { url: '/mockServiceWorker.js' },
    });
    console.info('[MSW] Mock service worker started. All API calls are intercepted.');
  }

  bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
}

bootstrap();
