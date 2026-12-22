import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X, Quote, Star } from "lucide-react";
import ProductCard from "../components/product/ProductCard";
import SeoHead from "../components/SeoHead";
import { api, assetUrl } from "../api/client";
import { formatPrice, whatsappNumber } from "../data";
import useStorefrontStore from "../store/useStorefrontStore";
import { trustBadges } from "../data/testimonials";
import { ShieldCheck, RefreshCcw, Truck, Store, Globe, Award } from "lucide-react";

function normalizeProduct(p) {
  return {
    ...p,
    id: p.sku || p.id || String(p._id),
    slug: p.slug || p.sku,
    images: (p.images || []).map((img) => assetUrl(img)).filter(Boolean),
    videos: (p.videos || []).map((src) => assetUrl(src)).filter(Boolean),
  };
}

const FALLBACK_CATEGORIES = [
  "All",
  "Necklaces",
  "Earrings",
  "Rings",
  "Diamond Rings",
  "Polki Rings",
  "Gold Rings",
  "Bracelets",
  "Bangles",
  "Pendants",
  "Accessories",
  "Sets",
];

const PARENT_NAMES = new Set([
  "Necklaces",
  "Earrings",
  "Rings",
  "Bracelets",
  "Bangles",
  "Pendants",
  "Accessories",
  "Sets",
  "Chokers",
  "Jhumkas",
  "Chandbalis",
]);

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "newest", label: "Newest" },
];

export default function ShopFilter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const category = searchParams.get("category") || "All";
  const q = searchParams.get("q") || "";
  const sortBy = searchParams.get("sort") || "featured";
  const minPrice = searchParams.get("min") || "";
  const maxPrice = searchParams.get("max") || "";
  const polki = searchParams.get("polki") === "1";
  const diamond = searchParams.get("diamond") === "1";
  const bridal = searchParams.get("bridal") === "1";
  const inStock = searchParams.get("stock") === "1";

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value == null || value === false || value === "All") next.delete(key);
    else next.set(key, String(value === true ? "1" : value));
    setSearchParams(next);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meta = await api("/catalog/meta");
        if (cancelled || !meta?.categories?.length) return;
        const parents = meta.categories.filter((c) => !c.parentId && !c.hidden);
        const kids = meta.categories.filter((c) => c.parentId && !c.hidden);
        const ordered = ["All"];
        for (const p of parents) {
          ordered.push(p.name);
          kids
            .filter((k) => k.parentId === p.id)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
            .forEach((k) => ordered.push(k.name));
        }
        setCategoryOptions(ordered);
      } catch {
        /* keep fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (category && category !== "All") params.set("category", category);
        if (polki) params.set("isPolki", "1");
        if (diamond) params.set("isDiamond", "1");
        if (bridal) params.set("isBridal", "1");
        if (minPrice) params.set("minPrice", minPrice);
        if (maxPrice) params.set("maxPrice", maxPrice);
        const rows = await api(`/products?${params.toString()}`);
        if (!cancelled) setProducts((Array.isArray(rows) ? rows : []).map(normalizeProduct));
      } catch {
        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category, q, polki, diamond, bridal, minPrice, maxPrice]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (inStock) list = list.filter((p) => Number(p.stock) > 0 && p.status !== "Out of Stock");
    if (sortBy === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (sortBy === "price-desc") list.sort((a, b) => b.price - a.price);
    else if (sortBy === "newest") {
      list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    }
    return list;
  }, [products, sortBy, inStock]);

  const priceBounds = useMemo(() => {
    if (!products.length) return { min: 0, max: 0 };
    const prices = products.map((p) => Number(p.price) || 0);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [products]);

  const clearAll = () => setSearchParams({});

  const Filters = (
    <div className="space-y-8">
      <div>
        <p className="text-[10px] uppercase tracking-widest2 text-noir/40 mb-3 font-medium">Category</p>
        <ul className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
          {categoryOptions.map((cat) => {
            const indent = cat !== "All" && !PARENT_NAMES.has(cat);
            return (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => setParam("category", cat)}
                  className={`text-sm w-full text-left py-1 transition-colors ${
                    indent ? "pl-3 text-[13px]" : ""
                  } ${
                    category === cat
                      ? "text-champagne-dark font-medium"
                      : "text-noir/65 hover:text-noir"
                  }`}
                >
                  {cat}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-widest2 text-noir/40 mb-3 font-medium">Type</p>
        <div className="flex flex-wrap gap-2">
          {[
            ["polki", polki, "Polki"],
            ["diamond", diamond, "Diamond"],
            ["bridal", bridal, "Bridal"],
            ["stock", inStock, "In stock only"],
          ].map(([key, on, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setParam(key, !on)}
              className={`px-4 py-2 text-sm border rounded-full transition-all duration-300 ${
                on
                  ? "bg-champagne-dark border-champagne-dark text-ivory shadow-sm"
                  : "bg-white border-champagne/30 text-noir/70 hover:border-champagne-dark hover:text-noir"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-widest2 text-noir/40 mb-3 font-medium">Price (INR)</p>
        <div className="flex gap-2 items-center">
          <div className="flex-1 flex items-center gap-2 bg-white border border-champagne/30 rounded-full px-4 py-2 focus-within:border-champagne-dark transition-all">
            <span className="text-noir/40 text-sm">₹</span>
            <input
              type="number"
              placeholder={priceBounds.min ? String(priceBounds.min) : "Min"}
              value={minPrice}
              onChange={(e) => setParam("min", e.target.value)}
              className="w-full bg-transparent text-sm outline-none placeholder:text-noir/30"
            />
          </div>
          <span className="text-noir/30 text-xs">—</span>
          <div className="flex-1 flex items-center gap-2 bg-white border border-champagne/30 rounded-full px-4 py-2 focus-within:border-champagne-dark transition-all">
            <span className="text-noir/40 text-sm">₹</span>
            <input
              type="number"
              placeholder={priceBounds.max ? String(priceBounds.max) : "Max"}
              value={maxPrice}
              onChange={(e) => setParam("max", e.target.value)}
              className="w-full bg-transparent text-sm outline-none placeholder:text-noir/30"
            />
          </div>
        </div>
        {priceBounds.max > 0 && (
          <p className="text-[11px] text-noir/40 mt-2">
            Catalog range {formatPrice(priceBounds.min)} – {formatPrice(priceBounds.max)}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={clearAll}
        className="text-xs uppercase tracking-widest2 text-noir/50 hover:text-maroon hover:underline transition-colors"
      >
        Clear all
      </button>
    </div>
  );

  return (
    <div className="bg-ivory min-h-screen">
      <SeoHead
        title="Shop"
        description="Filter Madhu Polki, diamond and bridal jewellery by category, price, and type."
        keywords="shop jewellery, filter Polki, bridal jewellery, Madhu collections"
      />

      <div className="border-b border-champagne/15 bg-white">
        <div className="container-luxe py-8 md:py-10">
          <p className="eyebrow mb-2">Shop</p>
          <h1 className="heading-display text-3xl md:text-4xl text-noir mb-2">All jewellery</h1>
          <p className="text-sm text-noir/55 max-w-xl">
            Filter by category, craft, and price.
          </p>
        </div>
      </div>

      <div className="container-luxe py-8 md:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <p className="text-sm text-noir/50">
            {loading ? "Loading…" : `${filtered.length} piece${filtered.length === 1 ? "" : "s"}`}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden inline-flex items-center gap-2 text-xs uppercase tracking-widest2 border border-champagne/30 px-3 py-2"
              onClick={() => setMobileOpen(true)}
            >
              <SlidersHorizontal size={14} /> Filters
            </button>
            <label className="text-xs text-noir/50 flex items-center gap-2">
              Sort
              <select
                value={sortBy}
                onChange={(e) => setParam("sort", e.target.value)}
                className="border border-champagne/25 bg-white px-3 py-2 text-sm outline-none"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="hidden lg:block bg-white border border-champagne/15 rounded-xl shadow-sm p-6 mb-8 transition-all">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex-1 min-w-[200px]">
              <p className="text-[10px] uppercase tracking-widest2 text-noir/40 mb-2 font-medium">Category</p>
              <select
                value={category}
                onChange={(e) => setParam("category", e.target.value)}
                className="w-full border border-champagne/30 bg-white rounded-full px-4 py-2.5 text-sm outline-none focus:border-champagne-dark focus:ring-1 focus:ring-champagne-dark/20 transition-all cursor-pointer"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest2 text-noir/40 mb-2 font-medium">Type</p>
              <div className="flex items-center gap-2">
                {[
                  ["polki", polki, "Polki"],
                  ["diamond", diamond, "Diamond"],
                  ["bridal", bridal, "Bridal"],
                  ["stock", inStock, "In stock only"],
                ].map(([key, on, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setParam(key, !on)}
                    className={`px-4 py-2 text-sm border rounded-full transition-all duration-300 ${
                      on
                        ? "bg-champagne-dark border-champagne-dark text-ivory shadow-md"
                        : "bg-white border-champagne/30 text-noir/70 hover:border-champagne-dark hover:text-noir"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest2 text-noir/40 mb-2 font-medium">Price (INR)</p>
              <div className="flex items-center gap-2 bg-white border border-champagne/30 rounded-full px-4 py-2 focus-within:border-champagne-dark focus-within:ring-1 focus-within:ring-champagne-dark/20 transition-all">
                <span className="text-noir/40 text-sm font-medium">₹</span>
                <input
                  type="number"
                  placeholder={priceBounds.min ? String(priceBounds.min) : "Min"}
                  value={minPrice}
                  onChange={(e) => setParam("min", e.target.value)}
                  className="w-16 bg-transparent text-sm outline-none placeholder:text-noir/30 text-center"
                />
                <span className="text-noir/30 text-xs">—</span>
                <span className="text-noir/40 text-sm font-medium">₹</span>
                <input
                  type="number"
                  placeholder={priceBounds.max ? String(priceBounds.max) : "Max"}
                  value={maxPrice}
                  onChange={(e) => setParam("max", e.target.value)}
                  className="w-16 bg-transparent text-sm outline-none placeholder:text-noir/30 text-center"
                />
              </div>
            </div>

            <div className="pt-6">
              <button
                type="button"
                onClick={clearAll}
                className="text-xs uppercase tracking-widest2 text-noir/50 hover:text-maroon hover:underline whitespace-nowrap transition-colors"
              >
                Clear all
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-noir/45 py-20 text-center">Loading pieces…</p>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <p className="heading-display text-2xl text-noir mb-3">No pieces match</p>
            <button type="button" onClick={clearAll} className="btn-outline">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} image={p.images?.[0]} />
            ))}
          </div>
        )}

        {/* Complete the Look */}
        {!loading && filtered.length > 0 && (
          <div className="mt-16 pt-10 border-t border-champagne/15">
            <div className="flex items-center justify-between mb-6">
              <h2 className="heading-display text-2xl text-noir">Complete the Look</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {filtered.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} image={p.images?.[0]} />
              ))}
            </div>
          </div>
        )}

        {/* Trust Badges */}
        <section className="mt-16 bg-stone-50 border-y border-champagne/15">
          <div className="container-luxe py-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 md:gap-8">
            {trustBadges.map((badge, i) => {
              const icons = [ShieldCheck, RefreshCcw, Truck, Store, Globe, Award];
              const Icon = icons[i];
              return (
                <div key={badge.title} className="flex flex-col items-center text-center gap-2">
                  <Icon size={28} className="text-champagne-dark" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-noir">{badge.title}</p>
                  <p className="text-xs text-noir/50">{badge.subtitle}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Testimonials */}
        <TestimonialsSection />

        {/* WhatsApp CTA */}
        <section className="mt-16 bg-noir text-ivory py-16 md:py-20">
          <div className="container-luxe text-center">
            <p className="eyebrow mb-3 text-champagne">Personal Shopping</p>
            <h2 className="heading-display text-3xl md:text-4xl mb-4">Can't find what you're looking for?</h2>
            <p className="text-sm text-ivory/60 max-w-xl mx-auto mb-8">
              Our jewellery consultants are here to help you discover the perfect piece. Chat with us on WhatsApp for personalised assistance.
            </p>
            <a
              href={`https://api.whatsapp.com/send?phone=${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-noir font-medium px-8 py-3.5 rounded-full hover:bg-[#1da851] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
              Chat with us on WhatsApp
            </a>
          </div>
        </section>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-noir/50"
              aria-label="Close filters"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute right-0 top-0 bottom-0 w-[85%] max-w-sm bg-ivory p-6 overflow-y-auto shadow-xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-xl text-noir">Filters</h2>
                <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close">
                  <X size={20} />
                </button>
              </div>
              {Filters}
              <button
                type="button"
                className="btn-gold w-full mt-8"
                onClick={() => setMobileOpen(false)}
              >
                Show results
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TestimonialsSection() {
  const testimonials = useStorefrontStore((s) => s.testimonials);
  const loaded = useStorefrontStore((s) => s.loaded);
  const fetchHome = useStorefrontStore((s) => s.fetchHome);

  useEffect(() => {
    if (!loaded) fetchHome();
  }, [loaded, fetchHome]);

  if (!testimonials.length) return null;

  return (
    <section className="relative bg-maroon text-ivory py-16 md:py-20 overflow-hidden">
      <div className="container-luxe">
        <div className="text-center mb-12">
          <p className="eyebrow mb-3 text-champagne">Voices</p>
          <h2 className="heading-display text-3xl md:text-4xl">Madhu Family</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.slice(0, 4).map((t) => (
            <div key={t.id || t.name} className="bg-ivory/[0.04] border border-champagne/20 rounded-sm p-6 flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                {t.img ? (
                  <img
                    src={t.img}
                    alt={t.name}
                    className="w-11 h-11 rounded-full object-cover ring-1 ring-champagne/40"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-champagne/20" />
                )}
                <div>
                  <p className="text-champagne-light text-sm font-medium">{t.name}</p>
                  <p className="text-ivory/40 text-xs">{t.location}</p>
                </div>
              </div>
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} size={12} className="fill-champagne text-champagne" />
                ))}
              </div>
              <Quote size={18} className="text-champagne/50 mb-2" />
              <p className="text-sm text-ivory/75 leading-relaxed flex-1">{t.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
