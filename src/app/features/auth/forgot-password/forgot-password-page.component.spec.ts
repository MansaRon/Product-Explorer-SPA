import { createComponentFactory, mockProvider, Spectator, SpyObject } from '@ngneat/spectator/jest';
import { of, throwError } from 'rxjs';
import { ForgotPasswordPageComponent } from './forgot-password-page.component';
import { AuthService } from '../../../core/services/auth/auth.service';

describe.skip(ForgotPasswordPageComponent.name, () => {
  let spectator: Spectator<ForgotPasswordPageComponent>;
  let authService: SpyObject<AuthService>;

  const createComponent = createComponentFactory({
    component: ForgotPasswordPageComponent,
    providers: [
      mockProvider(AuthService, {
        updatePassword: jest.fn().mockReturnValue(of(void 0)),
      }),
    ],
    shallow: true,
    detectChanges: false,
  });

  beforeEach(() => {
    spectator = createComponent();
    authService = spectator.inject(AuthService);
    jest.clearAllMocks();
  });

  it('should create', () => {
    expect(spectator.component).toBeTruthy();
  });

  it('should not call updatePassword when form is invalid', () => {
    spectator.component['handleSubmit']();
    expect(authService.updatePassword).not.toHaveBeenCalled();
  });

  it('should mark all fields as touched when submitting an invalid form', () => {
    spectator.component['handleSubmit']();
    const form = spectator.component['form'];
    expect(form.get('email')?.touched).toBe(true);
    expect(form.get('currentPassword')?.touched).toBe(true);
    expect(form.get('newPassword')?.touched).toBe(true);
    expect(form.get('confirmNewPassword')?.touched).toBe(true);
  });

  it('should not call updatePassword when passwords do not match', () => {
    spectator.component['form'].patchValue({
      email: 'jane@test.com',
      currentPassword: 'OldPass1!',
      newPassword: 'NewPass1!',
      confirmNewPassword: 'DifferentPass1!',
    });
    spectator.component['handleSubmit']();
    expect(authService.updatePassword).not.toHaveBeenCalled();
  });

  it('should detect password mismatch', () => {
    const form = spectator.component['form'];
    form.patchValue({
      newPassword: 'NewPass1!',
      confirmNewPassword: 'DifferentPass1!',
    });
    form.get('confirmNewPassword')?.markAsTouched();
    expect(spectator.component['hasPasswordMismatch']).toBe(true);
  });

  it('should call updatePassword with trimmed email and correct passwords on valid submit', () => {
    spectator.component['form'].patchValue({
      email: '  jane@test.com  ',
      currentPassword: 'OldPass1!',
      newPassword: 'NewPass1!',
      confirmNewPassword: 'NewPass1!',
    });
    spectator.component['handleSubmit']();
    expect(authService.updatePassword).toHaveBeenCalledWith(
      'jane@test.com',
      'OldPass1!',
      'NewPass1!'
    );
  });

  it('should set submitted to true on success', () => {
    spectator.component['form'].patchValue({
      email: 'jane@test.com',
      currentPassword: 'OldPass1!',
      newPassword: 'NewPass1!',
      confirmNewPassword: 'NewPass1!',
    });
    spectator.component['handleSubmit']();
    expect(spectator.component['submitted']()).toBe(true);
  });

  it('should set error signal when updatePassword fails', () => {
    authService.updatePassword.mockReturnValue(
      throwError(() => ({ message: 'Incorrect current password.' }))
    );
    spectator.component['form'].patchValue({
      email: 'jane@test.com',
      currentPassword: 'WrongPass1!',
      newPassword: 'NewPass1!',
      confirmNewPassword: 'NewPass1!',
    });
    spectator.component['handleSubmit']();
    expect(spectator.component['error']()).toBe('Incorrect current password.');
  });

  it('should reset loading to false on error', () => {
    authService.updatePassword.mockReturnValue(throwError(() => ({})));
    spectator.component['form'].patchValue({
      email: 'jane@test.com',
      currentPassword: 'WrongPass1!',
      newPassword: 'NewPass1!',
      confirmNewPassword: 'NewPass1!',
    });
    spectator.component['handleSubmit']();
    expect(spectator.component['loading']()).toBe(false);
  });

  it('should use fallback error message when server provides none', () => {
    authService.updatePassword.mockReturnValue(throwError(() => ({})));
    spectator.component['form'].patchValue({
      email: 'jane@test.com',
      currentPassword: 'OldPass1!',
      newPassword: 'NewPass1!',
      confirmNewPassword: 'NewPass1!',
    });
    spectator.component['handleSubmit']();
    expect(spectator.component['error']()).toBe('Password update failed. Please try again.');
  });
});
