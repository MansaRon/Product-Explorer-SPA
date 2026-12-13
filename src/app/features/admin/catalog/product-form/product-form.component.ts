import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminProductFormService } from '../../../../core/services/admin/admin-product-form.service';
import { LoaderComponent } from '../../../../shared/components/loader/loader.component';

@Component({
  selector: 'app-admin-product-form',
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AdminProductFormService],
  imports: [ReactiveFormsModule, RouterLink, LoaderComponent],
  encapsulation: ViewEncapsulation.Emulated,
})
export class ProductFormComponent implements OnInit, OnDestroy {
  protected readonly forms = inject(AdminProductFormService);

  private readonly fileInputEl = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  ngOnInit(): void {
    if (this.forms.isEditMode && this.forms.productId) {
      this.forms.adminProductService.loadProduct(this.forms.productId);
    }
  }

  ngOnDestroy(): void {
    this.forms.revokePreviewUrls();
    this.forms.adminProductService.clearSelectedProduct();
  }

  protected clearAllFiles(): void {
    this.forms.clearFiles();
    const el = this.fileInputEl();
    if (el) el.nativeElement.value = '';
  }
}
