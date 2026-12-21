import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Check, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { formatPrice, whatsappNumber } from "../../data";
import { assetUrl } from "../../api/client";
import useCartStore from "../../store/useCartStore";
import useWishlistStore from "../../store/useWishlistStore";
import ProductZoomLightbox from "./ProductZoomLightbox";
import { productMediaItems } from "./productMedia";

export const PRODUCT_CARD_ASPECT = "aspect-[3/4]";
export const PRODUCT_IMAGE_HINT =
  "Recommended: 1200 × 1600 px (3:4 portrait). JPG or WebP, under 2 MB.";

export default function ProductCard({ product, image, to }) {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const toggleItem = useWishlistStore((s) => s.toggleItem);
  const wishlisted = useWishlistStore((s) =>
    s.items.some(
      (i) => String(i.id || i.sku) === String(product.id || product.sku || "")
    )
  );
  const [justAdded, setJustAdded] = useState(false);
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(0);

  const id = String(product.id || product.sku || "");
  const inCart = cartItems.some((i) => String(i.id) === id);
  const tracksStock = product.manageStock !== false;
  const outOfStock =
    tracksStock &&
    !(product.variants || []).length &&
    Number(product.stock) <= 0;
  const images = (product.images || [])
    .map((img) => assetUrl(img))
    .filter(Boolean);
  const src = image || images[0] || "";
  const media = useMemo(
    () =>
      productMediaItems(
        images.length ? images : src ? [src] : [],
        product.videos || [],
        product.name
      ),
    [images, src, product.videos, product.name]
  );
  const href = to || `/products/${product.slug || product.sku || id}`;
  const hasVariants = (product.variants || []).length > 0;
  const hasMultipleImages = images.length > 1;

  useEffect(() => {
    setCurrentImgIndex(0);
  }, [id]);

  const nextImg = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImgIndex((prev) => (prev + 1) % images.length);
  };

  const prevImg = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImgIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const waMessage = encodeURIComponent(
    `Hi Madhu Jewellery, I am interested in ${product.name} (SKU: ${product.sku || id}). Could you share more details?`
  );
  const waHref = `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${waMessage}`;

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || inCart) return;
    if (hasVariants) {
      navigate(href);
      return;
    }
    addItem({
      ...product,
      id,
      slug: product.slug || product.sku || id,
      images,
      stock: product.stock,
      manageStock: product.manageStock !== false,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleItem({
      ...product,
      id,
      slug: product.slug || product.sku || id,
      images,
    });
  };

  return (
    <div className="group relative h-full flex flex-col">
      <div className={`product-frame overflow-hidden rounded-sm ${PRODUCT_CARD_ASPECT} shrink-0`}>
        <Link to={href} className="absolute inset-0 block z-0" aria-label={product.name}>
          {src ? (
            <img
              src={images[currentImgIndex] || src}
              alt={product.name}
              width={600}
              height={800}
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-widest2 text-noir/30">
              No image
            </div>
          )}
        </Link>

        {product.tag && (
          <span className="absolute top-3 left-3 bg-noir/85 text-champagne-light text-[10px] uppercase tracking-wide px-3 py-1.5 z-[2] pointer-events-none">
            {product.tag}
          </span>
        )}

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={prevImg}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-[4] bg-noir/50 hover:bg-noir/70 text-ivory p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 active:scale-90"
              aria-label="Previous image"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={nextImg}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-[4] bg-noir/50 hover:bg-noir/70 text-ivory p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 active:scale-90"
              aria-label="Next image"
            >
              <ChevronRight size={16} />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-[4] flex gap-1.5">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    idx === currentImgIndex ? "bg-ivory" : "bg-ivory/40"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          className={`absolute top-3 right-3 z-[3] p-2.5 rounded-full shadow-sm transition-all duration-300 hover:scale-110 active:scale-90 ${
            wishlisted
              ? "bg-maroon text-ivory"
              : "bg-ivory/95 text-noir hover:bg-ivory"
          }`}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wishlisted}
        >
          <Heart size={16} className={wishlisted ? "fill-current" : ""} strokeWidth={1.75} />
        </button>

        {media.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setZoomIndex(Math.min(currentImgIndex, media.length - 1));
              setZoomOpen(true);
            }}
            className="absolute left-3 bottom-12 z-[4] p-2 rounded-full bg-ivory/95 text-noir shadow-sm hover:bg-ivory"
            aria-label={`Zoom ${product.name}`}
          >
            <ZoomIn size={15} />
          </button>
        )}

        <button
          type="button"
          onClick={handleAdd}
          disabled={outOfStock}
          className={`absolute bottom-0 left-0 right-0 z-[3] bg-noir/90 text-champagne-light text-[11px] uppercase tracking-wide py-3 flex items-center justify-center gap-1.5 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 ${
            outOfStock ? "cursor-not-allowed opacity-70 group-hover:opacity-70" : ""
          }`}
        >
          {outOfStock ? (
            "Out of stock"
          ) : hasVariants ? (
            "Select options"
          ) : justAdded || inCart ? (
            <>
              <Check size={13} /> {justAdded ? "Added" : "In Cart"}
            </>
          ) : (
            <>
              <ShoppingBag size={13} /> Add to Cart
            </>
          )}
        </button>
      </div>

      {zoomOpen && media.length > 0 && (
        <ProductZoomLightbox
          items={media}
          index={zoomIndex}
          title={product.name}
          onIndexChange={setZoomIndex}
          onClose={() => setZoomOpen(false)}
        />
      )}

      <div className="mt-3.5 space-y-1 flex-1">
        {product.celeb ? (
          <p className="text-[10px] uppercase tracking-widest2 text-champagne-dark">
            {product.celeb}
          </p>
        ) : null}
        <Link to={href}>
          <h3 className="text-[15px] font-medium text-noir leading-snug line-clamp-2 hover:text-champagne-dark transition-colors">
            {product.name}
          </h3>
        </Link>
        <p className="text-sm text-noir/60">{formatPrice(product.price)}</p>
        <div className="flex justify-center">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 mt-2 text-sm font-medium bg-champagne text-noir hover:bg-champagne-dark hover:text-ivory px-5 py-2.5 rounded-full transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
            </svg>
            Get Best Prices
          </a>
        </div>
      </div>
    </div>
  );
}
