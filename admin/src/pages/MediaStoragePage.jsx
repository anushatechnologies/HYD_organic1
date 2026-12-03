import { useCallback, useState } from "react";
import { AlertCircle, CheckCircle2, Copy, Trash2, Upload, X } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { STORAGE_BUCKET } from "@/lib/supabase";
import {
  deleteStorageMedia,
  listStorageMedia,
  uploadStorageMedia,
} from "@/services/adminService";

const FOLDERS = ["products", "categories", "banners", ""];

export default function MediaStoragePage() {
  const { demoMode } = useAdminAuth();
  const [folder, setFolder] = useState("products");
  const fetcher = useCallback(() => listStorageMedia(folder, demoMode), [folder, demoMode]);
  const { data: items, loading, error, setError, reload: load } = useAdminQuery(fetcher, []);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const created = await uploadStorageMedia(file, folder || "products", demoMode);
      setToast(`Uploaded ${created.name}`);
      await load();
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.name}" from ${STORAGE_BUCKET}?`)) return;
    try {
      await deleteStorageMedia(item.name, demoMode);
      setToast(`Deleted ${item.name}`);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  }

  async function copyPath(text) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`Copied "${text}"`);
    } catch {
      setToast(text);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
            Supabase Storage Media
          </h1>
          <p className="mt-1 text-sm text-[#5B6960]">
            Upload and manage images inside the public <code>{STORAGE_BUCKET}</code> bucket.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193825]">
          <Upload className="h-4 w-4" />
          {uploading ? "Uploading..." : `Upload to /${folder || "root"}`}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUpload}
            className="hidden"
            disabled={uploading}
          />
        </label>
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

      <div className="flex flex-wrap gap-2">
        {FOLDERS.map((f) => (
          <button
            key={f || "root"}
            type="button"
            onClick={() => setFolder(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              folder === f
                ? "bg-[#244D34] text-white"
                : "border border-[#DDD9C8] bg-white text-[#1B2A20] hover:bg-[#F2F0E4]"
            }`}
          >
            {f ? `/${f}` : "Bucket Root"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-[#5B6960]">Listing bucket objects...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD9C8] bg-white p-10 text-center text-sm text-[#5B6960]">
          No files found in <code>{folder || "bucket root"}</code>. Use Upload above to add images.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.name}
              className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white"
            >
              <img
                src={item.url}
                alt={item.name}
                className="h-40 w-full object-cover bg-[#FAF9F2]"
              />
              <div className="p-3">
                <p className="truncate text-xs font-semibold text-[#193825]">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-[#5B6960]">
                  {item.size ? `${Math.round(item.size / 1024)} KB` : "Storage object"}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyPath(item.name)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD9C8] px-2.5 py-1 text-xs font-semibold hover:bg-[#F2F0E4]"
                  >
                    <Copy className="h-3 w-3" /> Copy Path
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

