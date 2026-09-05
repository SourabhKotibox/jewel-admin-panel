import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  Plus,
  Copy,
  Check,
  Link2,
  KeyRound,
  Trash2,
  Pencil,
  RotateCcw,
  Ban,
  ArrowLeft,
  MessageCircle,
} from "lucide-react";
import {
  AdminCard,
  PageToolbar,
  SearchInput,
  PrimaryButton,
  OutlineButton,
  StatusBadge,
  EmptyState,
  fieldClass,
  labelClass,
} from "../components/AdminUI";
import { api, assetUrl } from "../../api/client";
import { formatPrice } from "../../data";
import { notify } from "../../utils/toast";
import { canWritePath } from "../data/adminAccess";

function shareUrl(token) {
  const base = `${window.location.origin}${(import.meta.env.BASE_URL || "/").replace(/\/?$/, "/")}`;
  return `${base}view/${token}`;
}

function formatWhen(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function hoursLeft(expiresAt) {
  if (!expiresAt) return 0;
  return Math.max(0, (new Date(expiresAt).getTime() - Date.now()) / 36e5);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function productKeys(p) {
  return [p.id, p.sku, p._id].filter(Boolean).map(String);
}

function isPicked(p, selected) {
  return productKeys(p).some((key) => selected.includes(key));
}

export default function SharedCatalogs() {
  const role = useSelector((s) => s.auth.user?.role);
  const canWrite = canWritePath(role, "/admin/shared-catalogs");

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("list");
  const [editingId, setEditingId] = useState(null);
  const [revealed, setRevealed] = useState(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState([]);

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const loadLinks = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/shared-catalogs", { portal: "admin" });
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not load client links");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    setProductsLoading(true);
    try {
      const data = await api("/products?all=1", { portal: "admin" });
      setProducts(
        (Array.isArray(data) ? data : []).map((p) => ({
          ...p,
          id: p.sku || p.id || String(p._id),
        }))
      );
    } catch (err) {
      notify.error(err.message || "Could not load products");
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    loadLinks();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const status = p.status || "Active";
      if (statusFilter === "Out of Stock") {
        const oos = status === "Out of Stock" || (status !== "Draft" && Number(p.stock) <= 0);
        if (!oos) return false;
      } else if (statusFilter !== "All" && status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.id || "").toLowerCase().includes(q) ||
        String(p.sku || "").toLowerCase().includes(q)
      );
    });
  }, [products, query, statusFilter]);

  const resetForm = (row = null) => {
    setEditingId(row?.id || null);
    setTitle(row?.title || "");
    setClientName(row?.clientName || "");
    setNote(row?.note || "");
    setSelected(row?.productIds || []);
    setQuery("");
    setStatusFilter("All");
    setRevealed(null);
    setMode("form");
  };

  const startCreate = () => {
    resetForm();
    if (!products.length) loadProducts();
  };

  const startEdit = async (row) => {
    resetForm(row);
    if (!products.length) await loadProducts();
    try {
      const full = await api(`/shared-catalogs/${row.id}`, { portal: "admin" });
      const ids = (full.products || []).map((p) => p.sku || p.id || String(p._id));
      setSelected(ids.length ? ids : full.productIds || row.productIds || []);
      setTitle(full.title || row.title || "");
      setClientName(full.clientName || "");
      setNote(full.note || "");
    } catch {
      /* keep list data */
    }
  };

  const toggleProduct = (p) => {
    const keys = productKeys(p);
    setSelected((prev) =>
      isPicked(p, prev) ? prev.filter((id) => !keys.includes(id)) : [...prev, p.id || String(p._id)]
    );
  };

  const toggleFiltered = () => {
    const keys = filteredProducts.flatMap(productKeys);
    const allOn = filteredProducts.length > 0 && filteredProducts.every((p) => isPicked(p, selected));
    setSelected((prev) =>
      allOn
        ? prev.filter((id) => !keys.includes(id))
        : [...new Set([...prev, ...filteredProducts.map((p) => p.id)])]
    );
  };

  const save = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      notify.error("Give this collection a title");
      return;
    }
    if (!selected.length) {
      notify.error("Select at least one product");
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: title.trim(),
        clientName: clientName.trim(),
        note: note.trim(),
        productIds: selected,
      };
      if (editingId) {
        await api(`/shared-catalogs/${editingId}`, { method: "PUT", body, portal: "admin" });
        notify.success("Client link updated");
        setMode("list");
        await loadLinks();
      } else {
        const created = await api("/shared-catalogs", { method: "POST", body, portal: "admin" });
        setRevealed(created);
        notify.success("Client link created — copy the passcode now");
        await loadLinks();
        setMode("created");
      }
    } catch (err) {
      notify.error(err.message || "Could not save client link");
    } finally {
      setSaving(false);
    }
  };

  const regenerate = async (row) => {
    if (!window.confirm("Generate a new 24-hour passcode? The previous passcode will stop working.")) return;
    try {
      const updated = await api(`/shared-catalogs/${row.id}/passcode`, {
        method: "POST",
        portal: "admin",
      });
      setRevealed(updated);
      setMode("created");
      notify.success("New passcode generated");
      await loadLinks();
    } catch (err) {
      notify.error(err.message || "Could not regenerate passcode");
    }
  };

  const revoke = async (row) => {
    if (!window.confirm("Revoke this link? The customer will no longer be able to open it.")) return;
    try {
      await api(`/shared-catalogs/${row.id}/revoke`, { method: "POST", portal: "admin" });
      notify.success("Link revoked");
      await loadLinks();
    } catch (err) {
      notify.error(err.message || "Could not revoke link");
    }
  };

  const remove = async (row) => {
    if (!window.confirm("Delete this client link permanently?")) return;
    try {
      await api(`/shared-catalogs/${row.id}`, { method: "DELETE", portal: "admin" });
      notify.success("Link deleted");
      await loadLinks();
    } catch (err) {
      notify.error(err.message || "Could not delete link");
    }
  };

  if (mode === "form") {
    return (
      <div className="animate-fade-up">
        <PageToolbar>
          <button
            type="button"
            onClick={() => setMode("list")}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest2 text-noir/50 hover:text-noir"
          >
            <ArrowLeft size={14} /> Back to links
          </button>
        </PageToolbar>

        <form onSubmit={save} className="space-y-6">
          <AdminCard title={editingId ? "Edit client link" : "New client link"} subtitle="Choose any products — including drafts — then share the private link and passcode.">
            <div className="p-5 grid md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Collection title</label>
                <input className={fieldClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bridal edit for Ananya" required />
              </div>
              <div>
                <label className={labelClass}>Client name</label>
                <input className={fieldClass} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Ananya Mehra" />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Private note (shown to the client)</label>
                <textarea
                  className={`${fieldClass} min-h-[88px]`}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="A short selection we prepared for your visit."
                />
              </div>
            </div>
          </AdminCard>

          <AdminCard
            title="Select products"
            subtitle={`${selected.length} selected · Active and inactive pieces can both be included`}
            action={
              <OutlineButton type="button" onClick={toggleFiltered}>
                {filteredProducts.length > 0 && filteredProducts.every((p) => isPicked(p, selected))
                  ? "Clear visible"
                  : "Select visible"}
              </OutlineButton>
            }
          >
            <div className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or SKU..." />
                <div className="flex flex-wrap gap-2">
                  {["All", "Active", "Draft", "Out of Stock"].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-2 text-[10px] uppercase tracking-widest2 border rounded-xl transition-colors ${
                        statusFilter === status
                          ? "bg-noir text-champagne border-champagne"
                          : "bg-white text-noir/60 border-champagne/20 hover:border-champagne"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {productsLoading ? (
                <p className="text-sm text-noir/45 py-10 text-center">Loading products…</p>
              ) : filteredProducts.length === 0 ? (
                <EmptyState title="No products match" description="Try another search or status filter." />
              ) : (
                <div className="max-h-[480px] overflow-y-auto border border-champagne/15 rounded-xl">
                  {filteredProducts.map((p) => {
                    const on = isPicked(p, selected);
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-3 px-4 py-3 border-b border-champagne/10 last:border-0 cursor-pointer ${
                          on ? "bg-champagne/10" : "hover:bg-stone-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleProduct(p)}
                          className="accent-noir w-4 h-4"
                        />
                        <div className="w-10 aspect-[3/4] rounded-sm overflow-hidden bg-stone-100 shrink-0">
                          {p.images?.[0] ? (
                            <img src={assetUrl(p.images[0])} alt="" className="w-full h-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-noir truncate">{p.name}</p>
                          <p className="text-[11px] text-noir/45 font-mono">{p.id}</p>
                        </div>
                        <StatusBadge status={p.status || "Active"} />
                        <span className="text-sm text-noir/70 hidden sm:block">{formatPrice(p.price)}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </AdminCard>

          <div className="flex justify-end gap-2">
            <OutlineButton type="button" onClick={() => setMode("list")}>
              Cancel
            </OutlineButton>
            {canWrite && (
              <PrimaryButton type="submit" disabled={saving}>
                <Link2 size={14} /> {saving ? "Saving…" : editingId ? "Save changes" : "Create link & passcode"}
              </PrimaryButton>
            )}
          </div>
        </form>
      </div>
    );
  }

  if (mode === "created" && revealed) {
    const url = shareUrl(revealed.token);
    return (
      <CredentialsCard
        revealed={revealed}
        url={url}
        onDone={() => {
          setMode("list");
          setRevealed(null);
        }}
        onCreateAnother={startCreate}
      />
    );
  }

  return (
    <div className="animate-fade-up">
      <PageToolbar>
        <p className="text-sm text-noir/55 max-w-xl">
          Create a private link with only the pieces you choose — including drafts. Send the link and a 24-hour passcode to your client separately.
        </p>
        {canWrite && (
          <PrimaryButton type="button" onClick={startCreate}>
            <Plus size={14} /> New client link
          </PrimaryButton>
        )}
      </PageToolbar>

      {error && <p className="text-sm text-rose-600 mb-4">{error}</p>}
      {loading ? (
        <p className="text-sm text-noir/45 py-16 text-center">Loading client links…</p>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No client links yet"
          description="Create a private collection, pick products, then share the link and passcode with a client."
        />
      ) : (
        <AdminCard>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-champagne/15 text-left text-[10px] uppercase tracking-widest2 text-noir/40">
                  <th className="px-4 py-3">Collection</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Passcode expires</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-champagne/5 hover:bg-stone-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-noir">{row.title}</p>
                      {row.note ? <p className="text-[11px] text-noir/45 line-clamp-1 mt-0.5">{row.note}</p> : null}
                    </td>
                    <td className="px-4 py-3 text-noir/70">{row.clientName || "—"}</td>
                    <td className="px-4 py-3">{row.productCount || 0}</td>
                    <td className="px-4 py-3 text-noir/70">
                      <p>{formatWhen(row.expiresAt)}</p>
                      {row.status === "Active" && (
                        <p className="text-[11px] text-noir/40">{hoursLeft(row.expiresAt).toFixed(1)}h left</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <IconBtn
                          title="Copy link"
                          onClick={async () => {
                            const ok = await copyText(shareUrl(row.token));
                            notify[ok ? "success" : "error"](ok ? "Link copied" : "Could not copy");
                          }}
                        >
                          <Copy size={15} />
                        </IconBtn>
                        {canWrite && (
                          <IconBtn title="New passcode" onClick={() => regenerate(row)}>
                            <KeyRound size={15} />
                          </IconBtn>
                        )}
                        <IconBtn title="Edit products" onClick={() => startEdit(row)}>
                          <Pencil size={15} />
                        </IconBtn>
                        {canWrite && row.isActive && (
                          <IconBtn title="Revoke" onClick={() => revoke(row)}>
                            <Ban size={15} />
                          </IconBtn>
                        )}
                        {canWrite && (
                          <IconBtn title="Delete" onClick={() => remove(row)} danger>
                            <Trash2 size={15} />
                          </IconBtn>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}
    </div>
  );
}

function IconBtn({ children, title, onClick, danger }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-2 rounded-lg ${danger ? "text-noir/40 hover:text-rose-600" : "text-noir/40 hover:text-champagne-dark"}`}
    >
      {children}
    </button>
  );
}

function CredentialsCard({ revealed, url, onDone, onCreateAnother }) {
  const [copied, setCopied] = useState("");

  const mark = (key) => {
    setCopied(key);
    setTimeout(() => setCopied(""), 1600);
  };

  const waText = [
    revealed.clientName ? `Hi ${revealed.clientName},` : "Hi,",
    "",
    "Here is a private jewellery selection prepared for you:",
    url,
    "",
    `Passcode: ${revealed.passcode}`,
    "This passcode expires in 24 hours.",
  ].join("\n");

  return (
    <div className="animate-fade-up max-w-2xl">
      <AdminCard title="Send these to your client" subtitle="The passcode is shown only once. Share it separately from the link if you prefer.">
        <div className="p-5 space-y-4">
          <SecretRow
            label="Private link"
            value={url}
            copied={copied === "link"}
            onCopy={async () => {
              const ok = await copyText(url);
              if (ok) mark("link");
              notify[ok ? "success" : "error"](ok ? "Link copied" : "Could not copy");
            }}
          />
          <SecretRow
            label="24-hour passcode"
            value={revealed.passcode}
            emphasis
            copied={copied === "code"}
            onCopy={async () => {
              const ok = await copyText(revealed.passcode);
              if (ok) mark("code");
              notify[ok ? "success" : "error"](ok ? "Passcode copied" : "Could not copy");
            }}
          />
          <p className="text-xs text-noir/50">
            Expires {formatWhen(revealed.expiresAt)}. After that, generate a new passcode from the list.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <PrimaryButton
              type="button"
              onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(waText)}`, "_blank")}
            >
              <MessageCircle size={14} /> WhatsApp to client
            </PrimaryButton>
            <OutlineButton type="button" onClick={onCreateAnother}>
              <RotateCcw size={14} /> Create another
            </OutlineButton>
            <OutlineButton type="button" onClick={onDone}>
              Done
            </OutlineButton>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}

function SecretRow({ label, value, onCopy, copied, emphasis }) {
  return (
    <div>
      <p className={labelClass}>{label}</p>
      <div className="flex items-center gap-2">
        <code
          className={`flex-1 px-4 py-3 rounded-xl border text-sm break-all ${
            emphasis ? "bg-noir text-champagne border-champagne font-semibold tracking-[0.2em]" : "bg-stone-50 border-champagne/20 text-noir"
          }`}
        >
          {value}
        </code>
        <OutlineButton type="button" onClick={onCopy} className="shrink-0 px-3">
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </OutlineButton>
      </div>
    </div>
  );
}
