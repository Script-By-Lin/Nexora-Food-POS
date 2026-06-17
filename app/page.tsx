"use client";

import React, { useState, useEffect } from 'react';

// Product type definition
interface Product {
  id: number;
  name: string;
  price: string | number;
  description: string;
  imageUrl: string;
  categoryId: number;
  isAvailable: boolean;
  category: {
    id: number;
    name: string;
  };
  rating?: number;
}

export default function RootPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: number; email: string; name: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Application data states
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  
  // Auth Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Notification Toast States
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
  };
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  // KDS Operational States
  const [kdsOrders, setKdsOrders] = useState<any[]>([]);
  const [adminSummary, setAdminSummary] = useState<any>(null);

  // Bills ledger and receipt states
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [receiptText, setReceiptText] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('CASH');

  // Settings sub-CRUD states
  const [settingsSubTab, setSettingsSubTab] = useState<string>('products');
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [allInventory, setAllInventory] = useState<any[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);

  // Pagination States
  const [dashboardProductsPage, setDashboardProductsPage] = useState(1);
  const [settingsProductsPage, setSettingsProductsPage] = useState(1);
  const [categoriesPage, setCategoriesPage] = useState(1);
  const [inventoryPage, setInventoryPage] = useState(1);
  const [suppliersPage, setSuppliersPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const [billsPage, setBillsPage] = useState(1);

  // Reset page to 1 when filters change
  useEffect(() => {
    setDashboardProductsPage(1);
    setSettingsProductsPage(1);
    setCategoriesPage(1);
    setInventoryPage(1);
    setSuppliersPage(1);
    setUsersPage(1);
    setBillsPage(1);
  }, [selectedCategoryId, searchQuery]);

  // Settings form values
  const [productForm, setProductForm] = useState({ id: null as number | null, name: '', price: '', categoryId: '', description: '', imageUrl: '', isAvailable: true });
  const [categoryForm, setCategoryForm] = useState({ id: null as number | null, name: '', description: '' });
  const [inventoryForm, setInventoryForm] = useState({ id: null as number | null, name: '', quantity: '', unit: '', reorderLevel: '', supplierId: '' });
  const [supplierForm, setSupplierForm] = useState({ id: null as number | null, name: '', contactName: '', phone: '', email: '', address: '' });


  // Sync token and user on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setToken(savedToken);
      setUser(parsedUser);
      // Route KITCHEN_STAFF directly to history tab
      if (parsedUser.role.toUpperCase() === 'KITCHEN_STAFF') {
        setActiveTab('history');
      } else {
        setActiveTab('dashboard');
      }
    }
  }, []);

  // Fetch products, categories, KDS, and Admin summary when authenticated
  const fetchData = async () => {
    if (!token) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      // Fetch categories
      const catRes = await fetch('/api/categories', { headers });
      if (catRes.ok) setCategories(await catRes.json());

      // Fetch products
      const prodRes = await fetch('/api/products?isAvailable=true', { headers });
      if (prodRes.ok) setProducts(await prodRes.json());

      // Fetch KDS active queue
      const kdsRes = await fetch('/api/kds/orders', { headers });
      if (kdsRes.ok) setKdsOrders(await kdsRes.json());

      // Fetch all orders for bills ledger (visible to ADMIN, STAFF, WAITER)
      if (user && ['ADMIN', 'STAFF', 'WAITER'].includes(user.role.toUpperCase())) {
        const ordRes = await fetch('/api/orders', { headers });
        if (ordRes.ok) setOrders(await ordRes.json());
      }

      // Fetch Admin summary if user is ADMIN
      if (user?.role.toUpperCase() === 'ADMIN') {
        const sumRes = await fetch('/api/admin/dashboard/summary', { headers });
        if (sumRes.ok) setAdminSummary(await sumRes.json());
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  // Fetch all tables for the Admin/Staff settings tab
  const fetchSettingsData = async () => {
    if (!token || !user || !['ADMIN', 'STAFF'].includes(user.role.toUpperCase())) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const prodRes = await fetch('/api/products', { headers });
      if (prodRes.ok) setAllProducts(await prodRes.json());
      
      // Fetch categories
      const catRes = await fetch('/api/categories', { headers });
      if (catRes.ok) setCategories(await catRes.json());

      if (user.role.toUpperCase() === 'ADMIN') {
        const invRes = await fetch('/api/inventory', { headers });
        if (invRes.ok) setAllInventory(await invRes.json());

        const supRes = await fetch('/api/suppliers', { headers });
        if (supRes.ok) setAllSuppliers(await supRes.json());

        const userRes = await fetch('/api/admin/users', { headers });
        if (userRes.ok) setAllUsers(await userRes.json());
      }
    } catch (err) {
      console.error('Error fetching settings data:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchData();
      const interval = setInterval(fetchData, 8000);
      return () => clearInterval(interval);
    }
  }, [token, user]);

  useEffect(() => {
    if (token && activeTab === 'settings' && user && ['ADMIN', 'STAFF'].includes(user.role.toUpperCase())) {
      fetchSettingsData();
    }
  }, [token, activeTab, user]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }
      
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      setToken(data.accessToken);
      setUser(data.user);
      if (data.user.role.toUpperCase() === 'KITCHEN_STAFF') {
        setActiveTab('history');
      } else {
        setActiveTab('dashboard');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setActiveTab('dashboard');
    setCart([]);
  };

  const handlePrintPDF = (order: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const itemsHtml = order.orderItems.map((item: any) => `
      <tr>
        <td style="padding: 6px 0; font-size: 11px; font-family: 'Courier New', monospace; font-weight: bold; color: #000000; text-align: left;">${item.product?.name || 'Item'}</td>
        <td style="padding: 6px 0; font-size: 11px; font-family: 'Courier New', monospace; font-weight: bold; color: #000000; text-align: center;">x${item.quantity}</td>
        <td style="padding: 6px 0; font-size: 11px; font-family: 'Courier New', monospace; font-weight: bold; color: #000000; text-align: right;">MMK ${(Number(item.unitPrice) * item.quantity).toLocaleString()}</td>
      </tr>
    `).join('');

    const subtotal = order.orderItems.reduce((sum: number, item: any) => sum + Number(item.unitPrice) * item.quantity, 0);

    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt - ${order.orderNumber}</title>
          <style>
            @page {
              margin: 0;
              size: auto;
            }
            body { 
              font-family: 'Courier New', Courier, monospace; 
              background-color: #ffffff; 
              margin: 0; 
              padding: 2mm; 
              color: #000000; 
              font-size: 11px;
              line-height: 1.3;
            }
            .receipt-container { 
              width: 72mm; 
              margin: 0 auto; 
              background: #ffffff; 
            }
            .header { text-align: center; margin-bottom: 12px; }
            .header h2 { margin: 0; font-size: 18px; font-weight: bold; letter-spacing: -0.5px; text-transform: uppercase; }
            .header p { margin: 4px 0 0; font-size: 9px; font-weight: bold; letter-spacing: 1px; }
            .details { font-size: 10px; margin-bottom: 12px; line-height: 1.5; border-bottom: 1px dashed #000000; padding-bottom: 8px; }
            .details div { display: flex; justify-content: space-between; }
            .details span { font-weight: bold; }
            .details label { font-weight: normal; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
            th { border-bottom: 1px dashed #000000; padding-bottom: 5px; font-size: 10px; text-transform: uppercase; text-align: left; font-weight: bold; }
            .totals { font-size: 10px; line-height: 1.6; border-top: 1px dashed #000000; padding-top: 8px; }
            .totals div { display: flex; justify-content: space-between; }
            .totals .grand-total { font-size: 13px; font-weight: bold; border-top: 1px dashed #000000; padding-top: 5px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 15px; font-size: 10px; font-weight: bold; border-top: 1px dashed #000000; padding-top: 8px; }
            
            @media print {
              html, body {
                width: 80mm;
                margin: 0;
                padding: 0;
                background: #ffffff;
                color: #000000;
              }
              .receipt-container {
                width: 72mm;
                padding: 2mm;
                border: none !important;
                box-shadow: none !important;
              }
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="header">
              <h2>Nexora.</h2>
              <p>Official POS Receipt</p>
            </div>
            <div class="details">
              <div><label>Receipt No:</label><span>${order.orderNumber}</span></div>
              <div><label>Date & Time:</label><span>${new Date(order.createdAt).toLocaleString()}</span></div>
              <div><label>Payment Method:</label><span>${order.paymentMethod}</span></div>
              <div><label>Payment Status:</label><span>${order.paymentStatus}</span></div>
            </div>
            <table>
              <thead>
                <tr>
                  <th style="width: 55%; text-align: left;">Item Name</th>
                  <th style="width: 15%; text-align: center;">Qty</th>
                  <th style="width: 30%; text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
            <div class="totals">
              <div><span>Subtotal</span><span>MMK ${subtotal.toLocaleString()}</span></div>
              ${Number(order.discountAmount) > 0 ? `<div><span>Discount</span><span>-MMK ${Number(order.discountAmount).toLocaleString()}</span></div>` : ''}
              <div><span>Tax (10%)</span><span>MMK ${Number(order.taxAmount).toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
              <div class="grand-total"><span>TOTAL</span><span>MMK ${Number(order.totalAmount).toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
            </div>
            <div class="footer">
              Thank You For Dining With Us!
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Cart operations
  const addToCart = (product: Product) => {
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      setCart(cart.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  };

  const updateCartQty = (id: number, delta: number) => {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    const newQty = item.qty + delta;
    if (newQty <= 0) {
      setCart(cart.filter(i => i.id !== id));
    } else {
      setCart(cart.map(i => i.id === id ? { ...i, qty: newQty } : i));
    }
  };

  const checkoutOrder = async () => {
    if (cart.length === 0) return;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          customerName: user?.name || 'Walk-in Guest',
          items: cart.map(i => ({ productId: i.id, quantity: i.qty })),
          paymentMethod: 'CASH',
          paymentStatus: 'PAID'
        })
      });
      if (res.ok) {
        setCart([]);
        showNotification('Order placed and checked out successfully!', 'success');
        fetchData();
      } else {
        const data = await res.json();
        showNotification(data.error || 'Failed to place order', 'error');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const advanceOrderStatus = async (orderId: number, currentStatus: string) => {
    let nextStatus = 'PREPARING';
    if (currentStatus === 'PENDING') nextStatus = 'PREPARING';
    else if (currentStatus === 'PREPARING') nextStatus = 'READY';
    else if (currentStatus === 'READY') nextStatus = 'COMPLETED';

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Filters logic
  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategoryId ? p.categoryId === selectedCategoryId : true;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.category.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });
  // Paginate dashboard products
  const dashboardPageSize = 8;
  const totalDashboardProductsPages = Math.ceil(filteredProducts.length / dashboardPageSize);
  const paginatedDashboardProducts = filteredProducts.slice(
    (dashboardProductsPage - 1) * dashboardPageSize,
    dashboardProductsPage * dashboardPageSize
  );

  // Paginate bills ledger
  const filteredOrders = orders.filter(o => 
    o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (o.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (o.user?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.paymentStatus.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.status.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const billsPageSize = 8;
  const totalBillsPages = Math.ceil(filteredOrders.length / billsPageSize);
  const paginatedOrders = filteredOrders.slice(
    (billsPage - 1) * billsPageSize,
    billsPage * billsPageSize
  );

  // Paginate Settings Lists (Page size: 5)
  const settingsPageSize = 5;

  const filteredSettingsProducts = allProducts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.category?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalSettingsProductsPages = Math.ceil(filteredSettingsProducts.length / settingsPageSize);
  const paginatedSettingsProducts = filteredSettingsProducts.slice(
    (settingsProductsPage - 1) * settingsPageSize,
    settingsProductsPage * settingsPageSize
  );

  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalCategoriesPages = Math.ceil(filteredCategories.length / settingsPageSize);
  const paginatedCategories = filteredCategories.slice(
    (categoriesPage - 1) * settingsPageSize,
    categoriesPage * settingsPageSize
  );

  const filteredInventory = allInventory.filter(i => 
    i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (i.unit || '').toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalInventoryPages = Math.ceil(filteredInventory.length / settingsPageSize);
  const paginatedInventory = filteredInventory.slice(
    (inventoryPage - 1) * settingsPageSize,
    inventoryPage * settingsPageSize
  );

  const filteredSuppliers = allSuppliers.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.contactName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.phone || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.email || '').toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalSuppliersPages = Math.ceil(filteredSuppliers.length / settingsPageSize);
  const paginatedSuppliers = filteredSuppliers.slice(
    (suppliersPage - 1) * settingsPageSize,
    suppliersPage * settingsPageSize
  );

  const filteredUsers = allUsers.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.role?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalUsersPages = Math.ceil(filteredUsers.length / settingsPageSize);
  const paginatedUsers = filteredUsers.slice(
    (usersPage - 1) * settingsPageSize,
    usersPage * settingsPageSize
  );
  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const serviceFee = cart.length > 0 ? 2400 : 0;
  const cartTotal = cartSubtotal + serviceFee;

  // Unauthenticated Login
  if (!token) {
    return (
      <div className="min-h-screen flex bg-brand-bg transition-colors duration-300">
        {/* Left Panel: Graphic & Brand Vibe (visible on large screen) */}
        <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-zinc-950 flex-col justify-between p-12 shrink-0">
          {/* Background image with overlay */}
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-luminosity scale-105 transition-transform duration-10000 ease-out hover:scale-100"
            style={{ backgroundImage: `url('/login_bg.png')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-brand-primary/95 via-zinc-950/85 to-zinc-950/40" />
          
          {/* Brand/logo top left */}
          <div className="relative z-10">
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2 select-none">
              Nexora<span className="text-brand-active">.</span>
            </h1>
          </div>
          
          {/* Inspirational block at bottom left */}
          <div className="relative z-10 max-w-lg space-y-6">
            <h2 className="text-4xl font-black text-white leading-tight tracking-tight">
              Culinary workflow management, streamlined.
            </h2>
            <p className="text-sm text-white/70 leading-relaxed font-medium">
              Nexora POS brings speed, intelligence, and beautiful design to food service operations. Manage orders, orchestrate kitchen display workflows, and analyze live revenue data in one cohesive workspace.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <div className="flex -space-x-2 select-none">
                <div className="w-8 h-8 rounded-full border-2 border-zinc-950 bg-brand-primary flex items-center justify-center text-[10px] text-white font-bold">AD</div>
                <div className="w-8 h-8 rounded-full border-2 border-zinc-950 bg-brand-active flex items-center justify-center text-[10px] text-brand-primary font-bold">ST</div>
                <div className="w-8 h-8 rounded-full border-2 border-zinc-950 bg-brand-text flex items-center justify-center text-[10px] text-white font-bold">KI</div>
              </div>
              <span className="text-xs text-white/50 font-bold tracking-wider uppercase">Multi-role enabled POS suite</span>
            </div>
          </div>

          {/* Footer info */}
          <div className="relative z-10 text-xs text-white/45 font-medium select-none">
            © {new Date().getFullYear()} Nexora Inc. All rights reserved.
          </div>
        </div>

        {/* Right Panel: Login Form (100% on mobile, 50% on large screen) */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 md:px-16 lg:px-24">
          <div className="w-full max-w-md space-y-8">
            <div className="text-left space-y-2">
              {/* Show mobile branding only */}
              <div className="lg:hidden mb-6">
                <h1 className="text-3xl font-black text-brand-text tracking-tight flex items-center gap-2">
                  Nexora<span className="text-brand-primary">.</span>
                </h1>
              </div>
              <h2 className="text-3xl font-black text-brand-text tracking-tight">Sign in to POS</h2>
              <p className="text-xs font-semibold text-brand-text/60 uppercase tracking-widest">Access your dashboard & operations</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-black text-brand-text/75 uppercase tracking-wider mb-2">Email Address</label>
                <input 
                  type="email" 
                  required
                  placeholder="admin@food.co"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-2xl border border-brand-active bg-brand-card text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-primary/30 font-semibold transition-all shadow-inner"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-black text-brand-text/75 uppercase tracking-wider">Password</label>
                  <span className="text-xs font-bold text-brand-primary hover:underline cursor-pointer select-none">Forgot password?</span>
                </div>
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-2xl border border-brand-active bg-brand-card text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-primary/30 font-semibold transition-all shadow-inner"
                />
              </div>

              {error && (
                <div className="p-3 text-xs font-bold text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 animate-toast">
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-2xl shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 select-none cursor-pointer"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : 'Sign In'}
              </button>
            </form>

            {/* Quick Login Section (Extremely Premium Helper Card) */}
            <div className="p-5 bg-brand-card/35 border border-brand-card/50 rounded-3xl space-y-3 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-sm">⚡</span>
                <h3 className="text-xs font-black text-brand-text uppercase tracking-widest">Quick Demo Login</h3>
              </div>
              <p className="text-[10px] text-brand-text/60 font-semibold leading-relaxed">Click below to instantly populate credentials for local or testing environment:</p>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  type="button"
                  onClick={() => {
                    setEmail('admin@food.co');
                    setPassword('admin123');
                  }}
                  className="px-3 py-2.5 bg-brand-sidebar hover:bg-brand-active/40 text-brand-text text-xs font-bold rounded-xl border border-brand-active transition-all text-center cursor-pointer select-none active:scale-[0.97]"
                >
                  👑 Admin POS
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setEmail('staff@food.co');
                    setPassword('staff123');
                  }}
                  className="px-3 py-2.5 bg-brand-sidebar hover:bg-brand-active/40 text-brand-text text-xs font-bold rounded-xl border border-brand-active transition-all text-center cursor-pointer select-none active:scale-[0.97]"
                >
                  💼 Staff POS
                </button>
              </div>
            </div>

            <div className="text-center select-none">
              <p className="text-xs text-brand-text/40 font-semibold uppercase tracking-widest">Powered by Nexora POS v1.0.0</p>
            </div>
          </div>
        </div>

        {/* Notifications toast */}
        {notification && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-2xl shadow-xl border animate-toast max-w-sm transition-all duration-300 ${
            notification.type === 'error' 
              ? 'bg-rose-50/95 border-rose-200/80 text-rose-800' 
              : notification.type === 'success'
              ? 'bg-emerald-50/95 border-emerald-200/80 text-emerald-800'
              : 'bg-brand-sidebar/95 border-brand-active/80 text-brand-text'
          }`}>
            <span className="text-base select-none">
              {notification.type === 'error' ? '⚠️' : notification.type === 'success' ? '✅' : 'ℹ️'}
            </span>
            <span className="text-xs font-black leading-tight flex-1">{notification.message}</span>
            <button 
              onClick={() => setNotification(null)} 
              className="ml-2 w-5 h-5 flex items-center justify-center rounded-full hover:bg-black/5 text-current/60 hover:text-current transition-colors cursor-pointer select-none font-bold text-xs"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    );
  }

  // Main Nexora layout
  return (
    <div className="h-screen bg-brand-bg text-brand-text flex transition-colors duration-300 overflow-hidden">
      
      {/* 1. LEFT SIDEBAR (Nexora Theme - Hidden on Mobile) */}
      <aside className="hidden md:flex w-64 bg-brand-sidebar rounded-r-[3.5rem] flex-col justify-between p-6 pb-6 shrink-0 h-screen border-r border-brand-card/25 shadow-lg shadow-brand-text/5 overflow-hidden">
        <div className="space-y-8 flex-1 min-h-0 flex flex-col">
          {/* Logo */}
          <div className="pl-3 pt-2">
            <h2 className="text-2xl font-black text-brand-text tracking-tight select-none">
              Nexora<span className="text-brand-primary">.</span>
            </h2>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5 flex-1 overflow-y-auto">
            {[
              { id: 'dashboard', label: 'Dashboard', roles: ['ADMIN', 'STAFF', 'WAITER'], icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              )},
              { id: 'food_order', label: 'Food Order', roles: ['ADMIN', 'STAFF', 'WAITER'], icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )},
              { id: 'history', label: 'Kitchen Queue', roles: ['ADMIN', 'KITCHEN_STAFF'], icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              )},
              { id: 'bills', label: 'Bills', roles: ['ADMIN', 'STAFF', 'WAITER'], icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )},
              { id: 'settings', label: 'Settings', roles: ['ADMIN', 'STAFF'], icon: (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              )}
            ].filter(tab => !user || tab.roles.includes(user.role.toUpperCase())).map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-4 px-4 py-3 rounded-[1.25rem] text-sm font-bold tracking-wide transition-all ${
                    isActive 
                      ? 'bg-brand-active text-brand-text shadow-sm shadow-brand-text/5' 
                      : 'text-brand-text/75 hover:bg-brand-active/30'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer / Logout */}
        <div className="pt-3 border-t border-brand-card/30 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-4 py-3 rounded-[1.25rem] text-sm font-bold text-brand-text/75 hover:bg-rose-500/10 hover:text-rose-500 transition-all border border-transparent hover:border-rose-500/20 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* 2. MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* TOP HEADER */}
        <header className="px-4 md:px-10 h-14 md:h-20 flex items-center justify-between border-b border-brand-card/10 md:border-none shrink-0 gap-2">
          <h2 className="text-base sm:text-xl md:text-3xl font-extrabold text-brand-text select-none truncate min-w-0 flex-shrink">
            {activeTab === 'dashboard' ? 'Welcome To Nexora Food' : 
             activeTab === 'food_order' ? 'Order Food' : 
             activeTab === 'history' ? 'Kitchen Queue Board' : 
             activeTab.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
          </h2>

          <div className="flex items-center gap-2 md:gap-6 flex-shrink-0">
            {/* Search Pill */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-[110px] sm:max-w-xs md:w-80 pl-8 md:pl-12 pr-3 md:pr-6 py-2 md:py-3.5 rounded-full bg-brand-sidebar/45 text-brand-text placeholder-brand-text/60 text-xs font-bold focus:outline-none border border-transparent focus:border-brand-primary/20 transition-all shadow-inner"
              />
              <svg className="w-3.5 h-3.5 text-brand-text/60 absolute left-2.5 md:left-4.5 top-2.5 md:top-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Profile Avatar */}
            <div className="w-9 h-9 md:w-12 md:h-12 rounded-full bg-brand-primary flex items-center justify-center text-white font-bold border-2 border-brand-active shadow-sm cursor-pointer hover:scale-105 transition-transform select-none text-xs md:text-base">
              {user?.name.slice(0, 2).toUpperCase()}
            </div>

            {/* Mobile Logout Button */}
            <button 
              onClick={handleLogout}
              className="md:hidden p-2 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 active:scale-95 transition-transform"
              title="Logout"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </header>

        {/* WORKSPACE CONTENT */}
        <div className="flex-1 px-4 md:px-8 pb-28 md:pb-6 flex flex-col md:flex-row gap-6 md:gap-6 overflow-y-auto">
          
          {/* LEFT SUBPANEL: Catalog Cards Grid */}
          <div className="flex-1 flex flex-col space-y-8">
            
            {/* Display Category Pill slider on Dashboard and Food Order tabs */}
            {(activeTab === 'dashboard' || activeTab === 'food_order') && (
              <div className="bg-brand-sidebar/40 rounded-full p-2.5 flex items-center justify-between shadow-inner w-full">
                <div className="flex overflow-x-auto gap-2 pr-4 scrollbar-none">
                  <button
                    onClick={() => setSelectedCategoryId(null)}
                    className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all flex-shrink-0 ${
                      selectedCategoryId === null 
                        ? 'bg-brand-active text-brand-text shadow-sm' 
                        : 'text-brand-text/75 hover:bg-brand-active/20'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all flex-shrink-0 ${
                        selectedCategoryId === cat.id 
                          ? 'bg-brand-active text-brand-text shadow-sm' 
                          : 'text-brand-text/75 hover:bg-brand-active/20'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
                
                {/* Next Arrow */}
                <button className="w-8 h-8 rounded-full bg-brand-active flex items-center justify-center text-brand-text shrink-0 hover:scale-105 transition-transform shadow-sm">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}

            {/* Render Views Dynamically */}
            {activeTab === 'dashboard' && (
              <div className="space-y-8">
                {/* Admin summary metrics */}
                {user?.role.toUpperCase() === 'ADMIN' && adminSummary && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 animate-fade-in">
                    {[
                      { label: 'Total Revenue', value: `MMK ${(adminSummary.totalRevenue || 0).toLocaleString()}`, icon: '💰' },
                      { label: 'Orders Count', value: adminSummary.totalOrders || 0, icon: '📋' },
                      { label: 'AOV Metric', value: `MMK ${(adminSummary.averageOrderValue || 0).toLocaleString(undefined, {maximumFractionDigits:0})}`, icon: '📈' },
                      { label: 'Total Discounts', value: `MMK ${(adminSummary.totalDiscount || 0).toLocaleString()}`, icon: '🏷️' }
                    ].map((card, i) => (
                      <div key={i} className="p-5 bg-brand-card/30 border border-brand-card/40 rounded-[2rem] flex items-center justify-between shadow-sm">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-text/75">{card.label}</p>
                          <h4 className="text-xl font-black text-brand-text mt-1">{card.value}</h4>
                        </div>
                        <span className="text-2xl">{card.icon}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dashboard Grid matches UI_reference2.png (Full grid-cols-4 width) */}
                <div className="space-y-4">
                  <h3 className="text-lg font-black text-brand-text pl-1">Menu Items</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                    {paginatedDashboardProducts.map(p => (
                      <FoodCard key={p.id} product={p} onOrderClick={addToCart} />
                    ))}
                  </div>
                  <PaginationControls
                    currentPage={dashboardProductsPage}
                    totalPages={totalDashboardProductsPages}
                    onPageChange={setDashboardProductsPage}
                  />
                </div>
              </div>
            )}

            {activeTab === 'food_order' && (
              <div className="space-y-4">
                <h3 className="text-lg font-black text-brand-text pl-1">Menu Items</h3>
                {/* 3-column layout to fit the Cart sidebar */}
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                  {paginatedDashboardProducts.map(p => (
                    <FoodCard key={p.id} product={p} onOrderClick={addToCart} />
                  ))}
                </div>
                <PaginationControls
                  currentPage={dashboardProductsPage}
                  totalPages={totalDashboardProductsPages}
                  onPageChange={setDashboardProductsPage}
                />
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center border-b border-brand-card/30 pb-4">
                  <h3 className="text-lg font-black text-brand-text">Active Kitchen Orders</h3>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-sidebar text-brand-text border border-brand-card/40">
                    {kdsOrders.length} Pending
                  </span>
                </div>

                {kdsOrders.length === 0 ? (
                  <div className="py-20 text-center border-2 border-dashed border-brand-card/30 rounded-[2rem]">
                    <p className="text-sm font-bold text-brand-text/60">No active orders in prep queue.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {kdsOrders.map(order => (
                      <div key={order.id} className="bg-brand-card/25 border border-brand-card/45 rounded-[2rem] overflow-hidden flex flex-col justify-between shadow-sm">
                        <div className="p-5 space-y-4">
                          <div className="flex justify-between items-start border-b border-brand-card/35 pb-3">
                            <div>
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black text-white ${
                                order.status === 'PENDING' ? 'bg-amber-500' :
                                order.status === 'PREPARING' ? 'bg-blue-500' : 'bg-emerald-500'
                              }`}>
                                {order.status}
                              </span>
                              <h4 className="text-[10px] font-bold text-brand-text/75 uppercase tracking-wider mt-1">{order.orderNumber}</h4>
                            </div>
                            <span className="text-[10px] font-bold text-brand-text/60">{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>

                          <p className="text-xs font-bold text-brand-text">Client: <span className="opacity-80">{order.customerName || 'Guest'}</span></p>

                          <div className="space-y-2 border-t border-brand-card/10 pt-3">
                            {order.orderItems.map((item: any) => (
                              <div key={item.id} className="flex justify-between text-xs font-bold text-brand-text">
                                <span>{item.product.name}</span>
                                <span>x{item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 bg-brand-sidebar/30 border-t border-brand-card/30 grid grid-cols-2 gap-2">
                          <button
                            onClick={() => advanceOrderStatus(order.id, order.status)}
                            className="w-full py-2 bg-brand-primary text-white hover:bg-brand-primary/90 rounded-xl text-[10px] font-bold transition-all shadow-sm"
                          >
                            {order.status === 'PENDING' ? 'Start Preparing' : order.status === 'PREPARING' ? 'Mark Ready' : 'Complete'}
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('Cancel order?')) {
                                await fetch(`/api/orders/${order.id}`, {
                                  method: 'PUT',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                  },
                                  body: JSON.stringify({ status: 'CANCELLED' })
                                });
                                fetchData();
                              }
                            }}
                            className="w-full py-2 bg-rose-500/10 text-rose-500 hover:bg-rose-500/25 border border-rose-500/20 rounded-xl text-[10px] font-bold transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bills View */}
            {activeTab === 'bills' && (
              <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full animate-fade-in flex-1">
                {/* Left Side: Orders list */}
                <div className="flex-1 bg-brand-card/15 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col min-h-0">
                  <h3 className="text-lg font-black text-brand-text mb-4">Bills Ledger</h3>
                  <div className="space-y-4 overflow-y-auto pr-1 flex-1 scrollbar-thin">
                    {orders.length === 0 ? (
                      <p className="text-xs font-bold text-brand-text/60 text-center py-12">No orders found.</p>
                    ) : (
                      paginatedOrders.map(o => (
                        <div
                          key={o.id}
                          onClick={() => {
                            setSelectedOrder(o);
                            setReceiptText(null);
                            setPaymentAmount(o.totalAmount);
                          }}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                            selectedOrder?.id === o.id
                              ? 'bg-brand-active border-brand-primary/50'
                              : 'bg-brand-sidebar/20 border-brand-card/30 hover:bg-brand-sidebar/45'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="text-xs font-black text-brand-text">{o.orderNumber}</p>
                              <p className="text-[10px] text-brand-text/75 mt-0.5">
                                Client: {o.customerName || o.user?.name || 'Walk-in Guest'}
                              </p>
                              <p className="text-[10px] text-brand-text/60 mt-0.5">
                                {new Date(o.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <div className="text-right space-y-1">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black text-white ${
                                o.paymentStatus === 'PAID' ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}>
                                {o.paymentStatus}
                              </span>
                              <p className="text-xs font-black text-brand-primary">
                                MMK {Number(o.totalAmount).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <PaginationControls
                    currentPage={billsPage}
                    totalPages={totalBillsPages}
                    onPageChange={setBillsPage}
                  />
                </div>

                {/* Right Side: Selected Order Actions */}
                <div className="w-full lg:w-96 bg-brand-sidebar/35 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col gap-6 lg:sticky lg:top-28 h-auto lg:h-[calc(100vh-12rem)] overflow-y-auto scrollbar-thin">
                  {selectedOrder ? (
                    <div className="space-y-5">
                      <div className="border-b border-brand-card/25 pb-3">
                        <h4 className="text-base font-black text-brand-text">Order Details</h4>
                        <p className="text-xs font-bold text-brand-primary mt-1">{selectedOrder.orderNumber}</p>
                      </div>

                      <div className="space-y-2 text-xs font-semibold">
                        <div className="flex justify-between">
                          <span>Status:</span>
                          <span className="font-bold">{selectedOrder.status}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Payment Method:</span>
                          <span className="font-bold">{selectedOrder.paymentMethod}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Amount:</span>
                          <span className="font-bold text-brand-primary">MMK {Number(selectedOrder.totalAmount).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="bg-white/40 rounded-xl p-3 border border-brand-card/35 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-brand-text/60 border-b border-brand-card/20 pb-1 mb-1">Items</p>
                        {selectedOrder.orderItems?.map((item: any) => (
                          <div key={item.id} className="flex justify-between text-xs font-bold text-brand-text">
                            <span>{item.product?.name} x{item.quantity}</span>
                            <span>MMK {(Number(item.unitPrice) * item.quantity).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      {/* Output of Receipt */}
                      <div className="space-y-2.5">
                        <button
                          onClick={async () => {
                            try {
                              const res = await fetch(`/api/orders/${selectedOrder.id}/receipt`, {
                                headers: { 'Authorization': `Bearer ${token}` }
                              });
                              if (res.ok) {
                                setReceiptText(await res.text());
                              }
                            } catch (e) {
                              console.error(e);
                            }
                          }}
                          className="w-full py-2.5 bg-brand-primary text-white hover:bg-brand-primary/95 text-xs font-black rounded-xl shadow-sm transition-all cursor-pointer"
                        >
                          📄 Get Receipt Output
                        </button>

                        <button
                          onClick={() => handlePrintPDF(selectedOrder)}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-sm transition-all cursor-pointer"
                        >
                          🖨️ Print / Get PDF Receipt
                        </button>

                        {receiptText && (
                          <div className="relative">
                            <pre className="bg-zinc-800 text-zinc-200 text-[9px] font-mono p-4 rounded-xl overflow-x-auto border border-zinc-700 max-h-60 overflow-y-auto shadow-inner leading-relaxed scrollbar-thin">
                              {receiptText}
                            </pre>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(receiptText);
                                showNotification('Receipt copied to clipboard!', 'info');
                              }}
                              className="absolute top-2 right-2 px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded text-[8px] font-bold cursor-pointer"
                            >
                              Copy
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Add in Bill Form */}
                      {selectedOrder.paymentStatus !== 'PAID' ? (
                        <div className="bg-brand-card/30 rounded-2xl p-4 border border-brand-card/45 space-y-3.5 animate-fade-in">
                          <h5 className="text-xs font-black text-brand-text uppercase tracking-wider">💳 Settle / Add in Bill</h5>
                          
                          <div>
                            <label className="block text-[10px] font-bold text-brand-text/70 uppercase mb-1">Amount to Pay</label>
                            <input
                              type="number"
                              value={paymentAmount}
                              onChange={e => setPaymentAmount(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-brand-card bg-brand-card text-brand-text text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary font-bold"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-brand-text/70 uppercase mb-1">Payment Method</label>
                            <select
                              value={paymentMethod}
                              onChange={e => setPaymentMethod(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-brand-card bg-brand-card text-brand-text text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary font-bold"
                            >
                              <option value="CASH">Cash</option>
                              <option value="CARD">Card</option>
                              <option value="DIGITAL_WALLET">Digital Wallet</option>
                            </select>
                          </div>

                          <button
                            onClick={async () => {
                              try {
                                const res = await fetch(`/api/orders/${selectedOrder.id}/payments`, {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                  },
                                  body: JSON.stringify({ amount: parseFloat(paymentAmount), method: paymentMethod })
                                });
                                if (res.ok) {
                                  showNotification('Payment added and bill settled successfully!', 'success');
                                  fetchData();
                                  // reload selected order
                                  const updatedRes = await fetch(`/api/orders/${selectedOrder.id}`, {
                                    headers: { 'Authorization': `Bearer ${token}` }
                                  });
                                  if (updatedRes.ok) setSelectedOrder(await updatedRes.json());
                                } else {
                                  const err = await res.json();
                                  showNotification(err.error || 'Failed to settle bill', 'error');
                                }
                              } catch (e) {
                                console.error(e);
                              }
                            }}
                            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow transition-all cursor-pointer"
                          >
                            Settle Bill
                          </button>
                        </div>
                      ) : (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-center rounded-2xl py-4 font-bold text-xs">
                          ✓ This Bill is Fully Settled
                        </div>
                      )}

                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-center py-20 text-brand-text/60">
                      <p className="text-xs font-bold">Select an order from the list to view billing details, print receipt, or settle payment.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Settings View */}
            {activeTab === 'settings' && (
              <div className="w-full space-y-6 animate-fade-in flex flex-col">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-brand-card/30 pb-4 gap-3">
                  <h3 className="text-base md:text-lg font-black text-brand-text shrink-0">Control Center (Admin Settings)</h3>
                  
                  {/* Settings sub navigation */}
                  <div className="flex gap-1.5 bg-brand-sidebar/40 p-1 rounded-xl overflow-x-auto scrollbar-none -mx-1 px-1">
                    {[
                      { id: 'products', label: 'Products', roles: ['ADMIN', 'STAFF'] },
                      { id: 'categories', label: 'Categories', roles: ['ADMIN', 'STAFF'] },
                      { id: 'inventory', label: 'Inventory', roles: ['ADMIN'] },
                      { id: 'suppliers', label: 'Suppliers', roles: ['ADMIN'] },
                      { id: 'users', label: 'Users & Roles', roles: ['ADMIN'] }
                    ].filter(sub => !user || sub.roles.includes(user.role.toUpperCase())).map(sub => (
                      <button
                        key={sub.id}
                        onClick={() => setSettingsSubTab(sub.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                          settingsSubTab === sub.id
                            ? 'bg-brand-active text-brand-text shadow-sm shadow-brand-text/5'
                            : 'text-brand-text/75 hover:bg-brand-active/20'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sub Tab: Products */}
                {settingsSubTab === 'products' && (
                  <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
                    {/* Left: Products list */}
                    <div className="flex-1 bg-brand-card/15 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col">
                      <h4 className="text-xs font-black uppercase text-brand-text/60 tracking-wider mb-4">Catalog Products</h4>
                      <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-1 scrollbar-thin">
                        {paginatedSettingsProducts.map(p => (
                          <div key={p.id} className="p-3 bg-white/40 border border-brand-card/30 rounded-xl flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">🍔</span>
                              <div>
                                <p className="text-xs font-bold text-brand-text">{p.name}</p>
                                <p className="text-[10px] text-brand-primary font-semibold">
                                  MMK {Number(p.price).toLocaleString()} | Category: {p.category?.name || 'None'}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={async () => {
                                  if (confirm(`Delete ${p.name}?`)) {
                                    const res = await fetch(`/api/products/${p.id}`, {
                                      method: 'DELETE',
                                      headers: { 'Authorization': `Bearer ${token}` }
                                    });
                                    if (res.ok) {
                                      showNotification('Product deleted!', 'success');
                                      fetchSettingsData();
                                      fetchData();
                                    }
                                  }
                                }}
                                className="px-3 py-1.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <PaginationControls
                        currentPage={settingsProductsPage}
                        totalPages={totalSettingsProductsPages}
                        onPageChange={setSettingsProductsPage}
                      />
                    </div>


                    {/* Right: Product Form */}
                    <div className="w-full lg:w-96 bg-brand-sidebar/30 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 h-fit">
                      <h4 className="text-sm font-black text-brand-text mb-4">
                        Add New Product
                      </h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const url = '/api/products';
                          const method = 'POST';
                          const res = await fetch(url, {
                            method,
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({
                              ...productForm,
                              price: parseFloat(productForm.price),
                              categoryId: parseInt(productForm.categoryId)
                            })
                          });
                          if (res.ok) {
                            showNotification(productForm.id ? 'Product updated!' : 'Product added!', 'success');
                            setProductForm({ id: null, name: '', price: '', categoryId: '', description: '', imageUrl: '', isAvailable: true });
                            fetchSettingsData();
                            fetchData();
                          } else {
                            const err = await res.json();
                            showNotification(err.error || 'Failed to save product', 'error');
                          }
                        }}
                        className="space-y-3"
                      >
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Product Name</label>
                          <input
                            type="text"
                            required
                            value={productForm.name}
                            onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Price (MMK)</label>
                          <input
                            type="number"
                            required
                            value={productForm.price}
                            onChange={e => setProductForm({ ...productForm, price: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Category</label>
                          <select
                            required
                            value={productForm.categoryId}
                            onChange={e => setProductForm({ ...productForm, categoryId: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs font-bold focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          >
                            <option value="">Select Category</option>
                            {categories.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Select Dish Image</label>
                          <div className="mt-1">
                            <label className="flex flex-col items-center justify-center w-full h-24 border border-dashed border-brand-card hover:border-brand-primary/55 bg-brand-card rounded-xl cursor-pointer transition-all relative overflow-hidden group">
                              {productForm.imageUrl ? (
                                <>
                                  <img src={productForm.imageUrl} className="w-full h-full object-cover" alt="Preview" />
                                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <span className="text-[10px] font-black text-white uppercase tracking-wider">Change Image</span>
                                  </div>
                                </>
                              ) : (
                                <div className="flex flex-col items-center justify-center pt-2 pb-2">
                                  <span className="text-xl">📷</span>
                                  <p className="text-[10px] font-bold text-brand-text/70 mt-1">Click to select image file</p>
                                </div>
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setProductForm({ ...productForm, imageUrl: reader.result as string });
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Description</label>
                          <textarea
                            value={productForm.description}
                            onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs h-16 resize-none focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={productForm.isAvailable}
                            onChange={e => setProductForm({ ...productForm, isAvailable: e.target.checked })}
                            className="w-4 h-4 accent-brand-primary"
                          />
                          <span className="text-xs font-bold text-brand-text">Available in menu</span>
                        </div>
                        
                        <div className="flex gap-2 pt-2">
                          <button type="submit" className="flex-1 py-2 bg-brand-primary text-white text-xs font-bold rounded-lg shadow cursor-pointer">
                            Save
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Sub Tab: Categories */}
                {settingsSubTab === 'categories' && (
                  <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
                    <div className="flex-1 bg-brand-card/15 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col">
                      <h4 className="text-xs font-black uppercase text-brand-text/60 tracking-wider mb-4">Categories</h4>
                      <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-1 scrollbar-thin">
                        {paginatedCategories.map(c => (
                          <div key={c.id} className="p-3 bg-white/40 border border-brand-card/30 rounded-xl flex justify-between items-center">
                            <div>
                              <p className="text-xs font-bold text-brand-text">{c.name}</p>
                              <p className="text-[10px] text-brand-text/75">{c.description || 'No description'}</p>
                            </div>
                            <button
                              onClick={async () => {
                                  if (confirm(`Delete category ${c.name}?`)) {
                                    const res = await fetch(`/api/categories/${c.id}`, {
                                      method: 'DELETE',
                                      headers: { 'Authorization': `Bearer ${token}` }
                                    });
                                    if (res.ok) {
                                      showNotification('Category deleted!', 'success');
                                      fetchSettingsData();
                                      fetchData();
                                    }
                                  }
                                }}
                              className="px-3 py-1.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                      <PaginationControls
                        currentPage={categoriesPage}
                        totalPages={totalCategoriesPages}
                        onPageChange={setCategoriesPage}
                      />
                    </div>


                    <div className="w-full lg:w-96 bg-brand-sidebar/30 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 h-fit">
                      <h4 className="text-sm font-black text-brand-text mb-4">Add New Category</h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const res = await fetch('/api/categories', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify(categoryForm)
                          });
                          if (res.ok) {
                            showNotification('Category created!', 'success');
                            setCategoryForm({ id: null, name: '', description: '' });
                            fetchSettingsData();
                            fetchData();
                          } else {
                            const err = await res.json();
                            showNotification(err.error || 'Failed to create category', 'error');
                          }
                        }}
                        className="space-y-3"
                      >
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Category Name</label>
                          <input
                            type="text"
                            required
                            value={categoryForm.name}
                            onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Description</label>
                          <textarea
                            value={categoryForm.description}
                            onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs h-20 resize-none focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <button type="submit" className="w-full py-2.5 bg-brand-primary text-white text-xs font-bold rounded-lg shadow cursor-pointer">
                          Add Category
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* Sub Tab: Inventory */}
                {settingsSubTab === 'inventory' && (
                  <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
                    <div className="flex-1 bg-brand-card/15 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col">
                      <h4 className="text-xs font-black uppercase text-brand-text/60 tracking-wider mb-4">Raw Ingredient Inventory</h4>
                      <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-1 scrollbar-thin">
                        {paginatedInventory.map(item => {
                          const isLow = item.quantity < item.reorderLevel;
                          return (
                            <div key={item.id} className="p-3 bg-white/40 border border-brand-card/30 rounded-xl flex justify-between items-center">
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-xs font-bold text-brand-text">{item.name}</p>
                                  {isLow && (
                                    <span className="px-2 py-0.5 rounded bg-rose-500 text-white text-[8px] font-black uppercase tracking-wider animate-pulse">
                                      Low Stock
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-brand-text/75 mt-0.5">
                                  Stock level: <strong className={isLow ? 'text-rose-500' : 'text-brand-primary'}>{item.quantity} {item.unit}</strong> | Reorder level: {item.reorderLevel} {item.unit}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    setInventoryForm({
                                      id: item.id,
                                      name: item.name,
                                      quantity: String(item.quantity),
                                      unit: item.unit,
                                      reorderLevel: String(item.reorderLevel),
                                      supplierId: item.supplierId ? String(item.supplierId) : ''
                                    });
                                  }}
                                  className="px-3 py-1.5 bg-brand-active hover:bg-brand-active/80 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  Edit Stock
                                </button>
                                <button
                                  onClick={async () => {
                                    if (confirm(`Delete ${item.name}?`)) {
                                      const res = await fetch(`/api/inventory/${item.id}`, {
                                        method: 'DELETE',
                                        headers: { 'Authorization': `Bearer ${token}` }
                                      });
                                      if (res.ok) {
                                        showNotification('Inventory item deleted!', 'success');
                                        fetchSettingsData();
                                      }
                                    }
                                  }}
                                  className="px-3 py-1.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <PaginationControls
                        currentPage={inventoryPage}
                        totalPages={totalInventoryPages}
                        onPageChange={setInventoryPage}
                      />
                    </div>


                    <div className="w-full lg:w-96 bg-brand-sidebar/30 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 h-fit">
                      <h4 className="text-sm font-black text-brand-text mb-4">
                        {inventoryForm.id ? 'Edit Inventory Item' : 'Add Inventory Item'}
                      </h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const url = inventoryForm.id ? `/api/inventory/${inventoryForm.id}` : '/api/inventory';
                          const method = inventoryForm.id ? 'PUT' : 'POST';
                          const res = await fetch(url, {
                            method,
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({
                              ...inventoryForm,
                              quantity: parseFloat(inventoryForm.quantity),
                              reorderLevel: parseFloat(inventoryForm.reorderLevel),
                              supplierId: inventoryForm.supplierId ? parseInt(inventoryForm.supplierId) : null
                            })
                          });
                          if (res.ok) {
                            showNotification(inventoryForm.id ? 'Inventory updated!' : 'Inventory created!', 'success');
                            setInventoryForm({ id: null, name: '', quantity: '', unit: '', reorderLevel: '', supplierId: '' });
                            fetchSettingsData();
                          } else {
                            const err = await res.json();
                            showNotification(err.error || 'Failed to save inventory item', 'error');
                          }
                        }}
                        className="space-y-3"
                      >
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Item Name</label>
                          <input
                            type="text"
                            required
                            disabled={!!inventoryForm.id}
                            value={inventoryForm.name}
                            onChange={e => setInventoryForm({ ...inventoryForm, name: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs disabled:opacity-60 focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Quantity</label>
                          <input
                            type="number"
                            required
                            step="any"
                            value={inventoryForm.quantity}
                            onChange={e => setInventoryForm({ ...inventoryForm, quantity: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Unit</label>
                          <input
                            type="text"
                            required
                            value={inventoryForm.unit}
                            onChange={e => setInventoryForm({ ...inventoryForm, unit: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Reorder Level</label>
                          <input
                            type="number"
                            required
                            step="any"
                            value={inventoryForm.reorderLevel}
                            onChange={e => setInventoryForm({ ...inventoryForm, reorderLevel: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Supplier</label>
                          <select
                            value={inventoryForm.supplierId}
                            onChange={e => setInventoryForm({ ...inventoryForm, supplierId: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs font-bold focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          >
                            <option value="">None</option>
                            {allSuppliers.map(s => (
                              <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <button type="submit" className="flex-1 py-2 bg-brand-primary text-white text-xs font-bold rounded-lg shadow cursor-pointer">
                            Save
                          </button>
                          {inventoryForm.id && (
                            <button
                              type="button"
                              onClick={() => setInventoryForm({ id: null, name: '', quantity: '', unit: '', reorderLevel: '', supplierId: '' })}
                              className="px-4 py-2 bg-brand-card text-brand-text text-xs font-bold rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Sub Tab: Suppliers */}
                {settingsSubTab === 'suppliers' && (
                  <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
                    <div className="flex-1 bg-brand-card/15 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col">
                      <h4 className="text-xs font-black uppercase text-brand-text/60 tracking-wider mb-4">Suppliers</h4>
                      <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-1 scrollbar-thin">
                        {paginatedSuppliers.map(s => (
                          <div key={s.id} className="p-3 bg-white/40 border border-brand-card/30 rounded-xl flex justify-between items-center">
                            <div>
                              <p className="text-xs font-bold text-brand-text">{s.name}</p>
                              <p className="text-[10px] text-brand-text/75">{s.contactName || 'No contact'} | {s.phone || 'No phone'}</p>
                            </div>
                            <button
                              onClick={async () => {
                                if (confirm(`Delete supplier ${s.name}?`)) {
                                  const res = await fetch(`/api/suppliers/${s.id}`, {
                                    method: 'DELETE',
                                    headers: { 'Authorization': `Bearer ${token}` }
                                  });
                                  if (res.ok) {
                                    showNotification('Supplier deleted!', 'success');
                                    fetchSettingsData();
                                  }
                                }
                              }}
                              className="px-3 py-1.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                      <PaginationControls
                        currentPage={suppliersPage}
                        totalPages={totalSuppliersPages}
                        onPageChange={setSuppliersPage}
                      />
                    </div>


                    <div className="w-full lg:w-96 bg-brand-sidebar/30 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 h-fit">
                      <h4 className="text-sm font-black text-brand-text mb-4">Add New Supplier</h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const res = await fetch('/api/suppliers', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify(supplierForm)
                          });
                          if (res.ok) {
                            showNotification('Supplier added!', 'success');
                            setSupplierForm({ id: null, name: '', contactName: '', phone: '', email: '', address: '' });
                            fetchSettingsData();
                          } else {
                            const err = await res.json();
                            showNotification(err.error || 'Failed to add supplier', 'error');
                          }
                        }}
                        className="space-y-3"
                      >
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Supplier Name</label>
                          <input
                            type="text"
                            required
                            value={supplierForm.name}
                            onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Contact Person</label>
                          <input
                            type="text"
                            value={supplierForm.contactName}
                            onChange={e => setSupplierForm({ ...supplierForm, contactName: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-black uppercase text-brand-text/60">Phone Number</label>
                          <input
                            type="text"
                            value={supplierForm.phone}
                            onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                            className="w-full px-3 py-2 bg-brand-card rounded-lg border border-brand-card text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary"
                          />
                        </div>
                        <button type="submit" className="w-full py-2.5 bg-brand-primary text-white text-xs font-bold rounded-lg shadow cursor-pointer">
                          Add Supplier
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* Sub Tab: Users & Roles */}
                {settingsSubTab === 'users' && (
                  <div className="bg-brand-card/15 rounded-[1.5rem] md:rounded-[2.5rem] p-4 md:p-6 border border-brand-card/30 flex flex-col w-full">
                    <h4 className="text-xs font-black uppercase text-brand-text/60 tracking-wider mb-4">POS Users List</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-brand-card/30 text-brand-text/60 font-black uppercase tracking-wider">
                            <th className="pb-3 pl-3">Name</th>
                            <th className="pb-3">Email</th>
                            <th className="pb-3">Current Role</th>
                            <th className="pb-3">Change Role</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedUsers.map(u => (
                            <tr key={u.id} className="border-b border-brand-card/10 hover:bg-white/10">
                              <td className="py-3 pl-3 font-bold text-brand-text">{u.name}</td>
                              <td className="py-3 text-brand-text/75">{u.email}</td>
                              <td className="py-3">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black text-white ${
                                  u.role?.name === 'ADMIN' ? 'bg-rose-500' :
                                  u.role?.name === 'KITCHEN_STAFF' ? 'bg-amber-500' : 'bg-blue-500'
                                }`}>
                                  {u.role?.name}
                                </span>
                              </td>
                              <td className="py-3">
                                <select
                                  disabled={u.email === 'admin@food.co'}
                                  value={u.roleId}
                                  onChange={async (e) => {
                                    try {
                                      const newRoleId = parseInt(e.target.value);
                                      const res = await fetch(`/api/admin/users/${u.id}/role`, {
                                        method: 'PUT',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          'Authorization': `Bearer ${token}`
                                        },
                                        body: JSON.stringify({ roleId: newRoleId })
                                      });
                                      if (res.ok) {
                                        showNotification('User role updated!', 'success');
                                        fetchSettingsData();
                                      } else {
                                        showNotification('Failed to update role', 'error');
                                      }
                                    } catch (err) {
                                      console.error(err);
                                    }
                                  }}
                                  className="px-2 py-1 rounded bg-brand-card border border-brand-card font-bold text-brand-text focus:outline-none focus:ring-1 focus:ring-brand-primary"
                                >
                                  <option value="1">Admin</option>
                                  <option value="2">Cashier</option>
                                  <option value="3">Kitchen Staff</option>
                                  <option value="4">Customer</option>
                                  <option value="5">Staff</option>
                                  <option value="6">Waiter</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationControls
                      currentPage={usersPage}
                      totalPages={totalUsersPages}
                      onPageChange={setUsersPage}
                    />
                  </div>
                )}
              </div>
            )}


          </div>

          {/* 3. RIGHT CART SIDEBAR (Replicates Cart layout of UI_Reference1.png) */}
          {activeTab === 'food_order' && (
            <div className="w-full md:w-80 bg-brand-sidebar/30 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2.5rem] border border-brand-card/30 flex flex-col justify-between h-auto md:h-[calc(100vh-12rem)] md:sticky md:top-28 shadow-sm">
              <div className="space-y-6 flex-1 flex flex-col min-h-0">
                <h3 className="text-xl font-black text-brand-text border-b border-brand-card/20 pb-3">Orders</h3>

                {/* Items wrapper */}
                <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                  {cart.length === 0 ? (
                    <div className="py-20 text-center">
                      <p className="text-xs font-bold text-brand-text/60">Cart is empty.</p>
                    </div>
                  ) : (
                    cart.map(item => (
                      <div key={item.id} className="bg-brand-bg border border-brand-active/40 rounded-2xl p-3 flex gap-3 shadow-sm items-center">
                        <div className="w-10 h-10 rounded-xl bg-brand-active flex items-center justify-center shrink-0">
                          🍔
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-brand-text truncate">{item.name}</p>
                          <p className="text-[10px] font-bold text-brand-primary mt-0.5">MMK - {Number(item.price).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-1.5 bg-brand-sidebar rounded-full p-1 border border-brand-card/30 shrink-0">
                          <button onClick={() => updateCartQty(item.id, -1)} className="w-5 h-5 rounded-full bg-brand-active flex items-center justify-center text-xs font-black text-brand-text">-</button>
                          <span className="text-[10px] font-bold px-1">{item.qty}</span>
                          <button onClick={() => updateCartQty(item.id, 1)} className="w-5 h-5 rounded-full bg-brand-active flex items-center justify-center text-xs font-black text-brand-text">+</button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Cart Footer Checkout Actions */}
              <div className="space-y-4 pt-4 border-t border-brand-card/25">
                <div className="text-xs font-bold text-brand-text/75 space-y-1.5">
                  <p className="text-center font-black mb-2 flex items-center justify-center gap-1">
                    💚 Thank You For Ordering
                  </p>
                  <div className="flex justify-between">
                    <span>Service Fee</span>
                    <span>MMK - {serviceFee.toLocaleString()}</span>
                  </div>
                </div>

                <div className="bg-brand-primary text-white rounded-[1.25rem] p-4 flex justify-between items-center shadow-md font-bold">
                  <span className="text-xs uppercase tracking-wider">Total Amount</span>
                  <span className="text-lg font-black">MMK - {cartTotal.toLocaleString()}</span>
                </div>

                <button
                  onClick={checkoutOrder}
                  disabled={cart.length === 0}
                  className="w-full bg-white text-brand-primary hover:bg-zinc-50 font-black rounded-full py-3.5 text-center text-sm shadow-md transition-all disabled:opacity-50"
                >
                  Check Out
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-brand-sidebar/95 backdrop-blur-md border-t border-brand-card/25 rounded-t-[2.25rem] px-4 py-3 pb-safe flex justify-around md:hidden shadow-lg shadow-brand-text/5 transition-all">
        {[
          { id: 'dashboard', label: 'Home', roles: ['ADMIN', 'STAFF', 'WAITER'], icon: (
            <svg className="w-5.5 h-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          )},
          { id: 'food_order', label: 'Order', roles: ['ADMIN', 'STAFF', 'WAITER'], icon: (
            <svg className="w-5.5 h-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )},
          { id: 'history', label: 'Kitchen', roles: ['ADMIN', 'KITCHEN_STAFF'], icon: (
            <svg className="w-5.5 h-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
          )},
          { id: 'bills', label: 'Bills', roles: ['ADMIN', 'STAFF', 'WAITER'], icon: (
            <svg className="w-5.5 h-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          )},
          { id: 'settings', label: 'Settings', roles: ['ADMIN', 'STAFF'], icon: (
            <svg className="w-5.5 h-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          )}
        ].filter(tab => !user || tab.roles.includes(user.role.toUpperCase())).map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1.5 px-3 py-1 rounded-2xl transition-all ${
                isActive 
                  ? 'text-brand-primary font-black scale-105' 
                  : 'text-brand-text/60 hover:text-brand-text/80'
              }`}
            >
              {tab.icon}
              <span className="text-[9px] font-extrabold tracking-wide">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {notification && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-2xl shadow-xl border animate-toast max-w-sm transition-all duration-300 ${
          notification.type === 'error' 
            ? 'bg-rose-50/95 border-rose-200/80 text-rose-800' 
            : notification.type === 'success'
            ? 'bg-emerald-50/95 border-emerald-200/80 text-emerald-800'
            : 'bg-brand-sidebar/95 border-brand-active/80 text-brand-text'
        }`}>
          <span className="text-base select-none">
            {notification.type === 'error' ? '⚠️' : notification.type === 'success' ? '✅' : 'ℹ️'}
          </span>
          <span className="text-xs font-black leading-tight flex-1">{notification.message}</span>
          <button 
            onClick={() => setNotification(null)} 
            className="ml-2 w-5 h-5 flex items-center justify-center rounded-full hover:bg-black/5 text-current/60 hover:text-current transition-colors cursor-pointer select-none font-bold text-xs"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// HELPER COMPONENT: PAGINATION CONTROLS
// ============================================================================
function PaginationControls({
  currentPage,
  totalPages,
  onPageChange
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-6 mb-2 select-none">
      <button
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3.5 py-2 rounded-xl bg-brand-sidebar text-brand-text hover:bg-brand-active disabled:opacity-45 text-[10px] font-black cursor-pointer transition-colors shadow-sm"
      >
        ◀ Prev
      </button>
      <span className="text-[10px] font-black text-brand-text/75 px-3">
        Page {currentPage} of {totalPages}
      </span>
      <button
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="px-3.5 py-2 rounded-xl bg-brand-sidebar text-brand-text hover:bg-brand-active disabled:opacity-45 text-[10px] font-black cursor-pointer transition-colors shadow-sm"
      >
        Next ▶
      </button>
    </div>
  );
}

// ============================================================================
// HELPER COMPONENT: MENU FOOD CARD (Matches Card layout in screenshots)
// ============================================================================
function FoodCard({ product, onOrderClick }: { product: Product; onOrderClick: (p: Product) => void }) {
  return (
    <div className="bg-brand-sidebar/30 rounded-[1.5rem] md:rounded-[2.5rem] p-3 md:p-5 shadow-sm hover:shadow-md border border-transparent hover:border-brand-primary/20 transition-all flex flex-col justify-between h-auto md:h-96 relative group">
      <div>
        {/* Product Image Container */}
        <div className="w-full h-28 md:h-36 rounded-[1.25rem] md:rounded-[2rem] overflow-hidden bg-brand-bg relative mb-3 md:mb-4">
          <img 
            src={product.imageUrl} 
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              // Fallback if Unsplash fails
              (e.target as any).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent"></div>
          {/* Mobile quick-add floating button */}
          <button
            onClick={() => onOrderClick(product)}
            className="md:hidden absolute top-2 right-2 w-8 h-8 rounded-full bg-brand-primary/90 backdrop-blur-sm text-white flex items-center justify-center font-bold text-base shadow-lg active:scale-90 transition-transform cursor-pointer"
          >
            +
          </button>
        </div>

        {/* Star Rating Layout (Dynamic based on order sales popularity) */}
        <div className="flex gap-0.5 text-brand-primary select-none px-1">
          {Array.from({ length: product.rating || 3 }).map((_, i) => (
            <span key={i} className="text-[10px] md:text-xs">★</span>
          ))}
          {Array.from({ length: 5 - (product.rating || 3) }).map((_, i) => (
            <span key={i} className="text-[10px] md:text-xs opacity-35">★</span>
          ))}
        </div>

        {/* Card Metadata */}
        <div className="mt-1.5 md:mt-2.5 px-1">
          <h4 className="text-xs md:text-sm font-black text-brand-text truncate leading-snug">{product.name}</h4>
          <p className="text-[10px] font-bold text-brand-primary mt-0.5 md:mt-1">
            MMK - {Number(product.price).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Buttons - Desktop full, Mobile compact */}
      <div className="mt-3 md:mt-5 flex gap-2 items-center w-full px-1">
        <button
          onClick={() => onOrderClick(product)}
          className="flex-1 bg-brand-primary hover:bg-brand-primary/90 text-white text-[10px] md:text-[11px] font-extrabold py-2.5 md:py-3 px-3 md:px-5 rounded-full transition-all shadow-sm cursor-pointer select-none active:scale-95"
        >
          Order Now
        </button>
        <button
          onClick={() => onOrderClick(product)}
          className="hidden md:flex w-9.5 h-9.5 rounded-full bg-brand-primary hover:bg-brand-primary/90 text-white items-center justify-center font-bold text-lg transition-all shadow-sm cursor-pointer select-none"
        >
          +
        </button>
      </div>
    </div>
  );
}
