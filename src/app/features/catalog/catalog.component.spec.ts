import { createComponentFactory, Spectator, SpyObject } from '@ngneat/spectator/jest';
import { mockProvider } from '@ngneat/spectator/jest';
import { signal } from '@angular/core';
import { CatalogComponent } from '../catalog/catalog.component';
import { ProductService } from '../../core/services/product/product.service';
import { FavouriteService } from '../../core/services/favourite/favourite.service';
import { FilterParams, SortField, SortOrder } from '../../core/models/filter-params';
import { Product } from '../../core/models/product';
import { fromPartial } from '@total-typescript/shoehorn';

const defaultFilterParams: FilterParams = {
  searchTerm: '',
  category: '',
  minPrice: 0,
  maxPrice: Number.MAX_SAFE_INTEGER,
  sortBy: 'title',
  sortOrder: 'asc',
};

describe(CatalogComponent.name, () => {
  let spectator: Spectator<CatalogComponent>;
  let productService: SpyObject<ProductService>;
  let favouriteService: SpyObject<FavouriteService>;

  const filterParamsSignal = signal<FilterParams>({ ...defaultFilterParams });
  const hasMoreSignal = signal(false);

  const mockProducts: Product[] = fromPartial([
    { id: '1', title: 'Wireless Headphones' },
    { id: '2', title: 'Laptop Stand' },
  ]);

  const createComponent = createComponentFactory({
    component: CatalogComponent,
    providers: [
      mockProvider(ProductService, {
        products: signal(mockProducts),
        categories: signal(['Electronics', 'Accessories']),
        loading: signal(false),
        error: signal(null),
        filterParams: filterParamsSignal,
        totalCount: signal(2),
        hasMore: hasMoreSignal,
        updateSearchTerm: jest.fn((term: string) =>
          filterParamsSignal.update((p) => ({ ...p, searchTerm: term }))
        ),
        updateCategory: jest.fn((category: string) =>
          filterParamsSignal.update((p) => ({ ...p, category }))
        ),
        updateSort: jest.fn((sortBy: SortField, sortOrder: SortOrder) =>
          filterParamsSignal.update((p) => ({ ...p, sortBy, sortOrder }))
        ),
        resetFilters: jest.fn(() => filterParamsSignal.set({ ...defaultFilterParams })),
        loadNextPage: jest.fn(),
        retryLoad: jest.fn(),
      }),
      mockProvider(FavouriteService, {
        isFavorite: jest.fn().mockReturnValue(false),
        toggleFavorite: jest.fn(),
      }),
    ],
    shallow: true,
    detectChanges: false,
  });

  beforeEach(() => {
    filterParamsSignal.set({ ...defaultFilterParams });
    hasMoreSignal.set(false);
    spectator = createComponent();
    productService = spectator.inject(ProductService);
    favouriteService = spectator.inject(FavouriteService);
    jest.clearAllMocks();
  });

  it('should create', () => {
    expect(spectator.component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with empty search term', () => {
      expect(spectator.component['searchTerm']()).toBe('');
    });

    it('should initialize with empty category', () => {
      expect(spectator.component['selectedCategory']()).toBe('');
    });

    it('should initialize with default sort', () => {
      expect(spectator.component['selectedSort']()).toBe('title');
      expect(spectator.component['selectedOrder']()).toBe('asc');
    });
  });

  describe('Search Functionality', () => {
    it('should update search term when input changes', () => {
      spectator.component['onSearchChange']('headphones');

      expect(spectator.component['searchTerm']()).toBe('headphones');
      expect(productService.updateSearchTerm).toHaveBeenCalledWith('headphones');
    });

    it('should clear search term when empty string', () => {
      spectator.component['onSearchChange']('test');
      spectator.component['onSearchChange']('');

      expect(spectator.component['searchTerm']()).toBe('');
      expect(productService.updateSearchTerm).toHaveBeenCalledWith('');
    });
  });

  describe('Category Filtering', () => {
    it('should update category when selection changes', () => {
      spectator.component['onCategoryChange']('Electronics');

      expect(spectator.component['selectedCategory']()).toBe('Electronics');
      expect(productService.updateCategory).toHaveBeenCalledWith('Electronics');
    });

    it('should handle empty category selection', () => {
      spectator.component['onCategoryChange']('');

      expect(spectator.component['selectedCategory']()).toBe('');
      expect(productService.updateCategory).toHaveBeenCalledWith('');
    });
  });

  describe('Sorting', () => {
    it('should update sort field', () => {
      spectator.component['onSortChange']('price');

      expect(spectator.component['selectedSort']()).toBe('price');
      expect(productService.updateSort).toHaveBeenCalledWith('price', 'asc');
    });

    it('should update sort order', () => {
      spectator.component['onOrderChange']('desc');

      expect(spectator.component['selectedOrder']()).toBe('desc');
      expect(productService.updateSort).toHaveBeenCalledWith('title', 'desc');
    });

    it('should update both sort field and order', () => {
      spectator.component['onSortChange']('rate');
      spectator.component['onOrderChange']('desc');

      expect(spectator.component['selectedSort']()).toBe('rate');
      expect(spectator.component['selectedOrder']()).toBe('desc');
      expect(productService.updateSort).toHaveBeenCalledWith('rate', 'desc');
    });
  });

  describe('Reset Filters', () => {
    it('should reset all filters', () => {
      spectator.component['onSearchChange']('test');
      spectator.component['onCategoryChange']('Electronics');
      spectator.component['onSortChange']('price');
      spectator.component['onOrderChange']('desc');

      spectator.component['resetFilters']();

      expect(spectator.component['searchTerm']()).toBe('');
      expect(spectator.component['selectedCategory']()).toBe('');
      expect(spectator.component['selectedSort']()).toBe('title');
      expect(spectator.component['selectedOrder']()).toBe('asc');
      expect(productService.resetFilters).toHaveBeenCalled();
    });
  });

  describe('Favorites', () => {
    it('should check if product is favorite', () => {
      favouriteService.isFavorite.mockReturnValue(true);

      const result = spectator.component['isFavorite']('1');

      expect(result).toBe(true);
      expect(favouriteService.isFavorite).toHaveBeenCalledWith('1');
    });

    it('should toggle favorite', () => {
      spectator.component['toggleFavorite']('1');

      expect(favouriteService.toggleFavorite).toHaveBeenCalledWith('1');
    });
  });

  describe('Error Handling', () => {
    it('should handle retry on error', () => {
      spectator.component['handleRetry']();

      expect(productService.retryLoad).toHaveBeenCalled();
    });
  });

  describe('Infinite Scroll', () => {
    it('should expose hasMore from service', () => {
      hasMoreSignal.set(true);
      expect(spectator.component['hasMore']()).toBe(true);
    });

    it('should not expose goToPage or changePageSize (replaced by infinite scroll)', () => {
      expect(
        (spectator.component as unknown as Record<string, unknown>)['goToPage']
      ).toBeUndefined();
      expect(
        (spectator.component as unknown as Record<string, unknown>)['changePageSize']
      ).toBeUndefined();
    });
  });

  describe('Data Display', () => {
    it.skip('should display products from service', () => {
      expect(spectator.component['products']()).toEqual(mockProducts);
    });

    it('should display categories from service', () => {
      expect(spectator.component['categories']()).toEqual(['Electronics', 'Accessories']);
    });

    it('should display loading state from service', () => {
      expect(spectator.component['loading']()).toBe(false);
    });

    it('should display error state from service', () => {
      expect(spectator.component['error']()).toBeNull();
    });
  });
});
