import supabase from './supabase';

export class InventoryService {
  // Static cache variables
  static cacheInventory: any[] | null = null;
  static cacheSuppliers: any[] | null = null;

  static invalidateCache() {
    InventoryService.cacheInventory = null;
    InventoryService.cacheSuppliers = null;
  }

  // ==========================================
  // INVENTORY INGREDIENT SERVICES
  // ==========================================

  static async getAllInventory(filters?: { lowStock?: boolean }) {
    if (!InventoryService.cacheInventory) {
      const { data: items, error } = await supabase
        .from('Inventory')
        .select('*, supplier:Supplier(*)')
        .order('name');

      if (error) throw error;
      InventoryService.cacheInventory = items || [];
    }

    const inventoryItems = InventoryService.cacheInventory;
    if (filters?.lowStock) {
      return inventoryItems.filter((item: any) => item.quantity < item.reorderLevel);
    }

    return inventoryItems;
  }

  static async getInventoryById(id: number) {
    const { data: item, error } = await supabase
      .from('Inventory')
      .select('*, supplier:Supplier(*), ProductIngredient(*, product:Product(*))')
      .eq('id', id)
      .maybeSingle();

    if (error || !item) {
      throw new Error('Inventory item not found');
    }

    return {
      ...item,
      productIngredients: item.ProductIngredient || []
    };
  }

  static async createInventoryItem(data: {
    name: string;
    quantity?: number;
    unit: string;
    reorderLevel?: number;
    supplierId?: number;
  }) {
    const { data: existing } = await supabase
      .from('Inventory')
      .select('*')
      .eq('name', data.name)
      .maybeSingle();

    if (existing) {
      throw new Error(`Inventory item '${data.name}' already exists`);
    }

    if (data.supplierId !== undefined) {
      const { data: supplier } = await supabase.from('Supplier').select('*').eq('id', data.supplierId).maybeSingle();
      if (!supplier) {
        throw new Error('Invalid Supplier ID');
      }
    }

    const { data: item, error } = await supabase
      .from('Inventory')
      .insert({
        name: data.name,
        quantity: data.quantity ?? 0,
        unit: data.unit,
        reorderLevel: data.reorderLevel ?? 0,
        supplierId: data.supplierId
      })
      .select('*, supplier:Supplier(*)')
      .single();

    if (error) throw error;

    // Invalidate caches
    InventoryService.invalidateCache();
    return item;
  }

  static async updateInventoryItem(
    id: number,
    data: {
      name?: string;
      quantity?: number;
      unit?: string;
      reorderLevel?: number;
      supplierId?: number | null;
    }
  ) {
    const { data: item } = await supabase.from('Inventory').select('*').eq('id', id).maybeSingle();
    if (!item) {
      throw new Error('Inventory item not found');
    }

    if (data.name !== undefined) {
      const { data: existing } = await supabase
        .from('Inventory')
        .select('*')
        .eq('name', data.name)
        .neq('id', id)
        .maybeSingle();
      if (existing) {
        throw new Error(`Another inventory item '${data.name}' already exists`);
      }
    }

    if (data.supplierId !== undefined && data.supplierId !== null) {
      const { data: supplier } = await supabase.from('Supplier').select('*').eq('id', data.supplierId).maybeSingle();
      if (!supplier) {
        throw new Error('Invalid Supplier ID');
      }
    }

    const { data: updatedItem, error } = await supabase
      .from('Inventory')
      .update(data)
      .eq('id', id)
      .select('*, supplier:Supplier(*)')
      .single();

    if (error) throw error;

    // Invalidate caches
    InventoryService.invalidateCache();
    return updatedItem;
  }

  static async deleteInventoryItem(id: number) {
    const { data: item } = await supabase.from('Inventory').select('*').eq('id', id).maybeSingle();
    if (!item) {
      throw new Error('Inventory item not found');
    }

    const { error } = await supabase.from('Inventory').delete().eq('id', id);
    if (error) throw error;

    // Invalidate caches
    InventoryService.invalidateCache();
    return true;
  }

  // ==========================================
  // SUPPLIER SERVICES
  // ==========================================

  static async getAllSuppliers() {
    if (InventoryService.cacheSuppliers) {
      return InventoryService.cacheSuppliers;
    }

    const { data: suppliers, error } = await supabase
      .from('Supplier')
      .select('*, Inventory(id)')
      .order('name');

    if (error) throw error;

    const formatted = (suppliers || []).map((s: any) => ({
      id: s.id,
      name: s.name,
      contactName: s.contactName,
      phone: s.phone,
      email: s.email,
      address: s.address,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      _count: {
        inventory: s.Inventory ? s.Inventory.length : 0
      }
    }));

    InventoryService.cacheSuppliers = formatted;
    return formatted;
  }

  static async getSupplierById(id: number) {
    const { data: supplier, error } = await supabase
      .from('Supplier')
      .select('*, Inventory(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !supplier) {
      throw new Error('Supplier not found');
    }

    return supplier;
  }

  static async createSupplier(data: {
    name: string;
    contactName?: string;
    phone?: string;
    email?: string;
    address?: string;
  }) {
    const { data: supplier, error } = await supabase
      .from('Supplier')
      .insert(data)
      .select()
      .single();

    if (error) throw error;

    // Invalidate caches
    InventoryService.invalidateCache();
    return supplier;
  }

  static async updateSupplier(
    id: number,
    data: {
      name?: string;
      contactName?: string;
      phone?: string;
      email?: string;
      address?: string;
    }
  ) {
    const { data: supplier } = await supabase.from('Supplier').select('*').eq('id', id).maybeSingle();
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    const { data: updatedSupplier, error } = await supabase
      .from('Supplier')
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Invalidate caches
    InventoryService.invalidateCache();
    return updatedSupplier;
  }

  static async deleteSupplier(id: number) {
    const { data: supplier } = await supabase.from('Supplier').select('*').eq('id', id).maybeSingle();
    if (!supplier) {
      throw new Error('Supplier not found');
    }

    const { error } = await supabase.from('Supplier').delete().eq('id', id);
    if (error) throw error;

    // Invalidate caches
    InventoryService.invalidateCache();
    return true;
  }
}
