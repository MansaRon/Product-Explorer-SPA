import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { NgClass } from '@angular/common';
import { NotificationService } from '../../../core/services/notification/notification.service';

@Component({
  selector: 'app-notifications',
  imports: [NgClass],
  template: `
    <div class="notifications-host" aria-live="polite" aria-atomic="false">
      @for (n of notifications.all(); track n.id) {
        <div
          class="toast"
          [ngClass]="'toast--' + n.type"
          role="alert"
          data-testid="toast-notification"
        >
          <span class="toast__message">{{ n.message }}</span>
          <button
            class="toast__dismiss"
            (click)="notifications.dismiss(n.id)"
            aria-label="Dismiss notification"
            data-testid="toast-dismiss-btn"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .notifications-host {
        position: fixed;
        bottom: 1.5rem;
        right: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        z-index: 9999;
        pointer-events: none;
        max-width: 360px;
      }

      .toast {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.75rem 1rem;
        border-radius: var(--radius-md);
        border: 1px solid transparent;
        font-size: var(--font-size-sm);
        font-weight: 500;
        box-shadow: var(--shadow-md);
        pointer-events: all;
        animation: toast-in 0.2s ease-out;

        &--success {
          background-color: var(--color-success-tint);
          border-color: var(--color-success);
          color: var(--color-success);
        }
        &--error {
          background-color: var(--color-danger-tint);
          border-color: var(--color-danger);
          color: var(--color-danger);
        }
        &--warn {
          background-color: var(--color-warning-tint);
          border-color: var(--color-warning);
          color: var(--color-warning);
        }
        &--info {
          background-color: var(--color-info-tint);
          border-color: var(--color-info);
          color: var(--color-info);
        }
      }

      .toast__message {
        flex: 1;
        line-height: 1.4;
      }

      .toast__dismiss {
        background: none;
        border: none;
        cursor: pointer;
        font-size: 0.75rem;
        opacity: 0.6;
        padding: 0;
        flex-shrink: 0;
        color: inherit;

        &:hover {
          opacity: 1;
        }
      }

      @keyframes toast-in {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.Emulated,
})
export class NotificationsComponent {
  readonly notifications = inject(NotificationService);
}
