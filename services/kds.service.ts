import { EventEmitter } from 'events';
import supabase from './supabase';

class KdsEventEmitter extends EventEmitter {}

const globalKds = global as typeof global & {
  kdsEventEmitter?: KdsEventEmitter;
};

export const kdsEventEmitter = globalKds.kdsEventEmitter || new KdsEventEmitter();

if (process.env.NODE_ENV !== 'production') {
  globalKds.kdsEventEmitter = kdsEventEmitter;
}

export class KdsService {
  static async getActiveKdsOrders() {
    const { data: orders, error } = await supabase
      .from('Order')
      .select('*, user:User!userId(*), cashier:User!cashierId(*), orderItems:OrderItem(*, product:Product(*))')
      .in('status', ['PENDING', 'PREPARING', 'READY'])
      .order('createdAt', { ascending: true }); // FIFO oldest first

    if (error) throw error;
    return orders || [];
  }
}
