import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth/auth.service';
import { EyeIconComponent } from '../../../shared/components/icons/eye-icon/eye-icon.component';
import { getFormErrorMessage, hasFormError } from '../../../shared/utils/validators.util';

function newPasswordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPwd = group.get('newPassword')?.value;
  const confirm = group.get('confirmNewPassword')?.value;
  if (!newPwd || !confirm) return null;
  return newPwd === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-forgot-password-page',
  templateUrl: './forgot-password-page.component.html',
  styleUrls: ['./forgot-password-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, EyeIconComponent],
  encapsulation: ViewEncapsulation.Emulated,
})
export class ForgotPasswordPageComponent {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  protected readonly showCurrent = signal(false);
  protected readonly showNew = signal(false);
  protected readonly showConfirmNew = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.group(
    {
      email: ['', [Validators.required, Validators.email]],
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]],
      confirmNewPassword: ['', Validators.required],
    },
    { validators: newPasswordMatchValidator }
  );

  protected hasError(field: string): boolean {
    return hasFormError(this.form.get(field));
  }

  protected getErrorMessage(field: string): string {
    return getFormErrorMessage(this.form.get(field));
  }

  protected get hasPasswordMismatch(): boolean {
    const confirm = this.form.get('confirmNewPassword');
    return !!(confirm?.touched && this.form.hasError('passwordMismatch'));
  }

  protected handleSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const { email, currentPassword, newPassword } = this.form.value;

    this.authService
      .updatePassword(email!.trim(), currentPassword!, newPassword!)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.submitted.set(true);
        },
        error: (err: { message?: string }) => {
          this.error.set(err.message ?? 'Password update failed. Please try again.');
          this.loading.set(false);
        },
      });
  }
}
