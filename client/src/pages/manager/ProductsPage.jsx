import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';

const CATEGORIES = [
  'Vegetables & Fruits','Dairy & Eggs','Staples & Grains','Snacks & Beverages',
  'Personal Care','Household','Meat & Seafood','Bakery','Frozen Foods','Baby & Kids',
];

const CATEGORY_EMOJI = {
  'Vegetables & Fruits':'🥦','Dairy & Eggs':'🥛','Staples & Grains':'🌾',
  'Snacks & Beverages':'🍿','Personal Care':'🧴','Household':'🏠',
  'Meat & Seafood':'🍗','Bakery':'🍞','Frozen Foods':'❄️','Baby & Kids':'👶',
};

const BLANK = {
  name:'', sku:'', brand:'', category:CATEGORIES[0], subcategory:'',
  description:'', unit:'', price:'', mrp:'', emoji:'🛒', tags:'',
};

// ── Inline form ───────────────────────────────────────────────────
function ProductForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm]       = useState(initial ?? BLANK);
  const [imgFile, setImgFile] = useState(null);
  const [imgPreview, setImgPrev] = useState(initial?.images?.[0] ?? null);
  const fileRef = useRef();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setImgFile(f);
    setImgPrev(URL.createObjectURL(f));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form, imgFile);
  };

  const field = (key, label, type = 'text', ph = '', required = false) => (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1">{label}{required && <span className="text-red-400"> *</span>}</label>
      <input
        type={type} value={form[key]} onChange={set(key)} placeholder={ph} required={required}
        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Image upload */}
      <div className="flex items-start gap-4">
        <div
          onClick={() => fileRef.current.click()}
          className="relative flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 hover:border-brand-400 transition-colors overflow-hidden"
        >
          {imgPreview
            ? <img src={imgPreview} alt="" className="h-full w-full object-cover" />
            : <span className="text-3xl">{form.emoji || '🛒'}</span>
          }
          <div className="absolute bottom-0 w-full bg-black/40 py-1 text-center text-[9px] font-bold text-white">
            {imgPreview ? 'Change' : 'Upload'}
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        <div className="flex-1 grid grid-cols-2 gap-3">
          {field('emoji','Emoji','text','🛒')}
          {field('sku','SKU *','text','PROD001',true)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {field('name','Product Name *','text','',true)}
        {field('brand','Brand')}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Category <span className="text-red-400">*</span></label>
          <select value={form.category} onChange={set('category')} required
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_EMOJI[c]} {c}</option>)}
          </select>
        </div>
        {field('subcategory','Subcategory')}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {field('unit','Unit *','text','500g, 1L, 1pc',true)}
        {field('price','Price (Rs) *','number','',true)}
        {field('mrp','MRP (Rs) *','number','',true)}
      </div>

      {field('tags','Tags (comma-separated)','text','organic, fresh, imported')}

      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1">Description</label>
        <textarea
          value={form.description} onChange={set('description')} rows={3}
          placeholder="Brief product description…"
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 resize-none"
        />
      </div>

      <div className="flex gap-3 pt-1">
        <button type="submit" disabled={saving}
          className="flex-1 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60 transition-colors">
          {saving ? 'Saving…' : (initial ? 'Save Changes' : 'Create Product')}
        </button>
        <button type="button" onClick={onCancel}
          className="rounded-xl border px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}

// ── Product row ───────────────────────────────────────────────────
function ProductRow({ product, onEdit, onToggle }) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl border bg-white p-4 transition-all hover:shadow-sm ${!product.isActive ? 'opacity-50' : ''}`}>
      {/* Image / emoji */}
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-50 overflow-hidden">
        {product.images?.[0]
          ? <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
          : <span className="text-2xl">{product.emoji}</span>
        }
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-sm text-gray-800 truncate">{product.name}</p>
          {!product.isActive && <span className="shrink-0 rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-500">Inactive</span>}
          {product.mrp > product.price && (
            <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">
              {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% OFF
            </span>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-0.5">{product.brand} · {product.unit} · <span className="font-mono">{product.sku}</span></p>
        <p className="text-xs text-brand-600 font-bold mt-0.5">Rs {product.price} <span className="text-gray-400 line-through font-normal">Rs {product.mrp}</span></p>
      </div>

      {/* Category badge */}
      <span className="hidden md:block shrink-0 rounded-full border bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
        {CATEGORY_EMOJI[product.category]} {product.category}
      </span>

      {/* Actions */}
      <div className="flex shrink-0 gap-2">
        <button onClick={() => onEdit(product)}
          className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
          Edit
        </button>
        <button onClick={() => onToggle(product)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            product.isActive
              ? 'bg-red-50 text-red-600 hover:bg-red-100'
              : 'bg-green-50 text-green-700 hover:bg-green-100'
          }`}>
          {product.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────
export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [panel, setPanel]       = useState(null);   // null | 'create' | product-obj
  const [saving, setSaving]     = useState(false);
  const [toast, setToast]       = useState('');
  const LIMIT = 20;

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (search)   params.set('search', search);
      if (category) params.set('category', category);
      // include inactive products for managers
      const { data } = await api.get(`/products?${params}&showInactive=true`);
      // client-side: also fetch inactive
      setProducts(data.data.products);
      setTotal(data.data.pagination.total);
    } catch {
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, search, category]); // eslint-disable-line

  // ── Save (create or edit) ──
  const handleSave = async (form, imgFile) => {
    setSaving(true);
    setError('');
    try {
      let product;
      const isEdit = typeof panel === 'object' && panel !== null;

      // Build payload — tags as array
      const payload = {
        ...form,
        price: Number(form.price),
        mrp:   Number(form.mrp),
        tags:  typeof form.tags === 'string'
          ? form.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : form.tags,
        slug: typeof form.slug === 'string' && form.slug
          ? form.slug
          : form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now(),
      };

      if (isEdit) {
        const { data } = await api.patch(`/products/${panel._id}`, payload);
        product = data.data.product;
      } else {
        const { data } = await api.post('/products', payload);
        product = data.data.product;
      }

      // Upload image if selected
      if (imgFile) {
        const fd = new FormData();
        fd.append('image', imgFile);
        const { data: imgData } = await api.post(`/products/${product._id}/image`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        product = imgData.data.product;
      }

      showToast(isEdit ? '✅ Product updated' : '✅ Product created');
      setPanel(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // ── Toggle active ──
  const handleToggle = async (product) => {
    try {
      if (product.isActive) {
        await api.delete(`/products/${product._id}`);
        showToast('Product deactivated');
      } else {
        await api.patch(`/products/${product._id}`, { isActive: true });
        showToast('Product activated');
      }
      load();
    } catch (err) {
      setError(err.response?.data?.message ?? 'Action failed');
    }
  };

  const pages = Math.ceil(total / LIMIT);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/manager" className="text-sm text-brand-600 hover:underline">← Dashboard</Link>
            <h1 className="text-lg font-black text-gray-800">Products</h1>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500">{total}</span>
          </div>
          <button onClick={() => setPanel('create')}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 transition-colors">
            + Add Product
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6">
        {/* Toast */}
        {toast && (
          <div className="mb-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-semibold text-green-700">
            {toast}
          </div>
        )}

        {/* Slide-in form panel */}
        {panel !== null && (
          <div className="mb-6 rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-base font-black text-gray-800">
              {panel === 'create' ? '➕ Add New Product' : `✏️ Edit: ${panel.name}`}
            </h2>
            <ProductForm
              initial={panel === 'create' ? null : panel}
              onSave={handleSave}
              onCancel={() => { setPanel(null); setError(''); }}
              saving={saving}
            />
            {error && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600 border border-red-100">{error}</p>
            )}
          </div>
        )}

        {/* Filters */}
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, brand, SKU…"
            className="flex-1 min-w-[200px] rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500">
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_EMOJI[c]} {c}</option>)}
          </select>
        </div>

        {/* Product list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-white border" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-3 text-5xl">📦</div>
            <p className="text-lg font-semibold text-gray-700">No products found</p>
            <p className="mt-1 text-sm text-gray-400">Try adjusting your search or category filter.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {products.map((p) => (
              <ProductRow key={p._id} product={p}
                onEdit={(prod) => { setPanel({ ...prod, tags: (prod.tags ?? []).join(', ') }); setError(''); }}
                onToggle={handleToggle}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
              className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-40">
              ← Prev
            </button>
            <span className="text-sm text-gray-500">Page {page} of {pages}</span>
            <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages}
              className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-40">
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
