import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { PaymentMethod } from '../../../core/models/checkout';
import { CreditCardIconComponent } from '../icons/credit-card-icon/credit-card-icon.component';
import { BanknoteIconComponent } from '../icons/banknote-icon/banknote-icon.component';
import { LookupService } from '../../../core/services/lookup/lookup.service';

@Component({
  selector: 'app-payment-options',
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.Emulated,
  imports: [CreditCardIconComponent, BanknoteIconComponent],
})
export class PaymentMethodComponent {
  initialData = input<PaymentMethod | undefined>();
  submitTrigger = input<number>(0);

  methodSelected = output<PaymentMethod>();
  formValidity = output<boolean>();

  protected readonly selectedMethod = linkedSignal(() => this.initialData());
  protected readonly paymentMethods = inject(LookupService).paymentMethods;

  constructor() {
    effect(() => this.formValidity.emit(!!this.selectedMethod()));

    effect(() => {
      const trigger = this.submitTrigger();
      if (trigger > 0) {
        this.onSubmit();
      }
    });
  }

  protected selectMethod(method: PaymentMethod): void {
    this.selectedMethod.set(method);
    this.methodSelected.emit(method);
  }

  protected isSelected(methodId: string): boolean {
    return this.selectedMethod()?.id === methodId;
  }

  protected getSelectedMethod(): PaymentMethod | undefined {
    return this.selectedMethod();
  }

  private onSubmit(): void {
    const method = this.selectedMethod();
    if (method) this.methodSelected.emit(method);
  }
}
