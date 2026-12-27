import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, timer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { AdminOrderService } from './admin-order.service';
import { AdminOrderApi } from '../../models/admin-order';
import { TableColumnDef } from '../../../shared/components/data-table/data-table.component';

@Injectable()
export class AdminOrderListService {
  private readonly adminOrderService = inject(AdminOrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  // Pass-through reads so the template only needs one service reference
  readonly isLoading = this.adminOrderService.isLoading;
  readonly statusOptions = this.adminOrderService.statusOptions;

  // Client-side pagination (backend /order/admin/all returns all matching orders)
  private readonly currentPageSignal = signal(0);
  private readonly pageSizeSignal = signal(10);

  readonly currentPage = this.currentPageSignal.asReadonly();
  readonly pageSize = this.pageSizeSignal.asReadonly();
  readonly totalCount = computed(() => this.adminOrderService.orders().length);
  readonly pagedOrders = computed(() => {
    const page = this.currentPageSignal();
    const size = this.pageSizeSignal();
    return this.adminOrderService.orders().slice(page * size, (page + 1) * size);
  });

  // Filter state
  readonly searchControl = new FormControl('');
  readonly statusFilter = signal('ALL');

  // Confirmation / feedback
  readonly showDeleteConfirm = signal(false);
  readonly deleteMessage = signal<{ ok: boolean; text: string } | null>(null);

  // Column definitions — the table component computes totals / pagination internally
  readonly columns: TableColumnDef[] = [
    { key: 'orderNumber', header: 'Order #', cellClass: 'td--mono' },
    {
      key: 'customer',
      header: 'Customer',
      cellClass: 'td--name',
      value: (row) => (row as AdminOrderApi).customerInfo?.name ?? '—',
    },
    { key: 'orderStatus', header: 'Status' },
    { key: 'totalAmount', header: 'Total', cellClass: 'td--price' },
    { key: 'createdAt', header: 'Date' },
    { key: 'actions', header: '' },
  ];

  constructor() {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
        switchMap((value) => {
          this.currentPageSignal.set(0);
          this.adminOrderService.loadOrders({ search: value ?? '', page: 0 });
          return [];
        })
      )
      .subscribe();
  }

  load(): void {
    this.currentPageSignal.set(0);
    this.statusFilter.set('ALL');
    this.searchControl.setValue('', { emitEvent: false });
    this.adminOrderService.loadOrders({ status: undefined, search: undefined });
  }

  goToPage(page: number): void {
    this.currentPageSignal.set(page);
    this.syncUrl({ page, size: this.pageSizeSignal() });
  }

  changePageSize(size: number): void {
    this.pageSizeSignal.set(size);
    this.currentPageSignal.set(0);
    this.syncUrl({ page: 0, size });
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

  onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.statusFilter.set(value);
    this.currentPageSignal.set(0);
    this.adminOrderService.loadOrders({
      status: value === 'ALL' ? undefined : value,
    });
  }

  openDeleteConfirm(): void {
    this.showDeleteConfirm.set(true);
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
  }

  executeDeleteStale(): void {
    this.showDeleteConfirm.set(false);
    this.adminOrderService.deleteStale().subscribe({
      next: (msg) => {
        this.deleteMessage.set({ ok: true, text: msg });
        this.adminOrderService.loadOrders({ page: 0 });
        timer(5000)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(() => this.deleteMessage.set(null));
      },
      error: () => {
        this.deleteMessage.set({ ok: false, text: 'Failed to delete stale orders.' });
        timer(5000)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(() => this.deleteMessage.set(null));
      },
    });
  }
}
