import { createComponentFactory, Spectator, SpyObject } from '@ngneat/spectator/jest';
import { mockProvider } from '@ngneat/spectator/jest';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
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

  // Shared writable signals so mock service methods can drive linked/computed signal updates.
  const filterParamsSignal = signal<FilterParams>({ ...defaultFilterParams });
  const currentPageSignal = signal(0);
  const pageSizeSignal = signal(20);
  const totalPagesSignal = signal(1);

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
        currentPage: currentPageSignal,
        pageSize: pageSizeSignal,
        totalCount: signal(2),
        totalPages: totalPagesSignal,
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
        goToPage: jest.fn((page: number) => currentPageSignal.set(page)),
        changePageSize: jest.fn((size: number) => pageSizeSignal.set(size)),
        retryLoad: jest.fn(),
      }),
      mockProvider(FavouriteService, {
        isFavorite: jest.fn().mockReturnValue(false),
        toggleFavorite: jest.fn(),
      }),
      mockProvider(Router, {
        url: '/catalog',
        parseUrl: jest.fn().mockReturnValue({
          queryParams: {},
          toString: jest.fn().mockReturnValue('/catalog?page=0&size=20'),
        }),
      }),
      mockProvider(Location, {
        replaceState: jest.fn(),
      }),
    ],
    shallow: true,
    detectChanges: false,
  });

  beforeEach(() => {
    filterParamsSignal.set({ ...defaultFilterParams });
    currentPageSignal.set(0);
    pageSizeSignal.set(20);
    totalPagesSignal.set(1);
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

  describe('Pagination', () => {
    describe('visiblePages', () => {
      it('should return all pages when total is 7 or fewer', () => {
        totalPagesSignal.set(5);
        expect(spectator.component['visiblePages']()).toEqual([0, 1, 2, 3, 4]);
      });

      it('should return all pages when total equals exactly 7', () => {
        totalPagesSignal.set(7);
        expect(spectator.component['visiblePages']()).toEqual([0, 1, 2, 3, 4, 5, 6]);
      });

      it('should show right ellipsis when on first pages with many total pages', () => {
        totalPagesSignal.set(10);
        currentPageSignal.set(0);
        expect(spectator.component['visiblePages']()).toEqual([0, 1, 2, null, 9]);
      });

      it('should show ellipsis on both sides when on a middle page', () => {
        totalPagesSignal.set(10);
        currentPageSignal.set(5);
        expect(spectator.component['visiblePages']()).toEqual([0, null, 3, 4, 5, 6, 7, null, 9]);
      });

      it('should show left ellipsis when on last pages with many total pages', () => {
        totalPagesSignal.set(10);
        currentPageSignal.set(9);
        expect(spectator.component['visiblePages']()).toEqual([0, null, 7, 8, 9]);
      });

      it('should not add left ellipsis when range starts at page 1', () => {
        totalPagesSignal.set(10);
        currentPageSignal.set(1);
        // rangeStart = max(1, -1) = 1, no left ellipsis
        expect(spectator.component['visiblePages']()).toEqual([0, 1, 2, 3, null, 9]);
      });

      it('should not add right ellipsis when range ends at second-to-last page', () => {
        totalPagesSignal.set(10);
        currentPageSignal.set(8);
        // rangeEnd = min(8, 10) = 8, no right ellipsis
        expect(spectator.component['visiblePages']()).toEqual([0, null, 6, 7, 8, 9]);
      });
    });

    describe('goToPage', () => {
      it('should call productService.goToPage with the correct page', () => {
        spectator.component['goToPage'](3);
        expect(productService.goToPage).toHaveBeenCalledWith(3);
      });

      it('should update currentPage signal after navigation', () => {
        spectator.component['goToPage'](2);
        expect(spectator.component['currentPage']()).toBe(2);
      });
    });

    describe('changePageSize', () => {
      it('should call productService.changePageSize with the correct size', () => {
        spectator.component['changePageSize'](40);
        expect(productService.changePageSize).toHaveBeenCalledWith(40);
      });

      it('should update pageSize signal', () => {
        spectator.component['changePageSize'](10);
        expect(spectator.component['pageSize']()).toBe(10);
      });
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
