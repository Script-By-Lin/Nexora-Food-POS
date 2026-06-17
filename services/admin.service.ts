import supabase from './supabase';

export class AdminService {
  // 1. Sales summary metrics calculated in JS
  static async getSalesSummary() {
    const { data: orders, error } = await supabase
      .from('Order')
      .select('totalAmount, discountAmount, taxAmount')
      .neq('status', 'CANCELLED');

    if (error) throw error;

    const activeOrders = orders || [];
    const totalOrders = activeOrders.length;
    const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const totalDiscount = activeOrders.reduce((sum, o) => sum + Number(o.discountAmount), 0);
    const totalTax = activeOrders.reduce((sum, o) => sum + Number(o.taxAmount), 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return {
      totalOrders,
      totalRevenue,
      totalDiscount,
      totalTax,
      averageOrderValue
    };
  }

  // 2. Revenue reports grouped daily or monthly in JS
  static async getRevenueReports(period: 'daily' | 'monthly') {
    const { data: orders, error } = await supabase
      .from('Order')
      .select('createdAt, totalAmount')
      .neq('status', 'CANCELLED');

    if (error) throw error;

    const groups: { [key: string]: { date?: string; month?: string; orderCount: number; revenue: number } } = {};
    (orders || []).forEach(o => {
      const date = new Date(o.createdAt);
      const key = period === 'daily'
        ? date.toISOString().split('T')[0] // YYYY-MM-DD
        : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM

      if (!groups[key]) {
        groups[key] = period === 'daily'
          ? { date: key, orderCount: 0, revenue: 0 }
          : { month: key, orderCount: 0, revenue: 0 };
      }
      groups[key].orderCount += 1;
      groups[key].revenue += Number(o.totalAmount);
    });

    const list = Object.values(groups).sort((a: any, b: any) => {
      const keyA = a.date || a.month;
      const keyB = b.date || b.month;
      return keyB.localeCompare(keyA);
    });

    return period === 'daily' ? list.slice(0, 30) : list;
  }

  // 3. Top selling products sold aggregated in JS
  static async getTopSellingProducts(limit = 5) {
    const { data: items, error } = await supabase
      .from('OrderItem')
      .select('quantity, unitPrice, productId, product:Product(name), order:Order(status)');

    if (error) throw error;

    const productsMap: { [id: number]: { id: number; name: string; totalSold: number; totalRevenue: number } } = {};
    
    (items || []).forEach((item: any) => {
      if (item.order && item.order.status !== 'CANCELLED') {
        const pid = item.productId;
        if (!productsMap[pid]) {
          productsMap[pid] = {
            id: pid,
            name: item.product ? item.product.name : 'Unknown Product',
            totalSold: 0,
            totalRevenue: 0
          };
        }
        productsMap[pid].totalSold += item.quantity;
        productsMap[pid].totalRevenue += Number(item.quantity) * Number(item.unitPrice);
      }
    });

    const list = Object.values(productsMap).sort((a, b) => b.totalSold - a.totalSold);
    return list.slice(0, limit);
  }

  // 4. Retrieve all users
  static async getUsersList() {
    const { data: users, error } = await supabase
      .from('User')
      .select('id, email, name, roleId, role:Role(*), createdAt, updatedAt')
      .order('name');

    if (error) throw error;
    return users || [];
  }

  // 5. Update user role
  static async updateUserRole(userId: number, roleId: number) {
    const { data: role } = await supabase.from('Role').select('*').eq('id', roleId).maybeSingle();
    if (!role) {
      throw new Error('Role ID does not exist');
    }

    const { data: user } = await supabase.from('User').select('*').eq('id', userId).maybeSingle();
    if (!user) {
      throw new Error('User not found');
    }

    const { data: updatedUser, error } = await supabase
      .from('User')
      .update({ roleId })
      .eq('id', userId)
      .select('*, role:Role(*)')
      .single();

    if (error) throw error;

    return {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: {
        id: updatedUser.role.id,
        name: updatedUser.role.name
      }
    };
  }
}
