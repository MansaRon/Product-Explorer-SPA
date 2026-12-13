import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, timer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { AdminProductService } from './admin-product.service';
import { AdminCategoryService } from './admin-category.service';
import { Product } from '../../models/product';
import { TableColumnDef } from '../../../shared/components/data-table/data-table.component';

@Injectable()
export class AdminProductListService {
  private readonly adminProductService = inject(AdminProductService);
  private readonly adminCategoryService = inject(AdminCategoryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  readonly products = this.adminProductService.products;
  readonly totalCount = this.adminProductService.totalCount;
  readonly isLoading = this.adminProductService.isLoading;
  readonly categories = this.adminCategoryService.activeCategories;

  readonly currentPage = computed(() => this.adminProductService.currentParams().page ?? 0);
  readonly pageSize = computed(() => this.adminProductService.currentParams().size ?? 20);

  readonly searchControl = new FormControl('');
  readonly categoryFilter = signal('');

  readonly showDeleteConfirm = signal(false);
  readonly pendingProductId = signal<string | null>(null);
  readonly actionMessage = signal<{ ok: boolean; text: string } | null>(null);

  readonly columns: TableColumnDef[] = [
    { key: 'thumbnail', header: '' },
    { key: 'title', header: 'Product', cellClass: 'td--name' },
    { key: 'category', header: 'Category' },
    { key: 'price', header: 'Price', cellClass: 'td--price' },
    { key: 'quantity', header: 'Stock' },
    { key: 'rate', header: 'Rating' },
    { key: 'actions', header: '', cellClass: 'td--action' },
  ];

  constructor() {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
        switchMap((value) => {
          this.adminProductService.loadProducts({ search: value ?? '', page: 0 });
          return [];
        })
      )
      .subscribe();
  }

  load(): void {
    const { page, size } = this.urlPageParams(20);
    this.categoryFilter.set('');
    this.searchControl.setValue('', { emitEvent: false });
    this.adminProductService.loadProducts({ page, size, search: undefined, category: undefined });
  }

  goToPage(page: number): void {
    this.adminProductService.loadProducts({ page });
    this.syncUrl({ page, size: this.pageSize() });
  }

  changePageSize(size: number): void {
    this.adminProductService.loadProducts({ size, page: 0 });
    this.syncUrl({ page: 0, size });
  }

  private urlPageParams(defaultSize: number): { page: number; size: number } {
    const q = this.router.parseUrl(this.router.url).queryParams;
    return { page: +(q['page'] ?? 0), size: +(q['size'] ?? defaultSize) };
  }

  private syncUrl(params: { page: number; size: number }): void {
    const tree = this.router.parseUrl(this.router.url);
    tree.queryParams = {
      ...tree.queryParams,
      page: String(params.page),
      size: String(params.size),
    };
    this.location.replaceState(tree.toString());
  }

  onCategoryChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.categoryFilter.set(value);
    this.adminProductService.loadProducts({ category: value || undefined, page: 0 });
  }

  openDeleteConfirm(productId: string): void {
    this.pendingProductId.set(productId);
    this.showDeleteConfirm.set(true);
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.pendingProductId.set(null);
  }

  executeDelete(): void {
    const id = this.pendingProductId();
    if (!id) return;
    this.showDeleteConfirm.set(false);
    this.pendingProductId.set(null);
    this.adminProductService.deleteProduct(id).subscribe({
      next: () => {
        this.adminProductService.loadProducts({ page: 0 });
        this.flash(true, 'Product deleted successfully.');
      },
      error: () => this.flash(false, 'Failed to delete product.'),
    });
  }

  asProduct(row: unknown): Product {
    return row as Product;
  }

  stockLabel(quantity: number): string {
    if (quantity === 0) return 'Out of stock';
    if (quantity <= 10) return `Low (${quantity})`;
    return `In stock (${quantity})`;
  }

  stockClass(quantity: number): string {
    if (quantity === 0) return 'stock-badge--out';
    if (quantity <= 10) return 'stock-badge--low';
    return 'stock-badge--in';
  }

  private flash(ok: boolean, text: string): void {
    this.actionMessage.set({ ok, text });
    timer(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.actionMessage.set(null));
  }
}
