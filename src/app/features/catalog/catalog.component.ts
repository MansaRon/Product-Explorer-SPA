import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  linkedSignal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { ErrorMessageComponent } from '../../shared/components/error-message/error-message.component';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ProductService } from '../../core/services/product/product.service';
import { FavouriteService } from '../../core/services/favourite/favourite.service';
import { SortField, SortOrder } from '../../core/models/filter-params';

@Component({
  selector: 'app-catalog',
  templateUrl: './catalog.component.html',
  styleUrls: ['./catalog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    LoaderComponent,
    ErrorMessageComponent,
    ProductCardComponent,
    EmptyStateComponent,
  ],
  encapsulation: ViewEncapsulation.Emulated,
})
export class CatalogComponent implements AfterViewInit {
  private readonly sentinelRef = viewChild<ElementRef<HTMLElement>>('scrollSentinel');

  private readonly productService = inject(ProductService);
  private readonly favouriteService = inject(FavouriteService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly products = this.productService.products;
  protected readonly categories = this.productService.categories;
  protected readonly loading = this.productService.loading;
  protected readonly error = this.productService.error;
  protected readonly filterParams = this.productService.filterParams;
  protected readonly totalCount = this.productService.totalCount;
  protected readonly hasMore = this.productService.hasMore;

  protected readonly searchTerm = linkedSignal(() => this.filterParams().searchTerm);
  protected readonly selectedCategory = linkedSignal(() => this.filterParams().category);
  protected readonly selectedSort = linkedSignal<SortField>(() => this.filterParams().sortBy);
  protected readonly selectedOrder = linkedSignal<SortOrder>(() => this.filterParams().sortOrder);

  ngAfterViewInit(): void {
    const el = this.sentinelRef()?.nativeElement;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && this.hasMore() && !this.loading()) {
          this.productService.loadNextPage();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  protected onSearchChange(value: string): void {
    this.productService.updateSearchTerm(value);
  }

  protected onCategoryChange(value: string): void {
    this.productService.updateCategory(value);
  }

  protected onSortChange(value: string): void {
    this.productService.updateSort(value as SortField, this.selectedOrder());
  }

  protected onOrderChange(value: string): void {
    this.productService.updateSort(this.selectedSort(), value as SortOrder);
  }

  protected resetFilters(): void {
    this.productService.resetFilters();
  }

  protected isFavorite(productId: string): boolean {
    return this.favouriteService.isFavorite(productId);
  }

  protected toggleFavorite(productId: string): void {
    this.favouriteService.toggleFavorite(productId);
  }

  protected handleRetry(): void {
    this.productService.retryLoad();
  }
}
