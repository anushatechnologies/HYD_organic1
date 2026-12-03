import { useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { formatINR, slugify } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/supabase";
import {
  deleteProduct,
  listCategories,
  listProducts,
  saveProductWithVariants,
  toggleProductFlag,
  uploadStorageMedia,
} from "@/services/adminService";

function createBlankProduct(categories) {
  const uid = `prod-${Date.now().toString(36)}`;
  const varId = `var-${Date.now().toString(36)}`;
  return {
    id: uid,
    slug: "",
    name: "",
    local_name: "",
    category_slug: categories[0]?.slug || "vegetables",
    short_description: "",
    description: "",
    images: [],
    default_variant_id: varId,
    tagsText: "5 AM Harvest",
    ingredientsText: "",
    farmRegion: "Chevella, Telangana",
    harvestWindow: "5:00 AM daily",
    storage_tips: "Store in a cool, ventilated basket or refrigerator crisper.",
    is_featured: false,
    is_bestseller: false,
    is_seasonal: false,
    harvested_today: true,
    is_active: true,
    variants: [
      {
        id: varId,
        weight_label: "500 g",
        price: 45,
        mrp: 58,
        stock_qty: 50,
        in_stock: true,
        sku: `HYD-${Math.floor(1000 + Math.random() * 9000)}`,
      },
    ],
  };
}

const EMPTY_CATALOG = { products: [], categories: [] };

export default function ProductsPage() {
  const { demoMode } = useAdminAuth();
  const fetcher = useCallback(async () => {
    const [prods, cats] = await Promise.all([listProducts(demoMode), listCategories(demoMode)]);
    return { products: prods, categories: cats };
  }, [demoMode]);

  const {
    data: catalog,
    setData: setCatalog,
    loading,
    error,
    setError,
    reload: load,
  } = useAdminQuery(fetcher, EMPTY_CATALOG);

  const products = catalog.products;
  const categories = catalog.categories;

  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");

  function openEditor(product) {
    if (!product) {
      setEditing(createBlankProduct(categories));
      setImageUrlInput("");
      return;
    }
    setEditing({
      ...product,
      local_name: product.local_name || "",
      tagsText: (product.tags || []).join(", "),
      ingredientsText: (product.ingredients || []).join(", "),
      farmRegion: product.sourcing?.farmRegion || "",
      harvestWindow: product.sourcing?.harvestWindow || "",
      variants:
        product.product_variants?.length > 0
          ? product.product_variants.map((v) => ({ ...v }))
          : [
              {
                id: `var-${Date.now().toString(36)}`,
                weight_label: "500 g",
                price: 50,
                mrp: 60,
                stock_qty: 25,
                in_stock: true,
                sku: `HYD-${Math.floor(1000 + Math.random() * 9000)}`,
              },
            ],
    });
    setImageUrlInput("");
  }

  async function handleToggle(productId, field, nextVal) {
    try {
      await toggleProductFlag(productId, field, nextVal, demoMode);
      setCatalog((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, [field]: nextVal } : p
        ),
      }));
    } catch (err) {
      setError(err.message || "Failed to update flag.");
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingImage(true);
    setError("");
    try {
      const uploaded = await uploadStorageMedia(file, "products", demoMode);
      setEditing((prev) => ({
        ...prev,
        images: [...(prev.images || []), uploaded.name],
      }));
    } catch (err) {
      setError(err.message || "Image upload failed.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  function addManualImage() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed || !editing) return;
    setEditing((prev) => ({
      ...prev,
      images: [...(prev.images || []), trimmed],
    }));
    setImageUrlInput("");
  }

  function addVariantRow() {
    if (!editing) return;
    const nextId = `var-${Date.now().toString(36)}-${editing.variants.length + 1}`;
    setEditing((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          id: nextId,
          weight_label: "1 kg",
          price: 90,
          mrp: 110,
          stock_qty: 25,
          in_stock: true,
          sku: `HYD-${Math.floor(1000 + Math.random() * 9000)}`,
        },
      ],
    }));
  }

  function updateVariant(idx, patch) {
    setEditing((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  }

  function removeVariant(idx) {
    setEditing((prev) => {
      if (prev.variants.length <= 1) return prev;
      const next = prev.variants.filter((_, i) => i !== idx);
      return {
        ...prev,
        variants: next,
        default_variant_id: next.some((v) => v.id === prev.default_variant_id)
          ? prev.default_variant_id
          : next[0].id,
      };
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    try {
      const cleanSlug = editing.slug?.trim() || slugify(editing.name);
      const payload = {
        id: editing.id,
        slug: cleanSlug,
        name: editing.name.trim(),
        local_name: editing.local_name?.trim() || null,
        category_slug: editing.category_slug,
        short_description: editing.short_description.trim(),
        description: editing.description.trim() || editing.short_description.trim(),
        images: editing.images?.length ? editing.images : ["/images/cat-vegetables.jpg"],
        default_variant_id: editing.default_variant_id,
        tags: editing.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        ingredients: editing.ingredientsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        nutrition: editing.nutrition || [],
        sourcing: {
          ...(editing.sourcing || {}),
          farmRegion: editing.farmRegion.trim(),
          harvestWindow: editing.harvestWindow.trim(),
        },
        storage_tips: editing.storage_tips.trim(),
        is_featured: Boolean(editing.is_featured),
        is_bestseller: Boolean(editing.is_bestseller),
        is_seasonal: Boolean(editing.is_seasonal),
        harvested_today: Boolean(editing.harvested_today),
        is_active: Boolean(editing.is_active),
      };

      await saveProductWithVariants(payload, editing.variants, demoMode);
      setToast(`Saved "${payload.name}"`);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(prod) {
    if (!window.confirm(`Delete "${prod.name}"?`)) return;
    setError("");
    try {
      await deleteProduct(prod.id, demoMode);
      setToast(`Deleted "${prod.name}"`);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  }

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category_slug !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.local_name || "").toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
            Products &amp; Harvest Stock
          </h1>
          <p className="mt-1 text-sm text-[#5B6960]">
            Manage SKUs, pack weights, pricing, dawn harvest badges, and Storage images.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2 text-sm font-semibold text-[#1B2A20] hover:bg-[#F2F0E4]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openEditor(null)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#193825]"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-[#C6D8AE] bg-[#E2EBD4] px-4 py-3 text-sm font-medium text-[#193825]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast("")}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E1D2] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6960]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by English or Telugu name..."
            className="w-full rounded-xl border border-[#DDD9C8] bg-[#FAF9F2] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#244D34] focus:bg-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#DDD9C8] bg-[#FAF9F2] px-3 py-2 text-sm outline-none focus:border-[#244D34]"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white">
        {filteredProducts.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5B6960]">No products match your search.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E4E1D2] bg-[#FAF9F2] text-xs uppercase tracking-wide text-[#5B6960]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Variants &amp; Price</th>
                  <th className="px-4 py-3 font-semibold">5 AM Harvest</th>
                  <th className="px-4 py-3 font-semibold">Featured</th>
                  <th className="px-4 py-3 font-semibold">Visible</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F0E4]">
                {filteredProducts.map((prod) => {
                  const thumb = resolveMediaUrl(prod.images?.[0]);
                  return (
                    <tr key={prod.id} className="hover:bg-[#FAF9F2]/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={thumb || "/images/cat-vegetables.jpg"}
                            alt={prod.name}
                            className="h-11 w-11 rounded-lg border border-[#E4E1D2] object-cover"
                          />
                          <div>
                            <p className="font-semibold text-[#193825]">{prod.name}</p>
                            <p className="text-xs text-[#5B6960]">
                              {prod.local_name || prod.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium uppercase text-[#5B6960]">
                        {prod.category_slug}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {(prod.product_variants || []).map((v) => (
                            <span
                              key={v.id}
                              className={`rounded-lg border px-2 py-0.5 text-xs ${
                                v.in_stock
                                  ? "border-[#E4E1D2] bg-[#FAF9F2]"
                                  : "border-red-200 bg-red-50 text-red-700"
                              }`}
                            >
                              {v.weight_label}: {formatINR(v.price)} ({v.stock_qty ?? 0})
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={Boolean(prod.harvested_today)}
                          onChange={(e) =>
                            handleToggle(prod.id, "harvested_today", e.target.checked)
                          }
                          className="h-4 w-4 accent-[#244D34]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={Boolean(prod.is_featured)}
                          onChange={(e) =>
                            handleToggle(prod.id, "is_featured", e.target.checked)
                          }
                          className="h-4 w-4 accent-[#244D34]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={Boolean(prod.is_active)}
                          onChange={(e) =>
                            handleToggle(prod.id, "is_active", e.target.checked)
                          }
                          className="h-4 w-4 accent-[#244D34]"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditor(prod)}
                            className="rounded-lg border border-[#244D34] px-3 py-1 text-xs font-semibold text-[#244D34] hover:bg-[#244D34] hover:text-white"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            aria-label={`Delete ${prod.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product & Variant Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E1D2] pb-4">
              <h2 className="font-serif text-2xl font-semibold text-[#193825]">
                {editing.name ? `Edit: ${editing.name}` : "New Harvest Product"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#DDD9C8] bg-white p-1.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Product Name *
                  </label>
                  <input
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Telugu / Local Name
                  </label>
                  <input
                    value={editing.local_name}
                    onChange={(e) => setEditing({ ...editing, local_name: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Slug (URL Key)
                  </label>
                  <input
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder={slugify(editing.name) || "auto-generated"}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Category *
                  </label>
                  <select
                    value={editing.category_slug}
                    onChange={(e) =>
                      setEditing({ ...editing, category_slug: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Short Description *
                </label>
                <input
                  required
                  value={editing.short_description}
                  onChange={(e) =>
                    setEditing({ ...editing, short_description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Full Description
                </label>
                <textarea
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>

              {/* Images */}
              <div className="rounded-xl border border-[#E4E1D2] bg-white p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase text-[#5B6960]">
                    Product Images (Storage Bucket or Path)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E2EBD4] px-3 py-1.5 text-xs font-semibold text-[#193825] hover:bg-[#d3e2bf]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? "Uploading..." : "Upload to Storage"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>
                <div className="mb-3 flex flex-wrap gap-2">
                  {(editing.images || []).map((img, i) => (
                    <div
                      key={`${img}-${i}`}
                      className="relative flex items-center gap-2 rounded-lg border border-[#E4E1D2] bg-[#FAF9F2] p-1.5 pr-7"
                    >
                      <img
                        src={resolveMediaUrl(img)}
                        alt=""
                        className="h-10 w-10 rounded object-cover"
                      />
                      <span className="max-w-[160px] truncate text-xs">{img}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute right-1.5 top-1.5 text-[#5B6960] hover:text-red-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste /images/... or products/photo.jpg"
                    className="flex-1 rounded-xl border border-[#DDD9C8] bg-[#FAF9F2] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addManualImage}
                    className="rounded-xl border border-[#DDD9C8] px-3 py-1.5 text-xs font-semibold hover:bg-[#F2F0E4]"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Variants */}
              <div className="rounded-xl border border-[#E4E1D2] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-[#5B6960]">
                    Pack Sizes &amp; Stock *
                  </span>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#244D34] px-2.5 py-1 text-xs font-semibold text-[#244D34] hover:bg-[#244D34] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Pack
                  </button>
                </div>
                <div className="space-y-2.5">
                  {editing.variants.map((v, idx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-2 gap-2 rounded-xl border border-[#E4E1D2] bg-[#FAF9F2] p-3 sm:grid-cols-6 sm:items-center"
                    >
                      <input
                        required
                        placeholder="500 g"
                        value={v.weight_label}
                        onChange={(e) => updateVariant(idx, { weight_label: e.target.value })}
                        className="rounded-lg border border-[#DDD9C8] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        required
                        type="number"
                        min="1"
                        placeholder="Price ₹"
                        value={v.price}
                        onChange={(e) => updateVariant(idx, { price: Number(e.target.value) })}
                        className="rounded-lg border border-[#DDD9C8] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        required
                        type="number"
                        min="1"
                        placeholder="MRP ₹"
                        value={v.mrp}
                        onChange={(e) => updateVariant(idx, { mrp: Number(e.target.value) })}
                        className="rounded-lg border border-[#DDD9C8] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        required
                        type="number"
                        min="0"
                        placeholder="Stock Qty"
                        value={v.stock_qty}
                        onChange={(e) =>
                          updateVariant(idx, { stock_qty: Number(e.target.value) })
                        }
                        className="rounded-lg border border-[#DDD9C8] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        required
                        placeholder="SKU"
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                        className="rounded-lg border border-[#DDD9C8] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1 text-xs">
                          <input
                            type="checkbox"
                            checked={Boolean(v.in_stock)}
                            onChange={(e) => updateVariant(idx, { in_stock: e.target.checked })}
                            className="accent-[#244D34]"
                          />
                          In Stock
                        </label>
                        {editing.variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeVariant(idx)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Farm Sourcing Region
                  </label>
                  <input
                    value={editing.farmRegion}
                    onChange={(e) => setEditing({ ...editing, farmRegion: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Tags (comma separated)
                  </label>
                  <input
                    value={editing.tagsText}
                    onChange={(e) => setEditing({ ...editing, tagsText: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-sm">
                {[
                  ["is_active", "Visible in Storefront"],
                  ["harvested_today", "5 AM Dawn Harvest"],
                  ["is_featured", "Featured on Home"],
                  ["is_bestseller", "Bestseller"],
                  ["is_seasonal", "Seasonal Pick"],
                ].map(([field, label]) => (
                  <label key={field} className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={Boolean(editing[field])}
                      onChange={(e) => setEditing({ ...editing, [field]: e.target.checked })}
                      className="h-4 w-4 accent-[#244D34]"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E4E1D2] pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#244D34] px-5 py-2 text-sm font-semibold text-white hover:bg-[#193825] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Product & Variants"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

