import { HttpClient } from '@angular/common/http';
import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import { Product, RatingDTO, Review } from '../../models/product';
import { skipForbiddenRedirect } from '../interceptor/error/error.interceptor';
import { FilterParams, SortField, SortOrder } from '../../models/filter-params';
import { initialFilterParams } from '../../const/filter-params';
import { ApiResponse, PagedData } from '../../models/api-response';
import { catchError, map, Observable, of } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly httpClient = inject(HttpClient);
  private readonly destryRef = inject(DestroyRef);

  private readonly productsSignal = signal<Product[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly filterParamsSignal = signal<FilterParams>(initialFilterParams);
  private readonly currentPageSignal = signal(0);
  private readonly pageSizeSignal = signal(20);
  private readonly totalCountSignal = signal(0);

  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly filterParams = this.filterParamsSignal.asReadonly();
  readonly currentPage = this.currentPageSignal.asReadonly();
  readonly pageSize = this.pageSizeSignal.asReadonly();
  readonly totalCount = this.totalCountSignal.asReadonly();
  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCountSignal() / this.pageSizeSignal()))
  );
  readonly hasMore = computed(() => this.productsSignal().length < this.totalCountSignal());

  readonly products = this.productsSignal.asReadonly();

  readonly categories = computed(() => {
    const products = this.productsSignal();
    const uniqueCategories = new Set(products.map((p) => p.category));
    return Array.from(uniqueCategories).sort();
  });

  constructor() {
    effect(() => {
      const params = this.filterParamsSignal();
      const page = this.currentPageSignal();
      const size = this.pageSizeSignal();
      this.fetchProducts(params, page, size);
    });
  }

  private fetchProducts(params: FilterParams, page: number, size: number): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    // Build query params — only send non-default values
    const query: Record<string, string | number> = { page, size };
    if (params.searchTerm) query['search'] = params.searchTerm;
    if (params.category) query['category'] = params.category;
    if (params.minPrice > 0) query['minPrice'] = params.minPrice;
    if (params.maxPrice < Number.MAX_SAFE_INTEGER) query['maxPrice'] = params.maxPrice;
    if (params.sortBy) query['sortBy'] = params.sortBy;
    if (params.sortOrder) query['sortOrder'] = params.sortOrder;

    this.httpClient
      .get<ApiResponse<PagedData<Product> | Product[]>>('/products', { params: query })
      .pipe(
        map((response) => this.extractProducts(response)),
        takeUntilDestroyed(this.destryRef),
        catchError((error) => {
          this.errorSignal.set('Failed to load products. Please try again.');
          console.error('Error loading products:', error);
          return of({ products: [] as Product[], totalCount: 0 });
        })
      )
      .subscribe((result) => {
        if (page === 0) {
          this.productsSignal.set(result.products);
        } else {
          this.productsSignal.update((existing) => [...existing, ...result.products]);
        }
        this.totalCountSignal.set(result.totalCount);
        this.loadingSignal.set(false);
      });
  }

  getProductById(id: string): Product | undefined {
    return this.productsSignal().find((p) => p.id === id);
  }

  fetchProductById(id: string): Observable<Product> {
    return this.httpClient
      .get<ApiResponse<Product>>(`/products/${id}`)
      .pipe(map((response) => this.normalise(response.data)));
  }

  submitReview(productId: string, body: RatingDTO): Observable<Review> {
    return this.httpClient
      .post<ApiResponse<Review>>(`/products/${productId}/reviews`, body, {
        context: skipForbiddenRedirect(),
      })
      .pipe(map((r) => r.data));
  }

  updateSearchTerm(searchTerm: string): void {
    this.currentPageSignal.set(0);
    this.filterParamsSignal.update((params) => ({ ...params, searchTerm }));
  }

  updateCategory(category: string): void {
    this.currentPageSignal.set(0);
    this.filterParamsSignal.update((params) => ({ ...params, category }));
  }

  updatePriceRange(minPrice: number, maxPrice: number): void {
    this.currentPageSignal.set(0);
    this.filterParamsSignal.update((params) => ({ ...params, minPrice, maxPrice }));
  }

  updateSort(sortBy: SortField, sortOrder: SortOrder): void {
    this.currentPageSignal.set(0);
    this.filterParamsSignal.update((params) => ({ ...params, sortBy, sortOrder }));
  }

  goToPage(page: number): void {
    this.currentPageSignal.set(page);
  }

  changePageSize(size: number): void {
    this.pageSizeSignal.set(size);
    this.currentPageSignal.set(0);
  }

  resetFilters(): void {
    this.currentPageSignal.set(0);
    this.filterParamsSignal.set(initialFilterParams);
  }

  loadNextPage(): void {
    if (this.loadingSignal() || !this.hasMore()) return;
    this.currentPageSignal.update((p) => p + 1);
  }

  retryLoad(): void {
    const p = this.filterParamsSignal();
    this.fetchProducts(p, this.currentPageSignal(), this.pageSizeSignal());
  }

  private extractProducts(response: ApiResponse<PagedData<Product> | Product[]> | Product[]): {
    products: Product[];
    totalCount: number;
  } {
    if (Array.isArray(response)) {
      const products = response.map((p) => this.normalise(p));
      return { products, totalCount: products.length };
    }

    const data = response.data;

    if (Array.isArray(data)) {
      const products = data.map((p) => this.normalise(p));
      return { products, totalCount: products.length };
    }

    const products = (data.products ?? []).map((p) => this.normalise(p));
    const totalCount = (data as PagedData<Product>).totalElements ?? products.length;
    return { products, totalCount };
  }

  private normalise(product: Product): Product {
    return {
      ...product,
      rate: parseFloat(String(product.rate)),
    };
  }

  // instead of showing errors and asking to retry, angular can automatically retry the request when the user is back online.
  // This is done using the `fromEvent` operator to listen for the `online` event and retrying the request after a delay.
  // placeOrder(order: any): Observable<any> {
  //   return this.httpClient.post('', order).pipe(
  //     retryWhen(errors =>
  //       errors.pipe(
  //         mergeMap((error: any) => {
  //           if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
  //             return throwError(() => error);
  //           }

  //           return fromEvent(window, 'online').pipe(
  //             mergeMap(() => timer(1000))
  //           )
  //         })
  //       )
  //     ),
  //     catchError((error: any) => throwError(() => error))
  //   );
  // }
}
