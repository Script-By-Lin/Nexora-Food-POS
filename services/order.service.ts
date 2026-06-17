import supabase from './supabase';
import { kdsEventEmitter } from './kds.service';
import { InventoryService } from './inventory.service';
import { ProductService } from './product.service';

export class OrderService {
  static cacheOrders: any[] | null = null;

  static invalidateCache() {
    OrderService.cacheOrders = null;
  }

  // Create order with inventory stock deductions sequentially using Supabase
  static async createOrder(data: {
    userId?: number;
    customerName?: string;
    cashierId?: number;
    items: Array<{ productId: number; quantity: number; notes?: string }>;
    discountAmount?: number;
    paymentMethod: string;
    paymentStatus?: string;
  }) {
    if (!data.items || data.items.length === 0) {
      throw new Error('Order items are required');
    }

    const discount = data.discountAmount || 0;
    if (discount < 0) {
      throw new Error('Discount amount cannot be negative');
    }

    const lowStockAlerts: string[] = [];
    const orderItemsData = [];
    let subtotal = 0;

    // 1. Validate items and calculate subtotal
    for (const item of data.items) {
      const { data: product } = await supabase
        .from('Product')
        .select('*')
        .eq('id', item.productId)
        .maybeSingle();

      if (!product) {
        throw new Error(`Product with ID ${item.productId} not found`);
      }

      if (!product.isAvailable) {
        throw new Error(`Product '${product.name}' is currently unavailable`);
      }

      const productPrice = Number(product.price);
      const itemSubtotal = productPrice * item.quantity;
      subtotal += itemSubtotal;

      orderItemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: productPrice,
        notes: item.notes,
        productName: product.name
      });
    }

    // Calculate totals
    const actualDiscount = Math.min(discount, subtotal);
    const taxableAmount = subtotal - actualDiscount;
    const taxRate = 0.10; // 10% standard tax rate
    const taxAmount = taxableAmount * taxRate;
    const totalAmount = taxableAmount + taxAmount;

    // Generate order number
    const now = new Date();
    const dateStr = now.toISOString().slice(2, 10).replace(/-/g, ''); // YYMMDD
    const randomStr = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
    const orderNumber = `ORD-${dateStr}-${randomStr}`;

    // 2. Create the Order
    const { data: order, error: orderErr } = await supabase
      .from('Order')
      .insert({
        orderNumber,
        userId: data.userId || null,
        customerName: data.customerName || null,
        cashierId: data.cashierId || null,
        status: 'PENDING',
        totalAmount,
        taxAmount,
        discountAmount: actualDiscount,
        paymentMethod: data.paymentMethod,
        paymentStatus: data.paymentStatus || 'PENDING'
      })
      .select('*, user:User!userId(*), cashier:User!cashierId(*)')
      .single();

    if (orderErr || !order) {
      throw new Error(orderErr?.message || 'Failed to create order');
    }

    // 3. Create the OrderItems
    const orderItemsToInsert = orderItemsData.map(item => ({
      orderId: order.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      notes: item.notes || null
    }));

    const { error: itemsErr } = await supabase
      .from('OrderItem')
      .insert(orderItemsToInsert);

    if (itemsErr) throw itemsErr;

    // Fetch full order items with product details for local client output
    const { data: insertedItems } = await supabase
      .from('OrderItem')
      .select('*, product:Product(*)')
      .eq('orderId', order.id);

    order.orderItems = insertedItems || [];

    // 4. Deduct stock based on recipe (ProductIngredient)
    for (const item of orderItemsData) {
      const { data: recipes } = await supabase
        .from('ProductIngredient')
        .select('*')
        .eq('productId', item.productId);

      if (recipes) {
        for (const recipe of recipes) {
          const totalDeduction = recipe.quantityNeeded * item.quantity;

          // Fetch current stock
          const { data: inventory } = await supabase
            .from('Inventory')
            .select('*')
            .eq('id', recipe.inventoryId)
            .maybeSingle();

          if (inventory) {
            const newQty = inventory.quantity - totalDeduction;

            // Update stock
            const { data: updatedInventory } = await supabase
              .from('Inventory')
              .update({ quantity: newQty })
              .eq('id', recipe.inventoryId)
              .select()
              .single();

            if (updatedInventory && updatedInventory.quantity < updatedInventory.reorderLevel) {
              lowStockAlerts.push(
                `Low stock alert: '${updatedInventory.name}' is down to ${updatedInventory.quantity} ${updatedInventory.unit} (Reorder level: ${updatedInventory.reorderLevel} ${updatedInventory.unit})`
              );
            }
          }
        }
      }
    }

    // 5. Create initial payment log if already paid
    if (data.paymentStatus === 'PAID') {
      await supabase
        .from('Payment')
        .insert({
          orderId: order.id,
          amount: totalAmount,
          method: data.paymentMethod,
          status: 'PAID'
        });
    }

    // Invalidate inventory, product and order caches after deductions
    InventoryService.invalidateCache();
    ProductService.invalidateCache();
    OrderService.invalidateCache();

    // Emit live KDS update
    kdsEventEmitter.emit('order_created', order);

    return {
      order,
      lowStockAlerts
    };
  }

  // Get order details
  static async getOrderById(id: number) {
    const { data: order, error } = await supabase
      .from('Order')
      .select('*, user:User!userId(*), cashier:User!cashierId(*), payments:Payment(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !order) {
      throw new Error('Order not found');
    }

    // Fetch order items separately to ensure deep relations join
    const { data: orderItems } = await supabase
      .from('OrderItem')
      .select('*, product:Product(*)')
      .eq('orderId', id);

    return {
      ...order,
      orderItems: orderItems || []
    };
  }

  // Update order status with auto restocking on cancellation
  static async updateOrderStatus(id: number, status: string) {
    const order = await this.getOrderById(id);

    if (order.status === 'CANCELLED') {
      throw new Error('Cannot update status of a cancelled order');
    }

    // 1. If updating to CANCELLED, restock ingredients
    if (status === 'CANCELLED') {
      for (const item of order.orderItems) {
        const { data: recipes } = await supabase
          .from('ProductIngredient')
          .select('*')
          .eq('productId', item.productId);

        if (recipes) {
          for (const recipe of recipes) {
            const quantityToRestore = recipe.quantityNeeded * item.quantity;
            
            const { data: inventory } = await supabase
              .from('Inventory')
              .select('*')
              .eq('id', recipe.inventoryId)
              .maybeSingle();

            if (inventory) {
              await supabase
                .from('Inventory')
                .update({ quantity: inventory.quantity + quantityToRestore })
                .eq('id', recipe.inventoryId);
            }
          }
        }
      }
      // Invalidate inventory cache after restoration
      InventoryService.invalidateCache();
    }

    // Invalidate order and product cache
    OrderService.invalidateCache();
    ProductService.invalidateCache();

    // 2. Update order status
    const { data: updatedOrder, error } = await supabase
      .from('Order')
      .update({ status })
      .eq('id', id)
      .select('*, user:User!userId(*), cashier:User!cashierId(*)')
      .single();

    if (error) throw error;

    // Attach order items
    const { data: orderItems } = await supabase
      .from('OrderItem')
      .select('*, product:Product(*)')
      .eq('orderId', id);
    updatedOrder.orderItems = orderItems || [];

    kdsEventEmitter.emit('order_updated', updatedOrder);
    return updatedOrder;
  }

  // Add a payment log to an existing order
  static async addPayment(
    orderId: number,
    data: {
      amount: number;
      method: string;
      transactionId?: string;
    }
  ) {
    const order = await this.getOrderById(orderId); // Fetch order

    if (order.paymentStatus === 'PAID') {
      throw new Error('Order is already fully paid');
    }

    // 1. Create payment transaction log
    const { data: payment, error: payErr } = await supabase
      .from('Payment')
      .insert({
        orderId,
        amount: data.amount,
        method: data.method,
        status: 'PAID',
        transactionId: data.transactionId || null
      })
      .select()
      .single();

    if (payErr) throw payErr;

    // 2. Sum up all paid payments
    const { data: allPayments } = await supabase
      .from('Payment')
      .select('*')
      .eq('orderId', orderId)
      .eq('status', 'PAID');

    const totalPaid = (allPayments || []).reduce((sum, p) => sum + Number(p.amount), 0);

    // 3. Update order payment status if fully paid
    let paymentStatus = 'PENDING';
    if (totalPaid >= Number(order.totalAmount)) {
      paymentStatus = 'PAID';
    }

    // Auto complete status if paid and currently pending/ready
    const nextStatus = paymentStatus === 'PAID' && order.status === 'READY' 
      ? 'COMPLETED' 
      : order.status;

    const { data: updatedOrder, error: orderErr } = await supabase
      .from('Order')
      .update({ paymentStatus, status: nextStatus })
      .eq('id', orderId)
      .select('*, user:User!userId(*), cashier:User!cashierId(*)')
      .single();

    if (orderErr) throw orderErr;

    // Attach order items and payments
    const { data: orderItems } = await supabase.from('OrderItem').select('*, product:Product(*)').eq('orderId', orderId);
    updatedOrder.orderItems = orderItems || [];
    updatedOrder.payments = allPayments || [];

    kdsEventEmitter.emit('order_updated', updatedOrder);

    // Invalidate order and product cache
    OrderService.invalidateCache();
    ProductService.invalidateCache();

    return {
      payment,
      order: updatedOrder
    };
  }

  // Generate a clean monospaced plain text receipt
  static async generateReceiptText(id: number): Promise<string> {
    const order = await this.getOrderById(id);

    const pad = (str: string, length: number, char = ' ') => {
      return str.padEnd(length, char).slice(0, length);
    };

    const padLeft = (str: string, length: number, char = ' ') => {
      return str.padStart(length, char).slice(0, length);
    };

    let receipt = '';
    receipt += '========================================\n';
    receipt += '            FOOD POS SYSTEM            \n';
    receipt += '========================================\n';
    receipt += `Receipt #: ${order.orderNumber}\n`;
    receipt += `Date:      ${new Date(order.createdAt).toISOString().slice(0, 16).replace('T', ' ')}\n`;
    receipt += `Cashier:   ${order.cashier?.name || 'Self-Service'}\n`;
    receipt += `Customer:  ${order.customerName || order.user?.name || 'Walk-in Guest'}\n`;
    receipt += '----------------------------------------\n';
    receipt += pad('Qty  Item', 28) + padLeft('Price', 12) + '\n';
    receipt += '----------------------------------------\n';

    for (const item of order.orderItems) {
      const lineTotal = Number(item.unitPrice) * item.quantity;
      const itemName = item.product.name;
      const qtyStr = `${item.quantity}  `;
      
      const displayItem = qtyStr + itemName;
      receipt += pad(displayItem, 28) + padLeft(`MMK ${lineTotal.toLocaleString()}`, 12) + '\n';
      if (item.notes) {
        receipt += pad(`  * Note: ${item.notes}`, 40) + '\n';
      }
    }

    const subtotal = order.orderItems.reduce((sum: number, item: any) => sum + Number(item.unitPrice) * item.quantity, 0);

    receipt += '----------------------------------------\n';
    receipt += pad('Subtotal:', 28) + padLeft(`MMK ${subtotal.toLocaleString()}`, 12) + '\n';
    if (Number(order.discountAmount) > 0) {
      receipt += pad('Discount:', 28) + padLeft(`-MMK ${Number(order.discountAmount).toLocaleString()}`, 12) + '\n';
    }
    receipt += pad('Tax (10%):', 28) + padLeft(`MMK ${Number(order.taxAmount).toLocaleString(undefined, {maximumFractionDigits:0})}`, 12) + '\n';
    receipt += '----------------------------------------\n';
    receipt += pad('TOTAL:', 28) + padLeft(`MMK ${Number(order.totalAmount).toLocaleString(undefined, {maximumFractionDigits:0})}`, 12) + '\n';
    receipt += '----------------------------------------\n';
    receipt += `Payment Method: ${order.paymentMethod}\n`;
    receipt += `Payment Status: ${order.paymentStatus}\n`;
    receipt += `Order Status:   ${order.status}\n`;
    receipt += '========================================\n';
    receipt += '       Thank you for your visit!        \n';
    receipt += '========================================\n';

    return receipt;
  }

  // Get all orders sorted by newest first
  static async getAllOrders() {
    if (OrderService.cacheOrders) {
      return OrderService.cacheOrders;
    }

    const { data: orders, error } = await supabase
      .from('Order')
      .select('*, user:User!userId(*), cashier:User!cashierId(*), orderItems:OrderItem(*, product:Product(*))')
      .order('createdAt', { ascending: false });

    if (error) throw error;
    OrderService.cacheOrders = orders || [];
    return OrderService.cacheOrders;
  }
}
