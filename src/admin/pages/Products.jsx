import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Eye, EyeOff, FileDown } from "lucide-react";
import { formatPrice } from "../data/adminData";
import {
  AdminCard,
  PageToolbar,
  SearchInput,
  PrimaryButton,
  OutlineButton,
  StatusBadge,
  EmptyState,
  fieldClass,
} from "../components/AdminUI";
import { exportTablePdf, rowsFromObjects } from "../../utils/pdfExport";
import { api, assetUrl } from "../../api/client";

function productCategories(p) {
  const raw = Array.isArray(p?.categories)
    ? p.categories
    : Array.isArray(p?.category)
    ? p.category
    : p?.category
    ? [p.category]
    : [];
  return [...new Set(raw.map((c) => String(c || "").trim()).filter(Boolean))];
}

function productImages(p) {
  return (Array.isArray(p?.images) ? p.images : []).map((src) => assetUrl(src)).filter(Boolean);
}

export default function Products() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await api("/products?all=1", { portal: "admin" });
      setItems(
        (Array.isArray(rows) ? rows : []).map((p) => ({
          ...p,
          id: p.sku || p.id || String(p._id),
        }))
      );
    } catch (err) {
      setError(err.message || "Could not load products");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const categories = useMemo(() => {
    const seen = new Map();
    items.forEach((p) => {
      productCategories(p).forEach((name) => {
        const key = name.toLowerCase();
        if (!seen.has(key)) seen.set(key, name);
      });
    });
    return ["All", ...[...seen.values()].sort((a, b) => a.localeCompare(b))];
  }, [items]);

  const filtered = items.filter((p) => {
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      String(p.name || "").toLowerCase().includes(q) ||
      String(p.id || "").toLowerCase().includes(q) ||
      String(p.celeb || "").toLowerCase().includes(q);
    const productCats = productCategories(p);
    const matchesCat =
      category === "All" || productCats.some((c) => c.toLowerCase() === category.toLowerCase());
    const matchesStatus = status === "All" || (p.status || "Active") === status;
    return matchesQuery && matchesCat && matchesStatus;
  });

  const toggleStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === "Draft" ? "Active" : "Draft";
    try {
      await api(`/products/${id}`, { method: "PUT", body: { status: nextStatus }, portal: "admin" });
      setItems((prev) => prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)));
    } catch (err) {
      alert(err.message || "Status update failed");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Remove this product from the catalogue?")) return;
    try {
      await api(`/products/${id}`, { method: "DELETE", portal: "admin" });
      setItems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err.message || "Delete failed");
    }
  };

  return (
    <div className="animate-fade-up">
      <PageToolbar>
        <div className="flex flex-col lg:flex-row gap-3 flex-1 min-w-0">
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, SKU, celeb..."
            className="sm:w-72"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${fieldClass} sm:w-64 bg-white`}
            aria-label="Filter by category"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? `All categories (${items.length})` : cat}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`${fieldClass} sm:w-44 bg-white`}
            aria-label="Filter by status"
          >
            {["All", "Active", "Draft", "Out of Stock"].map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All statuses" : s}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <OutlineButton
            type="button"
            onClick={() =>
              exportTablePdf({
                title: "Madhu · Products",
                headers: ["SKU", "Name", "Category", "Tag", "Price"],
                rows: rowsFromObjects(
                  filtered.map((p) => ({
                    ...p,
                    category: productCategories(p).join(", "),
                  })),
                  ["id", "name", "category", "tag", "price"]
                ),
                filename: "madhu-products.pdf",
              })
            }
          >
            <FileDown size={14} /> Export PDF
          </OutlineButton>
          <Link to="/admin/products/new">
            <PrimaryButton type="button">
              <Plus size={14} /> Add Product
            </PrimaryButton>
          </Link>
        </div>
      </PageToolbar>

      <p className="text-xs text-noir/45 mb-4">
        Showing {filtered.length} of {items.length} products
        {category !== "All" ? ` in ${category}` : ""}
        {status !== "All" ? ` · ${status}` : ""}
      </p>

      {error && <p className="text-sm text-rose-600 mb-4">{error}</p>}
      {loading ? (
        <p className="text-sm text-noir/45 py-16 text-center">Loading products…</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No products"
          description="Try another search or category, or add a product with 3:4 images."
        />
      ) : (
        <AdminCard>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-champagne/15 text-left text-[10px] uppercase tracking-widest2 text-noir/40">
                  <th className="px-4 py-3">Images</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const cats = productCategories(p);
                  const images = productImages(p);
                  const extra = Math.max(0, images.length - 4);
                  return (
                    <tr key={p.id} className="border-b border-champagne/5 hover:bg-stone-50/80 align-middle">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 min-w-[148px]">
                          {images.length ? (
                            images.slice(0, 4).map((src, i) => (
                              <div
                                key={`${p.id}-${i}`}
                                className="relative w-11 aspect-[3/4] rounded-sm overflow-hidden bg-stone-100 shrink-0 border border-champagne/15"
                              >
                                <img
                                  src={src}
                                  alt={i === 0 ? p.name : `${p.name} ${i + 1}`}
                                  className="absolute inset-0 w-full h-full object-cover object-center"
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.style.visibility = "hidden";
                                  }}
                                />
                                {i === 0 && (
                                  <span className="absolute bottom-0 inset-x-0 text-[7px] uppercase tracking-wider bg-noir/75 text-champagne text-center leading-4">
                                    Cover
                                  </span>
                                )}
                                {i === 3 && extra > 0 && (
                                  <span className="absolute inset-0 bg-noir/65 text-champagne text-[10px] font-mono flex items-center justify-center">
                                    +{extra}
                                  </span>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className="w-11 aspect-[3/4] rounded-sm bg-stone-100 border border-dashed border-champagne/25 shrink-0" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{p.id}</td>
                      <td className="px-4 py-3 font-medium text-noir min-w-[160px]">{p.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {cats.length ? (
                            cats.map((c) => (
                              <span
                                key={c}
                                className="inline-flex px-2 py-0.5 text-[10px] uppercase tracking-widest2 border border-champagne/20 rounded-full text-noir/60 bg-stone-50"
                              >
                                {c}
                              </span>
                            ))
                          ) : (
                            <span className="text-noir/35">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={p.status || "Active"} />
                          {p.tag ? <StatusBadge status={p.tag} /> : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">{formatPrice(p.price)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => toggleStatus(p.id, p.status || "Active")}
                            className={`p-2 hover:text-noir ${p.status === "Draft" ? "text-rose-500" : "text-emerald-600"}`}
                            title={
                              p.status === "Draft"
                                ? "Hidden (Click to show)"
                                : p.status === "Out of Stock"
                                ? "Visible as out of stock (Click to hide)"
                                : "Active (Click to hide)"
                            }
                          >
                            {p.status === "Draft" ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <Link
                            to={`/admin/products/${p.id}`}
                            className="p-2 text-noir/40 hover:text-champagne-dark"
                            title="Edit"
                          >
                            <Pencil size={16} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => remove(p.id)}
                            className="p-2 text-noir/40 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}
    </div>
  );
}
