import supabase from './supabase';

export class ProductService {
  // Static cache variables
  static cacheCategories: any[] | null = null;
  static cacheProducts: any[] | null = null;

  static invalidateCache() {
    ProductService.cacheCategories = null;
    ProductService.cacheProducts = null;
  }

  // ==========================================
  // CATEGORY SERVICES
  // ==========================================

  static async getAllCategories() {
    if (ProductService.cacheCategories) {
      return ProductService.cacheCategories;
    }

    const { data: categories, error } = await supabase
      .from('Category')
      .select('*, Product(id)')
      .order('name');

    if (error) throw error;

    const formatted = (categories || []).map(cat => ({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
      _count: {
        products: cat.Product ? cat.Product.length : 0
      }
    }));

    ProductService.cacheCategories = formatted;
    return formatted;
  }

  static async createCategory(name: string, description?: string) {
    const { data: existing } = await supabase
      .from('Category')
      .select('*')
      .eq('name', name)
      .maybeSingle();

    if (existing) {
      throw new Error(`Category with name '${name}' already exists`);
    }

    const { data: category, error } = await supabase
      .from('Category')
      .insert({ name, description })
      .select()
      .single();

    if (error) throw error;
    
    // Invalidate caches
    ProductService.invalidateCache();
    return category;
  }

  static async updateCategory(id: number, name: string, description?: string) {
    const { data: existing } = await supabase
      .from('Category')
      .select('*')
      .eq('name', name)
      .neq('id', id)
      .maybeSingle();

    if (existing) {
      throw new Error(`Another category with name '${name}' already exists`);
    }

    const { data: category, error } = await supabase
      .from('Category')
      .update({ name, description })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Invalidate caches
    ProductService.invalidateCache();
    return category;
  }

  static async deleteCategory(id: number) {
    const { count } = await supabase
      .from('Product')
      .select('*', { count: 'exact', head: true })
      .eq('categoryId', id);

    if (count && count > 0) {
      throw new Error('Cannot delete category containing products. Reassign or delete the products first.');
    }

    const { error } = await supabase
      .from('Category')
      .delete()
      .eq('id', id);

    if (error) throw error;

    // Invalidate caches
    ProductService.invalidateCache();
    return true;
  }

  // ==========================================
  // PRODUCT SERVICES
  // ==========================================

  static async getAllProducts(filters: { categoryId?: number; isAvailable?: boolean }) {
    if (!ProductService.cacheProducts) {
      const { data: products, error } = await supabase
        .from('Product')
        .select('*, category:Category(*)')
        .order('name');

      if (error) throw error;

      // Fetch all order item quantities to compute dynamic ratings, excluding cancelled orders
      const { data: orderItems } = await supabase
        .from('OrderItem')
        .select('productId, quantity, order:Order(status)');

      const orderCountMap: { [productId: number]: number } = {};
      (orderItems || []).forEach((oi: any) => {
        if (oi.order && oi.order.status !== 'CANCELLED') {
          orderCountMap[oi.productId] = (orderCountMap[oi.productId] || 0) + oi.quantity;
        }
      });

      const productsWithRating = (products || []).map(p => {
        const orderCount = orderCountMap[p.id] || 0;
        // Map quantity ordered to a 1 to 5 star rating
        let rating = 3; // default baseline
        if (orderCount >= 10) rating = 5;
        else if (orderCount >= 4) rating = 4;
        else if (orderCount >= 1) rating = 3;
        else rating = 2; // unsold items get 2 stars

        return {
          ...p,
          orderCount,
          rating
        };
      });

      ProductService.cacheProducts = productsWithRating;
    }

    let list = ProductService.cacheProducts;

    if (filters.categoryId !== undefined) {
      list = list.filter(p => p.categoryId === filters.categoryId);
    }

    if (filters.isAvailable !== undefined) {
      list = list.filter(p => p.isAvailable === filters.isAvailable);
    }

    return list;
  }

  static async getProductById(id: number) {
    // Single product detail queries are less frequent, but let's check cache first
    if (ProductService.cacheProducts) {
      const cached = ProductService.cacheProducts.find(p => p.id === id);
      if (cached) {
        // If ingredients are queried, we still need to query the database since getAllProducts does not load ingredients
        const { data: detail, error } = await supabase
          .from('Product')
          .select('*, category:Category(*), ProductIngredient(*, inventory:Inventory(*))')
          .eq('id', id)
          .maybeSingle();

        if (!error && detail) {
          return {
            ...detail,
            ingredients: (detail.ProductIngredient || []).map((pi: any) => ({
              ...pi,
              inventory: pi.inventory
            }))
          };
        }
      }
    }

    const { data: product, error } = await supabase
      .from('Product')
      .select('*, category:Category(*), ProductIngredient(*, inventory:Inventory(*))')
      .eq('id', id)
      .maybeSingle();

    if (error || !product) {
      throw new Error('Product not found');
    }

    return {
      ...product,
      ingredients: (product.ProductIngredient || []).map((pi: any) => ({
        ...pi,
        inventory: pi.inventory
      }))
    };
  }

  static async createProduct(data: {
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
    categoryId: number;
    isAvailable?: boolean;
  }) {
    const { data: category } = await supabase
      .from('Category')
      .select('*')
      .eq('id', data.categoryId)
      .maybeSingle();

    if (!category) {
      throw new Error('Invalid category ID');
    }

    const { data: product, error } = await supabase
      .from('Product')
      .insert({
        name: data.name,
        description: data.description,
        price: data.price,
        imageUrl: data.imageUrl,
        categoryId: data.categoryId,
        isAvailable: data.isAvailable ?? true
      })
      .select('*, category:Category(*)')
      .single();

    if (error) throw error;

    // Invalidate caches
    ProductService.invalidateCache();
    return product;
  }

  static async updateProduct(
    id: number,
    data: {
      name?: string;
      description?: string;
      price?: number;
      imageUrl?: string;
      categoryId?: number;
      isAvailable?: boolean;
    }
  ) {
    const { data: product } = await supabase.from('Product').select('*').eq('id', id).maybeSingle();
    if (!product) {
      throw new Error('Product not found');
    }

    if (data.categoryId !== undefined) {
      const { data: category } = await supabase.from('Category').select('*').eq('id', data.categoryId).maybeSingle();
      if (!category) {
        throw new Error('Invalid category ID');
      }
    }

    const { data: updatedProduct, error } = await supabase
      .from('Product')
      .update(data)
      .eq('id', id)
      .select('*, category:Category(*)')
      .single();

    if (error) throw error;

    // Invalidate caches
    ProductService.invalidateCache();
    return updatedProduct;
  }

  static async deleteProduct(id: number) {
    const { data: product } = await supabase.from('Product').select('*').eq('id', id).maybeSingle();
    if (!product) {
      throw new Error('Product not found');
    }

    const { error } = await supabase.from('Product').delete().eq('id', id);
    if (error) throw error;

    // Invalidate caches
    ProductService.invalidateCache();
    return true;
  }
}
