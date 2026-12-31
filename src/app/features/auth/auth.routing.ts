import { Routes } from '@angular/router';

export const AUTH: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./register/register-page.component').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'otp-confirmation',
    loadComponent: () =>
      import('./otp-confirmation/otp-confirmation-page.component').then(
        (m) => m.OtpConfirmationPageComponent
      ),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./forgot-password/forgot-password-page.component').then(
        (m) => m.ForgotPasswordPageComponent
      ),
  },
];
