export const environment = {
  production: false,
  /**
   * Base URL prepended to all relative HTTP requests by the baseUrlInterceptor.
   * Point this at your local or staging backend.
   */
  apiBaseUrl: 'http://localhost:8080/api/v1',

  /**
   * When true, MSW intercepts all API requests with realistic mock data so the
   * UI can run without cloning or starting the backend.
   * Run: npm run start:mock
   */
  mock: false,

  /**
   * Application name — useful for logging and display.
   */
  appName: 'MyApp (Dev)',
};
