'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChefHat,
  DollarSign,
  Edit3,
  FolderKanban,
  LayoutDashboard,
  Lock,
  LogIn,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  deleteCategoryById,
  deleteCouponAdmin,
  deleteProductById,
  fetchAllCategoriesAdmin,
  fetchAllProductsAdmin,
  fetchAllUsersAdmin,
  fetchCouponsAdmin,
  fetchNewsletterAdmin,
  fetchReservationSlotsForDate,
  sanitizeId,
  saveCategory,
  saveCouponAdmin,
  saveProduct,
  subscribeAllOrdersAdmin,
  subscribeAllReservationsAdmin,
  toggleReservationSlotBlockAdmin,
  updateOrderStatusAdmin,
  updateReservationAdmin,
  uploadProductImage,
  upsertRestaurantSettings,
} from '../services/firestoreService';
import {
  OrderStatus,
  ReservationStatus,
  type Category,
  type Coupon,
  type Order,
  type Product,
  type ProductVariation,
  type Reservation,
  type ReservationSlot,
  type RestaurantSettings,
  type UserProfile,
} from '../types/restaurant';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'reservations'
  | 'coupons'
  | 'customers'
  | 'settings';

export function AdminDashboardPage() {
  const { user, isAdmin, loading: authLoading, signInWithGoogle } = useAuth();
  const { settings, refreshAdminStore } = useStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminCategories, setAdminCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [subscribers, setSubscribers] = useState<{ email: string }[]>([]);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Product Editor Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodForm, setProdForm] = useState<Partial<Product>>({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteTargetProduct, setDeleteTargetProduct] = useState<Product | null>(null);

  // Category Editor
  const [catForm, setCatForm] = useState<Partial<Category>>({
    id: '',
    name: '',
    slug: '',
    image: '',
    description: '',
    itemCount: 0,
    displayOrder: 1,
    active: true,
  });
  const [isEditingCat, setIsEditingCat] = useState(false);

  // Reservation Slot Blocker
  const [slotDate, setSlotDate] = useState(new Date().toISOString().slice(0, 10));
  const [slotsMap, setSlotsMap] = useState<Record<string, ReservationSlot>>({});

  // Coupon Form
  const [couponForm, setCouponForm] = useState<Coupon>({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 25,
    expiryDate: '2027-12-31',
    usageLimit: 100,
    usedCount: 0,
    active: true,
  });

  // Settings Form
  const [settingsForm, setSettingsForm] = useState<RestaurantSettings>(settings);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;

    refreshAdminStore()
      .then(({ categories: cats, products: prods }) => {
        setAdminCategories(cats);
        setAdminProducts(prods);
      })
      .catch(() => {});

    const unsubOrders = subscribeAllOrdersAdmin(setOrders);
    const unsubRes = subscribeAllReservationsAdmin(setReservations);

    fetchCouponsAdmin().then(setCoupons).catch(() => {});
    fetchAllUsersAdmin().then(setCustomers).catch(() => {});
    fetchNewsletterAdmin().then(setSubscribers).catch(() => {});

    return () => {
      unsubOrders();
      unsubRes();
    };
  }, [isAdmin, refreshAdminStore]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchReservationSlotsForDate(slotDate)
      .then(setSlotsMap)
      .catch(() => {});
  }, [isAdmin, slotDate]);

  // Derived Analytics
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== OrderStatus.CANCELLED);
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) =>
      [OrderStatus.ORDER_PLACED, OrderStatus.CONFIRMED, OrderStatus.PREPARING].includes(o.orderStatus)
    ).length;
    const todayStr = new Date().toISOString().slice(0, 10);
    const todaysReservations = reservations.filter((r) => r.reservationDate === todayStr).length;

    const categoryRevenue: Record<string, number> = {};
    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const prod = adminProducts.find((p) => p.id === item.productId);
        const catName = prod?.categoryName || 'Signature';
        categoryRevenue[catName] = (categoryRevenue[catName] || 0) + item.unitPrice * item.quantity;
      });
    });

    const chartBars = Object.entries(categoryRevenue)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const popularDishes = [...adminProducts]
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, 5);

    return {
      totalRevenue,
      totalOrders: orders.length,
      totalProducts: adminProducts.length,
      totalCustomers: customers.length,
      pendingOrders,
      todaysReservations,
      chartBars,
      popularDishes,
    };
  }, [adminProducts, customers.length, orders, reservations]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false;
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase();
        const match =
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerDetails.fullName.toLowerCase().includes(q) ||
          o.customerDetails.email.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (orderDateFilter) {
        const created = o.createdAt as { toDate?: () => Date } | string | undefined;
        let dateStr = '';
        if (created && typeof created === 'object' && typeof created.toDate === 'function') {
          dateStr = created.toDate().toISOString().slice(0, 10);
        } else if (typeof created === 'string') {
          dateStr = created.slice(0, 10);
        }
        if (dateStr && dateStr !== orderDateFilter) return false;
      }
      return true;
    });
  }, [orderDateFilter, orderSearch, orderStatusFilter, orders]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#11100F] flex items-center justify-center text-[#B9ADA1]">
        Verifying permissions...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#11100F] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#1B1715] border border-[#C69A55]/30 rounded-xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#650F26]/40 border border-[#C69A55]/40 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#C69A55]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#FFFFFF]">Staff &amp; Admin Access Required</h1>
          <p className="text-sm text-[#B9ADA1] leading-relaxed">
            {!user
              ? 'Sign in with an authorized administrator Google account to access the Flavory Savoria management console.'
              : `Signed in as ${user.email}, which does not have administrator permissions.`}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            {!user && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
              >
                <LogIn className="w-4 h-4" />
                Sign In With Google
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md border border-white/15 text-[#F6EFE5] text-xs font-semibold uppercase tracking-wider"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Product Editor Handlers
  const openNewProductModal = () => {
    const defaultCat = adminCategories[0];
    setEditingProduct(null);
    setProdForm({
      id: `prod-${Date.now()}`,
      name: '',
      slug: '',
      shortDescription: '',
      description: '',
      categoryId: defaultCat?.id || 'cat-steak',
      categoryName: defaultCat?.name || 'Steak',
      images: ['/images/hero_steak_dining_1794973488290.jpg'],
      price: 25,
      discountPrice: null,
      variations: [],
      customizationGroups: [],
      ingredients: [],
      allergens: [],
      preparationTime: 20,
      stock: 25,
      available: true,
      published: true,
      featured: false,
      bestseller: false,
      chefsSpecial: false,
      vegetarian: false,
      spicy: false,
      rating: 4.8,
      reviewCount: 0,
      popularity: 70,
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setProdForm({ ...prod });
    setProductModalOpen(true);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadProductImage(file);
      setProdForm((prev) => ({
        ...prev,
        images: [...(prev.images || []), url],
      }));
      showToast('Image Added', 'Product image attached successfully.');
    } catch (error) {
      showToast('Upload Notice', error instanceof Error ? error.message : 'Please paste an image URL.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.name?.trim() || !prodForm.images || prodForm.images.length === 0) {
      showToast('Validation Error', 'Product name and at least one image are required.', 'error');
      return;
    }
    const cat = adminCategories.find((c) => c.id === prodForm.categoryId);
    const slug = (prodForm.slug || prodForm.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const payload: Product = {
      id: sanitizeId(prodForm.id || `prod-${Date.now()}`),
      name: prodForm.name.trim(),
      slug,
      shortDescription: prodForm.shortDescription || prodForm.description?.slice(0, 140) || '',
      description: prodForm.description || '',
      categoryId: prodForm.categoryId || 'cat-steak',
      categoryName: cat?.name || prodForm.categoryName || 'Steak',
      images: prodForm.images,
      price: Number(prodForm.price || 0),
      discountPrice: prodForm.discountPrice ? Number(prodForm.discountPrice) : null,
      variations: prodForm.variations || [],
      customizationGroups: prodForm.customizationGroups || [],
      ingredients: prodForm.ingredients || [],
      allergens: prodForm.allergens || [],
      preparationTime: Number(prodForm.preparationTime || 15),
      stock: Number(prodForm.stock ?? 20),
      available: Boolean(prodForm.available),
      published: Boolean(prodForm.published),
      featured: Boolean(prodForm.featured),
      bestseller: Boolean(prodForm.bestseller),
      chefsSpecial: Boolean(prodForm.chefsSpecial),
      vegetarian: Boolean(prodForm.vegetarian),
      spicy: Boolean(prodForm.spicy),
      rating: Number(prodForm.rating ?? 4.8),
      reviewCount: Number(prodForm.reviewCount ?? 0),
      popularity: Number(prodForm.popularity ?? 70),
    };

    try {
      await saveProduct(payload, !editingProduct);
      const freshProds = await fetchAllProductsAdmin();
      setAdminProducts(freshProds);
      await refreshAdminStore();
      setProductModalOpen(false);
      showToast('Product Saved', `${payload.name} updated in Firestore.`);
    } catch {
      showToast('Save Failed', 'Could not save product.', 'error');
    }
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTargetProduct) return;
    try {
      await deleteProductById(deleteTargetProduct.id);
      const fresh = await fetchAllProductsAdmin();
      setAdminProducts(fresh);
      await refreshAdminStore();
      setDeleteTargetProduct(null);
      showToast('Product Deleted', `${deleteTargetProduct.name} removed from menu.`, 'info');
    } catch {
      showToast('Delete Failed', 'Could not remove product.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name?.trim() || !catForm.image?.trim()) {
      showToast('Validation Error', 'Category name and image path are required.', 'error');
      return;
    }
    const id = catForm.id || sanitizeId(`cat-${catForm.name.toLowerCase().replace(/\s+/g, '-')}`);
    const slug = catForm.slug || catForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await saveCategory(
      {
        id,
        name: catForm.name.trim(),
        slug,
        description: catForm.description || '',
        image: catForm.image.trim(),
        itemCount: Number(catForm.itemCount ?? 0),
        displayOrder: Number(catForm.displayOrder ?? 1),
        active: Boolean(catForm.active ?? true),
      },
      !isEditingCat
    );
    const freshCats = await fetchAllCategoriesAdmin();
    setAdminCategories(freshCats);
    await refreshAdminStore();
    setCatForm({ id: '', name: '', slug: '', image: '', description: '', itemCount: 0, displayOrder: 1, active: true });
    setIsEditingCat(false);
    showToast('Category Saved', `${catForm.name} updated.`);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponForm.code.trim()) return;
    await saveCouponAdmin(couponForm);
    const fresh = await fetchCouponsAdmin();
    setCoupons(fresh);
    setCouponForm({
      code: '',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 25,
      expiryDate: '2027-12-31',
      usageLimit: 100,
      usedCount: 0,
      active: true,
    });
    showToast('Coupon Saved', 'Promotional code updated.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertRestaurantSettings(settingsForm);
    await refreshAdminStore();
    showToast('Settings Saved', 'Restaurant operational settings updated.');
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Menu & Products', icon: ChefHat },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'reservations', label: `Reservations (${reservations.length})`, icon: Calendar },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'customers', label: 'Customers & List', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const maxBar = Math.max(1, ...metrics.chartBars.map(([, val]) => val));

  return (
    <div className="min-h-screen bg-[#11100F] text-[#F6EFE5] flex">
      {/* Dark Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#161311] border-r border-[#C69A55]/20 flex flex-col transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-[#C69A55]/15 flex items-center justify-between">
          <Link href="/" className="font-display text-lg tracking-[0.14em] font-bold text-[#F6EFE5] leading-tight">
            FLAVORY SAVORIA <span className="text-[#C69A55] text-[10px] block tracking-[0.18em] font-sans mt-1">ADMIN CONSOLE</span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#B9ADA1]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#C69A55] text-[#11100F] font-semibold'
                    : 'text-[#B9ADA1] hover:bg-[#211C19] hover:text-[#F6EFE5]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <Link
            href="/"
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#C69A55]/30 text-xs font-semibold uppercase tracking-wider text-[#E6BE7A] hover:bg-[#211C19] justify-center"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[#161311] border-b border-white/10 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#F6EFE5]"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF] capitalize">
              {activeTab.replace('-', ' ')}
            </h1>
          </div>
          <div className="text-xs text-[#B9ADA1] truncate">{user.email}</div>
        </header>

        <main className="flex-1 p-6 lg:p-8 space-y-8 overflow-x-hidden">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {[
                  { label: 'Total Revenue', value: `$${metrics.totalRevenue.toFixed(2)}`, icon: DollarSign },
                  { label: 'Total Orders', value: String(metrics.totalOrders), icon: ShoppingBag },
                  { label: 'Menu Products', value: String(metrics.totalProducts), icon: Package },
                  { label: 'Customers', value: String(metrics.totalCustomers), icon: Users },
                  { label: 'Pending Orders', value: String(metrics.pendingOrders), icon: ChefHat },
                  { label: "Today's Tables", value: String(metrics.todaysReservations), icon: Calendar },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs uppercase tracking-wider text-[#B9ADA1]">{kpi.label}</span>
                        <Icon className="w-4 h-4 text-[#C69A55]" />
                      </div>
                      <p className="text-2xl font-bold text-[#F6EFE5] tabular-nums">{kpi.value}</p>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Sales Overview Chart */}
                <div className="lg:col-span-7 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6">
                  <h2 className="font-display text-xl font-semibold text-[#F6EFE5] mb-1">Revenue by Category</h2>
                  <p className="text-xs text-[#B9ADA1] mb-6">Live breakdown across active non-cancelled orders</p>
                  {metrics.chartBars.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[#B9ADA1]">
                      Place orders through checkout to visualize live revenue analytics.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {metrics.chartBars.map(([cat, amount]) => (
                        <div key={cat} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#F6EFE5] font-medium">{cat}</span>
                            <span className="tabular-nums text-[#E6BE7A]">${amount.toFixed(2)}</span>
                          </div>
                          <div className="h-2.5 bg-[#11100F] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#C69A55] to-[#E6BE7A] rounded-full"
                              style={{ width: `${Math.max(8, (amount / maxBar) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Popular Dishes */}
                <div className="lg:col-span-5 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6">
                  <h2 className="font-display text-xl font-semibold text-[#F6EFE5] mb-4">Popular Signature Dishes</h2>
                  <div className="space-y-3">
                    {metrics.popularDishes.map((dish) => (
                      <div key={dish.id} className="flex items-center gap-3 pb-3 border-b border-white/10 last:border-0">
                        <DishImage src={dish.images[0]} alt={dish.name} className="w-11 h-11 rounded object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#F6EFE5] truncate">{dish.name}</p>
                          <p className="text-xs text-[#B9ADA1]">{dish.categoryName} · Stock {dish.stock ?? 20}</p>
                        </div>
                        <span className="text-sm font-semibold text-[#E6BE7A] tabular-nums">
                          ${(dish.discountPrice || dish.price).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs text-[#C69A55] hover:text-[#E6BE7A] uppercase tracking-wider"
                  >
                    View All Orders
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#B9ADA1]">
                        <th className="py-3 pr-4">Order #</th>
                        <th className="py-3 pr-4">Customer</th>
                        <th className="py-3 pr-4">Type</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {orders.slice(0, 5).map((o) => (
                        <tr key={o.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-4 font-mono-tabular text-[#E6BE7A]">{o.orderNumber}</td>
                          <td className="py-3 pr-4">{o.customerDetails.fullName}</td>
                          <td className="py-3 pr-4 capitalize text-[#B9ADA1]">{o.orderType}</td>
                          <td className="py-3 pr-4 text-[#C69A55]">{o.orderStatus}</td>
                          <td className="py-3 text-right tabular-nums font-semibold">${o.total.toFixed(2)}</td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-[#B9ADA1]">
                            No orders placed yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS MANAGEMENT */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[#B9ADA1]">
                  Manage menu dishes, variations, pricing, stock, and homepage featured selections.
                </p>
                <button
                  type="button"
                  onClick={openNewProductModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                >
                  <Plus className="w-4 h-4" /> Add New Dish
                </button>
              </div>

              <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#B9ADA1]">
                      <th className="p-4">Dish</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Price</th>
                      <th className="p-4">Stock</th>
                      <th className="p-4">Visibility</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {adminProducts.map((prod) => (
                      <tr key={prod.id} className="hover:bg-white/[0.02]">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <DishImage src={prod.images[0]} alt={prod.name} className="w-12 h-12 rounded object-cover shrink-0" />
                            <div>
                              <p className="font-semibold text-[#F6EFE5]">{prod.name}</p>
                              <p className="text-xs text-[#B9ADA1]">
                                {prod.featured ? 'Featured · ' : ''}
                                {prod.bestseller ? 'Bestseller · ' : ''}
                                {prod.variations?.length || 0} variations
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-[#B9ADA1]">{prod.categoryName}</td>
                        <td className="p-4 tabular-nums">
                          <span className="text-[#E6BE7A] font-semibold">${prod.price.toFixed(2)}</span>
                          {prod.discountPrice && (
                            <span className="block text-xs text-emerald-400">Sale ${prod.discountPrice.toFixed(2)}</span>
                          )}
                        </td>
                        <td className="p-4 tabular-nums">{prod.stock ?? 20}</td>
                        <td className="p-4 text-xs">
                          <span className={prod.published && prod.available ? 'text-emerald-400' : 'text-[#B9ADA1]'}>
                            {prod.published ? (prod.available ? 'Published' : 'Out of Stock') : 'Draft'}
                          </span>
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(prod)}
                            className="p-2 text-[#C69A55] hover:text-[#E6BE7A]"
                            aria-label={`Edit ${prod.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetProduct(prod)}
                            className="p-2 text-[#B9ADA1] hover:text-[#E57373]"
                            aria-label={`Delete ${prod.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES MANAGEMENT */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-3">
                {adminCategories.map((cat) => (
                  <div key={cat.id} className="bg-[#1B1715] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <DishImage src={cat.image} alt={cat.name} className="w-12 h-12 rounded-full object-cover shrink-0" />
                      <div>
                        <p className="font-semibold text-[#F6EFE5]">{cat.name}</p>
                        <p className="text-xs text-[#B9ADA1]">
                          Order #{cat.displayOrder ?? 1} · {cat.itemCount ?? 0} items · {cat.active ? 'Active' : 'Hidden'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCatForm(cat);
                          setIsEditingCat(true);
                        }}
                        className="p-2 text-[#C69A55]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCategoryById(cat.id);
                          setAdminCategories(await fetchAllCategoriesAdmin());
                          await refreshAdminStore();
                          showToast('Category Deleted', cat.name, 'info');
                        }}
                        className="p-2 text-[#B9ADA1] hover:text-[#E57373]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveCategory} className="lg:col-span-5 bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 space-y-4 h-fit">
                <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">
                  {isEditingCat ? 'Edit Category' : 'Add Category'}
                </h2>
                <input
                  type="text"
                  required
                  value={catForm.name || ''}
                  onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Category Name *"
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                />
                <input
                  type="text"
                  required
                  value={catForm.image || ''}
                  onChange={(e) => setCatForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="Image Path or URL *"
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    value={catForm.itemCount ?? 0}
                    onChange={(e) => setCatForm((p) => ({ ...p, itemCount: Number(e.target.value) }))}
                    placeholder="Item Count"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                  <input
                    type="number"
                    value={catForm.displayOrder ?? 1}
                    onChange={(e) => setCatForm((p) => ({ ...p, displayOrder: Number(e.target.value) }))}
                    placeholder="Display Order"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-[#B9ADA1]">
                  <input
                    type="checkbox"
                    checked={Boolean(catForm.active ?? true)}
                    onChange={(e) => setCatForm((p) => ({ ...p, active: e.target.checked }))}
                    className="accent-[#C69A55]"
                  />
                  Active on Menu
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                  >
                    {isEditingCat ? 'Update Category' : 'Create Category'}
                  </button>
                  {isEditingCat && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingCat(false);
                        setCatForm({ id: '', name: '', slug: '', image: '', itemCount: 0, displayOrder: 1, active: true });
                      }}
                      className="px-4 py-2.5 rounded-md border border-white/15 text-xs"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* ORDERS MANAGEMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="bg-[#1B1715] border border-white/10 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#C69A55] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order # or customer..."
                    className="w-full bg-[#11100F] border border-white/15 rounded-md pl-9 pr-3 py-2 text-sm text-[#F6EFE5]"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
                >
                  <option value="all">All Order Statuses</option>
                  {Object.values(OrderStatus).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={orderDateFilter}
                  onChange={(e) => setOrderDateFilter(e.target.value)}
                  className="bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5] [color-scheme:dark]"
                />
              </div>

              <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#B9ADA1]">
                      <th className="p-4">Order #</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Items</th>
                      <th className="p-4">Payment</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Total</th>
                      <th className="p-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-white/[0.02]">
                        <td className="p-4 font-mono-tabular text-[#E6BE7A]">{ord.orderNumber}</td>
                        <td className="p-4">
                          <p className="font-medium text-[#F6EFE5]">{ord.customerDetails.fullName}</p>
                          <p className="text-xs text-[#B9ADA1]">{ord.customerDetails.phone}</p>
                        </td>
                        <td className="p-4 text-[#B9ADA1] tabular-nums">{ord.items.length} dishes</td>
                        <td className="p-4 text-xs">
                          <span className="uppercase">{ord.paymentMethod}</span> · {ord.paymentStatus}
                        </td>
                        <td className="p-4">
                          <select
                            value={ord.orderStatus}
                            onChange={async (e) => {
                              const next = e.target.value as OrderStatus;
                              await updateOrderStatusAdmin(ord.id, next);
                              showToast('Status Updated', `${ord.orderNumber} → ${next}`);
                            }}
                            className="bg-[#11100F] border border-[#C69A55]/30 rounded px-2.5 py-1.5 text-xs text-[#F6EFE5]"
                          >
                            {Object.values(OrderStatus).map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-4 text-right tabular-nums font-semibold text-[#E6BE7A]">
                          ${ord.total.toFixed(2)}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="text-xs text-[#C69A55] hover:underline"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RESERVATIONS MANAGEMENT */}
          {activeTab === 'reservations' && (
            <div className="space-y-8">
              {/* Time Slot Capacity & Blocking */}
              <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">Table Slot Availability Control</h2>
                    <p className="text-xs text-[#B9ADA1]">Block or open dining time slots for any date.</p>
                  </div>
                  <input
                    type="date"
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2 text-sm text-[#F6EFE5] [color-scheme:dark]"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {settings.availableTimeSlots.map((slot) => {
                    const info = slotsMap[slot];
                    const booked = info?.bookedGuests ?? 0;
                    const blocked = Boolean(info?.blocked);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={async () => {
                          await toggleReservationSlotBlockAdmin(slotDate, slot, !blocked, settings.tableCapacityPerSlot);
                          setSlotsMap(await fetchReservationSlotsForDate(slotDate));
                          showToast('Slot Updated', `${slot} is now ${!blocked ? 'Blocked' : 'Open'}.`);
                        }}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          blocked
                            ? 'border-[#E57373]/50 bg-[#650F26]/30'
                            : 'border-[#C69A55]/30 bg-[#11100F] hover:border-[#C69A55]'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#F6EFE5]">{slot}</p>
                        <p className="text-[11px] text-[#B9ADA1] tabular-nums mt-0.5">
                          {booked}/{settings.tableCapacityPerSlot} seats
                        </p>
                        <p className={`text-[10px] uppercase mt-1 ${blocked ? 'text-[#E57373]' : 'text-emerald-400'}`}>
                          {blocked ? 'Blocked (Click to Open)' : 'Open'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reservations Table */}
              <div className="bg-[#1B1715] border border-[#C69A55]/20 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#B9ADA1]">
                      <th className="p-4">Guest</th>
                      <th className="p-4">Date &amp; Time</th>
                      <th className="p-4">Party</th>
                      <th className="p-4">Table</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {reservations.map((res) => (
                      <tr key={res.id} className="hover:bg-white/[0.02]">
                        <td className="p-4">
                          <p className="font-medium text-[#F6EFE5]">{res.customerName}</p>
                          <p className="text-xs text-[#B9ADA1]">
                            {res.phone} · {res.email}
                          </p>
                          {res.specialRequests && <p className="text-xs italic text-[#C69A55] mt-0.5">{res.specialRequests}</p>}
                        </td>
                        <td className="p-4 tabular-nums">
                          {res.reservationDate} · {res.reservationTime}
                        </td>
                        <td className="p-4 tabular-nums">{res.guestCount} guests</td>
                        <td className="p-4">
                          <input
                            type="text"
                            defaultValue={res.tableNumber || ''}
                            placeholder="e.g. T-04"
                            onBlur={async (e) => {
                              await updateReservationAdmin(res.id, res.reservationStatus, e.target.value);
                            }}
                            className="w-20 bg-[#11100F] border border-white/15 rounded px-2 py-1 text-xs text-[#F6EFE5]"
                          />
                        </td>
                        <td className="p-4">
                          <select
                            value={res.reservationStatus}
                            onChange={async (e) => {
                              const next = e.target.value as ReservationStatus;
                              await updateReservationAdmin(res.id, next, res.tableNumber);
                              showToast('Reservation Updated', `${res.customerName} → ${next}`);
                            }}
                            className="bg-[#11100F] border border-[#C69A55]/30 rounded px-2.5 py-1.5 text-xs text-[#F6EFE5]"
                          >
                            {Object.values(ReservationStatus).map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* COUPONS */}
          {activeTab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-3">
                {coupons.map((c) => (
                  <div key={c.code} className="bg-[#1B1715] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono-tabular text-base font-bold text-[#E6BE7A]">{c.code}</p>
                      <p className="text-xs text-[#B9ADA1]">
                        {c.discountType === 'percentage' ? `${c.discountValue}% off` : `$${c.discountValue} off`} · Min $
                        {c.minOrderAmount ?? 0} · Expires {c.expiryDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCouponAdmin(c.code);
                        setCoupons(await fetchCouponsAdmin());
                        showToast('Coupon Deleted', c.code, 'info');
                      }}
                      className="p-2 text-[#B9ADA1] hover:text-[#E57373]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveCoupon} className="lg:col-span-5 bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 space-y-4 h-fit">
                <h2 className="font-display text-xl font-semibold text-[#F6EFE5]">Create Coupon</h2>
                <input
                  type="text"
                  required
                  value={couponForm.code}
                  onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="Code (e.g. WINTER25)"
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm font-mono-tabular text-[#F6EFE5]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm((p) => ({ ...p, discountType: e.target.value as 'percentage' | 'fixed' }))
                    }
                    className="bg-[#11100F] border border-white/15 rounded-md px-3 py-2.5 text-sm text-[#F6EFE5]"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm((p) => ({ ...p, discountValue: Number(e.target.value) }))}
                    className="bg-[#11100F] border border-white/15 rounded-md px-3 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    value={couponForm.minOrderAmount ?? 0}
                    onChange={(e) => setCouponForm((p) => ({ ...p, minOrderAmount: Number(e.target.value) }))}
                    placeholder="Min Order ($)"
                    className="bg-[#11100F] border border-white/15 rounded-md px-3 py-2.5 text-sm text-[#F6EFE5]"
                  />
                  <input
                    type="date"
                    value={couponForm.expiryDate}
                    onChange={(e) => setCouponForm((p) => ({ ...p, expiryDate: e.target.value }))}
                    className="bg-[#11100F] border border-white/15 rounded-md px-3 py-2.5 text-sm text-[#F6EFE5] [color-scheme:dark]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-md bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
                >
                  Save Coupon
                </button>
              </form>
            </div>
          )}

          {/* CUSTOMERS & NEWSLETTER */}
          {activeTab === 'customers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6">
                <h2 className="font-display text-xl font-semibold text-[#F6EFE5] mb-4">Registered Customers</h2>
                <div className="space-y-3">
                  {customers.map((c) => (
                    <div key={c.uid} className="flex items-center justify-between py-2.5 border-b border-white/5 text-sm">
                      <div>
                        <p className="font-medium text-[#F6EFE5]">{c.name}</p>
                        <p className="text-xs text-[#B9ADA1]">{c.email}</p>
                      </div>
                      <span className="text-xs uppercase tracking-wider text-[#C69A55]">{c.role}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#1B1715] border border-[#C69A55]/20 rounded-xl p-6">
                <h2 className="font-display text-xl font-semibold text-[#F6EFE5] mb-4">
                  Newsletter Subscribers ({subscribers.length})
                </h2>
                <div className="space-y-2 text-sm text-[#B9ADA1]">
                  {subscribers.map((s) => (
                    <div key={s.email} className="py-2 border-b border-white/5">
                      {s.email}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* RESTAURANT SETTINGS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="max-w-2xl bg-[#1B1715] border border-[#C69A55]/25 rounded-xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#F6EFE5]">Restaurant Information &amp; Fees</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Restaurant Name</label>
                  <input
                    type="text"
                    value={settingsForm.restaurantName}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, restaurantName: e.target.value }))}
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Phone</label>
                  <input
                    type="text"
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Address</label>
                <input
                  type="text"
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={settingsForm.openingHours}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, openingHours: e.target.value }))}
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Delivery Fee ($)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={settingsForm.deliveryFee}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, deliveryFee: Number(e.target.value) }))}
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Free Delivery ($)</label>
                  <input
                    type="number"
                    value={settingsForm.freeDeliveryThreshold}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, freeDeliveryThreshold: Number(e.target.value) }))}
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Slot Capacity</label>
                  <input
                    type="number"
                    value={settingsForm.tableCapacityPerSlot}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, tableCapacityPerSlot: Number(e.target.value) }))}
                    className="w-full bg-[#11100F] border border-white/15 rounded-md px-3.5 py-2.5 text-sm text-[#F6EFE5]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#C69A55] hover:bg-[#E6BE7A] text-[#11100F] text-xs font-bold uppercase tracking-wider"
              >
                <Check className="w-4 h-4" /> Save Settings
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <form
            onSubmit={handleSaveProduct}
            className="max-w-2xl w-full bg-[#1B1715] border border-[#C69A55]/35 rounded-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-2xl font-semibold text-[#F6EFE5]">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Create New Menu Dish'}
              </h3>
              <button type="button" onClick={() => setProductModalOpen(false)} className="text-[#B9ADA1]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  value={prodForm.name || ''}
                  onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Category *</label>
                <select
                  value={prodForm.categoryId || ''}
                  onChange={(e) => setProdForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
                >
                  {adminCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={prodForm.price ?? 0}
                  onChange={(e) => setProdForm((p) => ({ ...p, price: Number(e.target.value) }))}
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Discount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={prodForm.discountPrice ?? ''}
                  onChange={(e) =>
                    setProdForm((p) => ({
                      ...p,
                      discountPrice: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Stock</label>
                <input
                  type="number"
                  value={prodForm.stock ?? 20}
                  onChange={(e) => setProdForm((p) => ({ ...p, stock: Number(e.target.value) }))}
                  className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase text-[#B9ADA1] mb-1">Description</label>
              <textarea
                rows={3}
                value={prodForm.description || ''}
                onChange={(e) => setProdForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-sm text-[#F6EFE5]"
              />
            </div>

            {/* Product Images & Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs uppercase text-[#B9ADA1]">Product Images</label>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#C69A55] cursor-pointer hover:underline">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImage ? 'Uploading...' : 'Upload Image'}
                  <input type="file" accept="image/*" onChange={handleImageFileUpload} className="hidden" />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {(prodForm.images || []).map((img, i) => (
                  <div key={i} className="relative w-20 h-16 rounded overflow-hidden border border-white/15">
                    <DishImage src={img} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setProdForm((p) => ({
                          ...p,
                          images: (p.images || []).filter((_, idx) => idx !== i),
                        }))
                      }
                      className="absolute top-0.5 right-0.5 bg-black/80 text-white rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
              <input
                type="text"
                placeholder="Paste image path or URL & press Enter..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const val = (e.target as HTMLInputElement).value.trim();
                    if (val) {
                      setProdForm((p) => ({ ...p, images: [...(p.images || []), val] }));
                      (e.target as HTMLInputElement).value = '';
                    }
                  }
                }}
                className="w-full bg-[#11100F] border border-white/15 rounded-md px-3 py-2 text-xs text-[#F6EFE5]"
              />
            </div>

            {/* Variations Quick Manager */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase text-[#C69A55] font-semibold">Variations</span>
                <button
                  type="button"
                  onClick={() => {
                    const nextVar: ProductVariation = {
                      id: `var-${Date.now()}`,
                      name: 'New Portion / Style',
                      additionalPrice: 5,
                      available: true,
                      sku: `SKU-${Date.now().toString().slice(-4)}`,
                    };
                    setProdForm((p) => ({ ...p, variations: [...(p.variations || []), nextVar] }));
                  }}
                  className="text-xs text-[#E6BE7A] hover:underline"
                >
                  + Add Variation
                </button>
              </div>
              {(prodForm.variations || []).map((v, idx) => (
                <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={v.name}
                    onChange={(e) => {
                      const next = [...(prodForm.variations || [])];
                      next[idx] = { ...v, name: e.target.value };
                      setProdForm((p) => ({ ...p, variations: next }));
                    }}
                    className="col-span-5 bg-[#11100F] border border-white/15 rounded px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={v.additionalPrice}
                    onChange={(e) => {
                      const next = [...(prodForm.variations || [])];
                      next[idx] = { ...v, additionalPrice: Number(e.target.value) };
                      setProdForm((p) => ({ ...p, variations: next }));
                    }}
                    className="col-span-3 bg-[#11100F] border border-white/15 rounded px-2 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...(prodForm.variations || [])];
                      next[idx] = { ...v, sku: e.target.value };
                      setProdForm((p) => ({ ...p, variations: next }));
                    }}
                    className="col-span-3 bg-[#11100F] border border-white/15 rounded px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProdForm((p) => ({
                        ...p,
                        variations: (p.variations || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="col-span-1 text-[#E57373]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-white/10">
              {[
                { key: 'available', label: 'In Stock / Available' },
                { key: 'published', label: 'Published' },
                { key: 'featured', label: 'Homepage Featured' },
                { key: 'bestseller', label: 'Bestseller' },
                { key: 'chefsSpecial', label: "Chef's Special" },
                { key: 'vegetarian', label: 'Vegetarian' },
              ].map((flag) => (
                <label key={flag.key} className="flex items-center gap-2 text-[#B9ADA1]">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm[flag.key as keyof Product])}
                    onChange={(e) => setProdForm((p) => ({ ...p, [flag.key]: e.target.checked }))}
                    className="accent-[#C69A55]"
                  />
                  {flag.label}
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 rounded border border-white/15 text-xs text-[#B9ADA1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded bg-[#C69A55] text-[#11100F] text-xs font-bold uppercase tracking-wider"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="max-w-sm w-full bg-[#1B1715] border border-[#C69A55]/30 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#F6EFE5]">Confirm Delete</h3>
            <p className="text-sm text-[#B9ADA1]">
              Are you sure you want to permanently remove <strong>{deleteTargetProduct.name}</strong> from the menu?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTargetProduct(null)}
                className="px-4 py-2 rounded border border-white/15 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="px-4 py-2 rounded bg-[#650F26] text-[#F6EFE5] text-xs font-semibold uppercase"
              >
                Delete Dish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="max-w-xl w-full bg-[#1B1715] border border-[#C69A55]/35 rounded-xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-mono-tabular text-lg font-bold text-[#E6BE7A]">{selectedOrder.orderNumber}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5 text-[#B9ADA1]" />
              </button>
            </div>
            <div className="text-sm space-y-1 text-[#B9ADA1]">
              <p>
                <strong className="text-[#F6EFE5]">Guest:</strong> {selectedOrder.customerDetails.fullName} (
                {selectedOrder.customerDetails.phone})
              </p>
              <p>
                <strong className="text-[#F6EFE5]">Email:</strong> {selectedOrder.customerDetails.email}
              </p>
              <p>
                <strong className="text-[#F6EFE5]">Fulfillment:</strong> {selectedOrder.orderType} —{' '}
                {selectedOrder.deliveryAddress?.street}, {selectedOrder.deliveryAddress?.city}
              </p>
              {selectedOrder.deliveryAddress?.instructions && (
                <p>
                  <strong className="text-[#F6EFE5]">Delivery Note:</strong> {selectedOrder.deliveryAddress.instructions}
                </p>
              )}
              <p>
                <strong className="text-[#F6EFE5]">Payment:</strong> {selectedOrder.paymentMethod.toUpperCase()} (
                {selectedOrder.paymentStatus}){' '}
                {selectedOrder.paymentReference ? `· Ref: ${selectedOrder.paymentReference}` : ''}
              </p>
            </div>
            <div className="border-t border-white/10 pt-3 space-y-2.5">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="bg-[#11100F] p-3 rounded-lg text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-[#F6EFE5]">
                    <span>
                      {item.quantity} × {item.name} {item.variationName ? `(${item.variationName})` : ''}
                    </span>
                    <span className="tabular-nums text-[#E6BE7A]">${(item.unitPrice * item.quantity).toFixed(2)}</span>
                  </div>
                  {item.customizations.length > 0 && (
                    <p className="text-[#B9ADA1]">{item.customizations.join(' · ')}</p>
                  )}
                  {item.specialInstructions && <p className="italic text-[#C69A55]">Note: {item.specialInstructions}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
