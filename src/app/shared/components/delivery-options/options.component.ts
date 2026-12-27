import { CurrencyPipe } from '@angular/common';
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
import { DeliveryOption } from '../../../core/models/checkout';
import { LookupService } from '../../../core/services/lookup/lookup.service';

@Component({
  selector: 'app-options',
  templateUrl: './options.component.html',
  styleUrls: ['./options.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe],
  encapsulation: ViewEncapsulation.Emulated,
})
export class OptionsComponent {
  initialData = input<DeliveryOption | undefined>();
  submitTrigger = input<number>(0);

  optionSelected = output<DeliveryOption>();
  formValidity = output<boolean>();

  protected readonly selectedOption = linkedSignal(() => this.initialData());
  protected readonly deliveryOptions = inject(LookupService).deliveryOptions;

  constructor() {
    effect(() => this.formValidity.emit(!!this.selectedOption()));

    effect(() => {
      const trigger = this.submitTrigger();
      if (trigger) {
        this.onSubmit();
      }
    });
  }

  protected selectOption(option: DeliveryOption): void {
    this.selectedOption.set(option);
    this.optionSelected.emit(option);
  }

  protected isSelected(optionId: string): boolean {
    return this.selectedOption()?.id === optionId;
  }

  private onSubmit(): void {
    const option = this.selectedOption();
    if (option) this.optionSelected.emit(option);
  }
}
