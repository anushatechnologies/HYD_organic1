import { useCallback, useState } from "react";
import { AlertCircle, CheckCircle2, Plus, Trash2, Upload, X } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { slugify } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/supabase";
import {
  deleteCategory,
  listCategories,
  saveCategory,
  uploadStorageMedia,
} from "@/services/adminService";

function createBlankCategory(count) {
  return {
    id: `cat-${Date.now().toString(36)}`,
    slug: "",
    name: "",
    local_subtitle: "",
    description: "",
    image: "/images/cat-vegetables.jpg",
    accent_color: "#E2EBD4",
    featured: true,
    sort_order: count + 1,
  };
}

export default function CategoriesPage() {
  const { demoMode } = useAdminAuth();
  const fetcher = useCallback(() => listCategories(demoMode), [demoMode]);
  const { data: categories, loading, error, setError, reload: load } = useAdminQuery(
    fetcher,
    []
  );
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const res = await uploadStorageMedia(file, "categories", demoMode);
      setEditing((prev) => ({ ...prev, image: res.name }));
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...editing,
        slug: editing.slug?.trim() || slugify(editing.name),
        name: editing.name.trim(),
        local_subtitle: editing.local_subtitle.trim(),
        description: editing.description.trim(),
        sort_order: Number(editing.sort_order ?? 0),
      };
      await saveCategory(payload, demoMode);
      setToast(`Saved category "${payload.name}"`);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id, demoMode);
      setToast(`Deleted "${cat.name}"`);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
            Categories &amp; Display Order
          </h1>
          <p className="mt-1 text-sm text-[#5B6960]">
            Organize storefront aisles, Telugu subtitles, featured tiles, and thumbnails.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(createBlankCategory(categories.length))}
          className="inline-flex items-center gap-2 rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193825]"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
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

      {loading ? (
        <p className="text-sm text-[#5B6960]">Loading categories...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-white p-4"
            >
              <div>
                <div className="flex items-start gap-3">
                  <img
                    src={resolveMediaUrl(cat.image)}
                    alt={cat.name}
                    className="h-16 w-16 rounded-xl border border-[#E4E1D2] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#5B6960]">
                        #{cat.sort_order} · {cat.slug}
                      </span>
                      {cat.featured && (
                        <span className="rounded-full bg-[#E2EBD4] px-2 py-0.5 text-[11px] font-semibold text-[#193825]">
                          Featured
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 font-serif text-lg font-semibold text-[#193825]">
                      {cat.name}
                    </h3>
                    <p className="text-xs font-medium text-[#5B6960]">{cat.local_subtitle}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#5B6960]">{cat.description}</p>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F2F0E4] pt-3">
                <button
                  type="button"
                  onClick={() => setEditing({ ...cat })}
                  className="rounded-lg border border-[#244D34] px-3 py-1 text-xs font-semibold text-[#244D34] hover:bg-[#244D34] hover:text-white"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E1D2] pb-3">
              <h2 className="font-serif text-xl font-semibold text-[#193825]">
                {editing.name ? `Edit ${editing.name}` : "New Category"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#DDD9C8] bg-white p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Name *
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
                    Telugu Subtitle *
                  </label>
                  <input
                    required
                    value={editing.local_subtitle}
                    onChange={(e) => setEditing({ ...editing, local_subtitle: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Slug
                  </label>
                  <input
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder={slugify(editing.name) || "vegetables"}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={editing.sort_order}
                    onChange={(e) =>
                      setEditing({ ...editing, sort_order: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Image Path / Storage Upload
                </label>
                <div className="flex gap-2">
                  <input
                    value={editing.image}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    className="flex-1 rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#E2EBD4] px-3 py-2 text-xs font-semibold text-[#193825]">
                    <Upload className="h-4 w-4" />
                    {uploading ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="h-4 w-4 accent-[#244D34]"
                />
                Show on Home Featured Aisles
              </label>

              <div className="flex justify-end gap-2 pt-2">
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
                  className="rounded-xl bg-[#244D34] px-5 py-2 text-sm font-semibold text-white hover:bg-[#193825]"
                >
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

