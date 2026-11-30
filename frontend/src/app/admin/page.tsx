
'use client';

import {
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
  type FormEvent,
  type ChangeEvent,
} from 'react';

import Toast from '@/components/Toast';

import AdminLogin from '@/components/admin/AdminLogin';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminSummary from '@/components/admin/AdminSummary';
import AdminProducts from '@/components/admin/AdminProducts';
import AdminOrders from '@/components/admin/AdminOrders';
import AdminMaster from '@/components/admin/AdminMaster';

import useAdminSession from '@/hooks/admin/useAdminSession';
import useAdminData from '@/hooks/admin/useAdminData';

import type {
  AdminTab,
  ProductItem,
} from '@/types/admin';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const MAX_PRODUCT_IMAGES = 5;

// Sinkronisasi status mount untuk menghindari hydration mismatch.
const subscribeToMount = () => {
  return () => {};
};

const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

// Mengambil tanggal lokal dengan format YYYY-MM-DD.
const getTodayString = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}`;
};

export default function AdminPage() {
  // Mount State
  const isMounted = useSyncExternalStore(
    subscribeToMount,
    getClientSnapshot,
    getServerSnapshot
  );

  // Authentication
  const {
    isAuthenticated,
    getAuthHeaders,
    loginSession,
    logoutSession,
  } = useAdminSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard State
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [loading, setLoading] = useState(false);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  // Admin Data
  const {
    products,
    orders,
    categories,
    brands,
    resiInputs,
    setResiInputs,
    fetchData,
  } = useAdminData({ getAuthHeaders });

  // Product Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [weight, setWeight] = useState('1000');
  const [variant, setVariant] = useState('Standard');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Master Form State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newBrandName, setNewBrandName] = useState('');

  // Order Filter State
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const todayStr = isMounted ? getTodayString() : '';

  // Fetch data ketika sesi aktif atau filter pesanan berubah.
  useEffect(() => {
    if (!isAuthenticated) return;

    void fetchData(statusFilter, searchQuery);
  }, [isAuthenticated, fetchData, statusFilter, searchQuery]);

  // Login
  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.token) {
        loginSession(data.token);
        showToast('Berhasil masuk ke Panel Admin!');
      } else {
        setLoginError(data.error || 'Email atau password salah!');
      }
    } catch {
      setLoginError('Gagal terhubung ke server backend.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    logoutSession();

    setEmail('');
    setPassword('');

    showToast('Berhasil keluar sesi admin.');
  };

  // Product Form
  const handleImageFilesChange = (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const selected = Array.from(e.target.files || []);

    if (selected.length > MAX_PRODUCT_IMAGES) {
      showToast(
        `Maksimal ${MAX_PRODUCT_IMAGES} foto produk yang dapat diunggah sekaligus.`
      );

      setImageFiles(selected.slice(0, MAX_PRODUCT_IMAGES));
      return;
    }

    setImageFiles(selected);
  };

  const resetProductForm = () => {
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setWeight('1000');
    setVariant('Standard');
    setCategoryId('');
    setBrandId('');
    setImageFiles([]);
    setEditingId(null);
  };

  const handleEditProduct = (product: ProductItem) => {
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description || '');
    setPrice(String(product.price ?? ''));
    setStock(String(product.stock ?? ''));
    setWeight(String(product.weight ?? '1000'));
    setVariant(product.variant || 'Standard');
    setCategoryId(product.categoryId || '');
    setBrandId(product.brandId || '');
    setImageFiles([]);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const handleProductSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();

      formData.append('name', name);
      formData.append('description', description);
      formData.append('price', price);
      formData.append('stock', stock);
      formData.append('weight', weight);
      formData.append('variant', variant);

      if (categoryId) {
        formData.append('categoryId', categoryId);
      }

      if (brandId) {
        formData.append('brandId', brandId);
      }

      imageFiles
        .slice(0, MAX_PRODUCT_IMAGES)
        .forEach((file) => {
          formData.append('images', file);
        });

      const url = editingId
        ? `${API_URL}/api/products/${editingId}`
        : `${API_URL}/api/products`;

      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        showToast(
          editingId
            ? 'Produk berhasil diperbarui!'
            : 'Produk baru berhasil ditambahkan!'
        );

        resetProductForm();
        await fetchData(statusFilter, searchQuery);
      } else {
        showToast(data.error || 'Gagal menyimpan produk.');
      }
    } catch (error) {
      console.error('Submit product error:', error);
      showToast(
        'Terjadi kesalahan jaringan saat menyimpan produk.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (
    id: string,
    productName: string
  ) => {
    if (!confirm(`Hapus produk "${productName}"?`)) return;

    try {
      const res = await fetch(`${API_URL}/api/products/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        await fetchData(statusFilter, searchQuery);
        showToast('Produk berhasil dihapus.');
      } else {
        showToast('Gagal menghapus produk.');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  };

  // Category Management
  const handleAddCategory = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!newCategoryName) return;

    try {
      const res = await fetch(`${API_URL}/api/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ name: newCategoryName }),
      });

      if (res.ok) {
        setNewCategoryName('');
        await fetchData(statusFilter, searchQuery);
        showToast('Kategori berhasil ditambahkan!');
      } else {
        showToast('Gagal menambahkan kategori.');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  };

  const handleDeleteCategory = async (
    id: string,
    categoryName: string
  ) => {
    if (!confirm(`Hapus kategori "${categoryName}"?`)) return;

    try {
      const res = await fetch(`${API_URL}/api/categories/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        await fetchData(statusFilter, searchQuery);
        showToast('Kategori berhasil dihapus.');
      } else {
        showToast('Gagal menghapus kategori.');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  };

  // Brand Management
  const handleAddBrand = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!newBrandName) return;

    try {
      const res = await fetch(`${API_URL}/api/brands`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ name: newBrandName }),
      });

      if (res.ok) {
        setNewBrandName('');
        await fetchData(statusFilter, searchQuery);
        showToast('Brand berhasil ditambahkan!');
      } else {
        showToast('Gagal menambahkan brand.');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  };

  const handleDeleteBrand = async (
    id: string,
    brandName: string
  ) => {
    if (!confirm(`Hapus brand "${brandName}"?`)) return;

    try {
      const res = await fetch(`${API_URL}/api/brands/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        await fetchData(statusFilter, searchQuery);
        showToast('Brand berhasil dihapus.');
      } else {
        showToast('Gagal menghapus brand.');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  };

  // Order Management
  const handleUpdateOrderStatus = async (
    orderId: string,
    status: string
  ) => {
    const trackingNumber = resiInputs[orderId] || '';

    try {
      const res = await fetch(
        `${API_URL}/api/orders/${orderId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            status,
            trackingNumber,
          }),
        }
      );

      if (res.ok) {
        await fetchData(statusFilter, searchQuery);
        showToast(`Status pesanan diperbarui ke ${status}!`);
      } else {
        showToast('Gagal memperbarui status pesanan.');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  };

  // Loading Screen
  if (!isMounted) {
    return (
      <main className="min-h-screen bg-[#0b132b] text-slate-400 flex items-center justify-center text-xs">
        Memeriksa sesi...
      </main>
    );
  }

  // Login Screen
  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[#0b132b] text-slate-100">
        <AdminLogin
          email={email}
          password={password}
          loginError={loginError}
          loginLoading={loginLoading}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSubmit={handleLogin}
        />

        {toastMessage && (
          <Toast
            message={toastMessage}
            onClose={() => setToastMessage(null)}
          />
        )}
      </main>
    );
  }

  // Dashboard
  return (
    <main className="min-h-screen bg-[#0b132b] text-slate-100 p-6 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <AdminHeader
          activeTab={activeTab}
          orderCount={orders.length}
          onTabChange={setActiveTab}
          onLogout={handleLogout}
        />

        <AdminSummary
          orders={orders}
          todayStr={todayStr}
        />

        {activeTab === 'products' && (
          <AdminProducts
            products={products}
            categories={categories}
            brands={brands}
            name={name}
            description={description}
            price={price}
            stock={stock}
            weight={weight}
            variant={variant}
            categoryId={categoryId}
            brandId={brandId}
            imageFiles={imageFiles}
            editingId={editingId}
            loading={loading}
            onNameChange={setName}
            onDescriptionChange={setDescription}
            onPriceChange={setPrice}
            onStockChange={setStock}
            onWeightChange={setWeight}
            onVariantChange={setVariant}
            onCategoryChange={setCategoryId}
            onBrandChange={setBrandId}
            onImageFilesChange={handleImageFilesChange}
            onSubmit={handleProductSubmit}
            onReset={resetProductForm}
            onEdit={handleEditProduct}
            onDelete={handleDeleteProduct}
          />
        )}

        {activeTab === 'orders' && (
          <AdminOrders
            orders={orders}
            statusFilter={statusFilter}
            searchQuery={searchQuery}
            resiInputs={resiInputs}
            onStatusFilterChange={setStatusFilter}
            onSearchQueryChange={setSearchQuery}
            onResiChange={(orderId, value) =>
              setResiInputs((previous) => ({
                ...previous,
                [orderId]: value,
              }))
            }
            onUpdateStatus={handleUpdateOrderStatus}
          />
        )}

        {activeTab === 'master' && (
          <AdminMaster
            categories={categories}
            brands={brands}
            newCategoryName={newCategoryName}
            newBrandName={newBrandName}
            onCategoryNameChange={setNewCategoryName}
            onBrandNameChange={setNewBrandName}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onAddBrand={handleAddBrand}
            onDeleteBrand={handleDeleteBrand}
          />
        )}
      </div>

      {toastMessage && (
        <Toast
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      )}
    </main>
  );
}
