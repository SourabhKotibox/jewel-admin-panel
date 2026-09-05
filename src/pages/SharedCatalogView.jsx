import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lock, ShoppingBag, Heart } from "lucide-react";
import ProductCard from "../components/product/ProductCard";
import SeoHead from "../components/SeoHead";
import { api, assetUrl } from "../api/client";
import { formatPrice, whatsappNumber } from "../data";
import { formatAttrLabel } from "../utils/jewelleryLabels";
import useCartStore from "../store/useCartStore";
import useWishlistStore from "../store/useWishlistStore";
import useSettingsStore from "../store/useSettingsStore";

function storageKey(token) {
  return `madhu_share_${token}`;
}

function readSession(token) {
  try {
    const raw = sessionStorage.getItem(storageKey(token));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken || !parsed?.expiresAt) return null;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      sessionStorage.removeItem(storageKey(token));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(token, data) {
  sessionStorage.setItem(
    storageKey(token),
    JSON.stringify({ accessToken: data.accessToken, expiresAt: data.expiresAt })
  );
}

function normalizeProduct(p) {
  return {
    ...p,
    id: p.sku || p.id || String(p._id),
    slug: p.slug || p.sku,
    images: (p.images || []).map((img) => assetUrl(img)).filter(Boolean),
    attributes: p.attributes || p.specifications || {},
    specifications: p.specifications || p.attributes || {},
    variants: p.variants || [],
  };
}

function formatWhen(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function CatalogIntro({ meta, expiresAt, large }) {
  return (
    <>
      <p className="text-[10px] uppercase tracking-widest2 text-champagne-dark mb-3">Private collection</p>
      <h1 className={`heading-display text-noir mb-3 ${large ? "text-3xl md:text-5xl" : "text-3xl md:text-4xl"}`}>
        {meta.title}
      </h1>
      {meta.clientName ? <p className="text-sm text-noir/55 mb-2">Prepared for {meta.clientName}</p> : null}
      {meta.note ? <p className={`text-noir/60 ${large ? "max-w-2xl mb-4" : "text-sm mb-8 leading-relaxed"}`}>{meta.note}</p> : null}
      {expiresAt && large ? (
        <p className="text-[11px] uppercase tracking-widest2 text-noir/35 mb-10">Access until {formatWhen(expiresAt)}</p>
      ) : null}
    </>
  );
}

export default function SharedCatalogView() {
  const { token, slug } = useParams();
  const navigate = useNavigate();
  const business = useSettingsStore((s) => s.business) || {};
  const brand = business.businessName || "Madhu Jewellery";

  const [meta, setMeta] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");

  const applyUnlocked = (data) => {
    if (data.catalog) setMeta(data.catalog);
    setProducts((data.products || []).map(normalizeProduct));
    setExpiresAt(data.expiresAt || "");
    setUnlocked(true);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setUnlocked(false);
    setProducts([]);
    setPasscode("");

    (async () => {
      try {
        const publicMeta = await api(`/shared-catalogs/view/${token}`, {
          portal: "user",
          skipAuthRedirect: true,
        });
        if (cancelled) return;
        setMeta(publicMeta);
        setExpiresAt(publicMeta.expiresAt || "");

        const session = readSession(token);
        if (!session || publicMeta.expired) return;

        try {
          const data = await api(`/shared-catalogs/view/${token}/products`, {
            portal: "user",
            token: session.accessToken,
            skipAuthRedirect: true,
          });
          if (!cancelled) applyUnlocked(data);
        } catch {
          sessionStorage.removeItem(storageKey(token));
          if (!cancelled) setUnlocked(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "This private collection is no longer available.");
          setMeta(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const submitPasscode = async (e) => {
    e.preventDefault();
    setUnlocking(true);
    setError("");
    try {
      const data = await api(`/shared-catalogs/view/${token}/unlock`, {
        method: "POST",
        body: { passcode: passcode.trim() },
        portal: "user",
        skipAuthRedirect: true,
      });
      writeSession(token, data);
      applyUnlocked(data);
      setPasscode("");
    } catch (err) {
      setError(err.message || "Incorrect passcode");
      if (err.status === 410) {
        setMeta((prev) => ({ ...(prev || {}), expired: true }));
      }
    } finally {
      setUnlocking(false);
    }
  };

  const product = useMemo(
    () => (slug ? products.find((p) => p.slug === slug || p.sku === slug || p.id === slug) : null),
    [products, slug]
  );

  if (loading) {
    return (
      <div className="container-luxe min-h-[60vh] flex items-center justify-center">
        <SeoHead title="Private collection" noIndex />
        <div className="w-8 h-8 border-2 border-champagne border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!meta) {
    return (
      <div className="container-luxe py-24 text-center min-h-[60vh]">
        <SeoHead title="Collection unavailable" noIndex />
        <Lock className="mx-auto mb-4 text-noir/30" size={28} />
        <h1 className="heading-display text-3xl text-noir mb-3">Collection unavailable</h1>
        <p className="text-noir/55 max-w-md mx-auto">{error || "This private collection is no longer available."}</p>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="bg-ivory min-h-[70vh]">
        <SeoHead title={meta.title || "Private collection"} noIndex />
        <div className="container-luxe py-16 md:py-24 max-w-lg">
          <CatalogIntro meta={meta} />
          {meta.expired ? (
            <div className="bg-white border border-champagne/20 rounded-2xl p-8 text-center">
              <p className="font-display text-2xl text-noir mb-2">Passcode expired</p>
              <p className="text-sm text-noir/55">
                This passcode was valid for 24 hours. Please ask the sender for a new one.
              </p>
            </div>
          ) : (
            <form onSubmit={submitPasscode} className="bg-white border border-champagne/20 rounded-2xl p-8 shadow-sm">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest2 text-noir/40 mb-4">
                <Lock size={13} /> Enter passcode
              </div>
              <input
                value={passcode}
                onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                className="w-full bg-stone-50 border border-champagne/25 rounded-xl px-4 py-3 text-center text-xl tracking-[0.35em] font-semibold outline-none focus:border-champagne focus:ring-2 focus:ring-champagne/20"
                placeholder="XXXXXX"
                autoComplete="one-time-code"
                required
              />
              {error ? <p className="text-sm text-rose-600 mt-3 text-center">{error}</p> : null}
              <p className="text-[11px] text-noir/40 mt-3 text-center">
                The sender will share this passcode with you. It expires in 24 hours.
              </p>
              <button type="submit" disabled={unlocking} className="btn-gold w-full mt-6 disabled:opacity-50">
                {unlocking ? "Checking…" : "View collection"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (slug) {
    return (
      <SharedProductDetail
        product={product}
        token={token}
        brand={brand}
        catalogTitle={meta.title}
        onBack={() => navigate(`/view/${token}`)}
      />
    );
  }

  return (
    <div className="bg-ivory min-h-screen pb-20">
      <SeoHead title={meta.title || "Private collection"} noIndex />
      <div className="container-luxe py-12 md:py-16">
        <CatalogIntro meta={meta} expiresAt={expiresAt} large />
        {products.length === 0 ? (
          <p className="text-noir/50">No pieces in this collection yet.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} to={`/view/${token}/${p.slug || p.id}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SharedProductDetail({ product, token, brand, catalogTitle, onBack }) {
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.openCart);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const [activeImage, setActiveImage] = useState(product?.images?.[0] || "");
  const [selectedVariantSku, setSelectedVariantSku] = useState("");

  useEffect(() => {
    setActiveImage(product?.images?.[0] || "");
    const first = (product?.variants || []).find((v) => Number(v.stock) > 0) || (product?.variants || [])[0];
    setSelectedVariantSku(first?.sku || "");
  }, [product]);

  if (!product) {
    return (
      <div className="container-luxe py-24 text-center">
        <SeoHead title="Piece not found" noIndex />
        <p className="heading-display text-2xl text-noir mb-4">This piece is not in the collection</p>
        <button type="button" onClick={onBack} className="btn-outline">
          Back to collection
        </button>
      </div>
    );
  }

  const variants = product.variants || [];
  const selectedVariant = variants.find((v) => v.sku === selectedVariantSku) || variants[0];
  const displayPrice =
    selectedVariant?.price != null && selectedVariant.price !== ""
      ? Number(selectedVariant.price)
      : Number(product.price) || 0;
  const cartLineId = selectedVariant ? `${product.id}::${selectedVariant.sku}` : product.id;
  const inCart = items.some((item) => String(item.id) === String(cartLineId));
  const wishlisted = wishlistItems.some((i) => String(i.id || i.sku) === String(product.id));
  const tracksStock = product.manageStock !== false;
  const outOfStock = tracksStock && (variants.length ? Number(selectedVariant?.stock) <= 0 : Number(product.stock) <= 0);

  const waMessage = encodeURIComponent(
    `Hi ${brand}, I am interested in ${product.name} (SKU: ${product.sku || product.id}) from the private collection "${catalogTitle}".`
  );

  return (
    <div className="bg-ivory min-h-screen">
      <SeoHead title={product.name} noIndex />
      <div className="container-luxe py-10 md:py-16">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest2 text-noir/45 hover:text-noir mb-8"
        >
          <ArrowLeft size={14} /> Back to collection
        </button>

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-16">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(product.images || []).map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setActiveImage(img)}
                className={`aspect-[3/4] bg-stone-100 overflow-hidden rounded-sm border ${
                  activeImage === img ? "border-champagne ring-1 ring-champagne" : "border-transparent"
                }`}
              >
                <img src={img} alt={product.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div className="lg:col-span-5">
            <p className="text-[10px] uppercase tracking-widest2 text-champagne-dark mb-3">Private collection</p>
            <h1 className="heading-display text-3xl md:text-4xl text-noir mb-4">{product.name}</h1>
            <p className="text-xl text-noir/80 mb-4">{formatPrice(displayPrice)}</p>
            {product.description ? (
              <p className="text-sm text-noir/60 leading-relaxed mb-6">{product.description}</p>
            ) : null}

            {variants.length > 0 && (
              <div className="mb-6">
                <p className="text-[10px] uppercase tracking-widest2 text-noir/45 mb-2">
                  {formatAttrLabel(product.variantAttribute || "ring_size")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => {
                    const out = Number(v.stock) <= 0;
                    const active = selectedVariant?.sku === v.sku;
                    return (
                      <button
                        key={v.sku}
                        type="button"
                        disabled={out}
                        onClick={() => setSelectedVariantSku(v.sku)}
                        className={`min-w-[2.75rem] px-3 py-2 text-sm border ${
                          active
                            ? "border-noir bg-noir text-champagne"
                            : out
                            ? "border-stone-200 text-noir/25 line-through"
                            : "border-champagne/30 text-noir"
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={outOfStock || inCart}
                onClick={() => {
                  addItem({
                    ...product,
                    id: cartLineId,
                    slug: product.slug,
                    images: product.images,
                    price: displayPrice,
                    variantSku: selectedVariant?.sku,
                    variantLabel: selectedVariant?.label,
                    stock: selectedVariant?.stock ?? product.stock,
                    manageStock: tracksStock,
                  });
                  openCart?.();
                }}
                className="btn-gold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <ShoppingBag size={14} />
                {outOfStock ? "Out of stock" : inCart ? "In cart" : "Add to cart"}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className="btn-outline inline-flex items-center gap-2"
              >
                <Heart size={14} className={wishlisted ? "fill-current" : ""} /> Wishlist
              </button>
              <a
                href={`https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline"
              >
                Enquire
              </a>
            </div>

            <Link
              to={`/view/${token}`}
              className="block mt-8 text-[11px] uppercase tracking-widest2 text-noir/40 hover:text-champagne-dark"
            >
              View all selected pieces
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
