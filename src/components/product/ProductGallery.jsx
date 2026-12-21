import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import ProductZoomLightbox from "./ProductZoomLightbox";
import { productMediaItems } from "./productMedia";

/**
 * Product detail gallery. Frames stay 3:4 object-cover.
 * A click opens the zoom lightbox (images and videos share one strip).
 */
export default function ProductGallery({ name, images = [], videos = [], tag, onActiveChange }) {
  const items = useMemo(
    () => productMediaItems(images, videos, name),
    [images, videos, name]
  );
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const onActiveRef = useRef(onActiveChange);
  onActiveRef.current = onActiveChange;

  useEffect(() => {
    setActive(0);
    setOpen(false);
  }, [name, images?.[0], videos?.[0]]);

  useEffect(() => {
    onActiveRef.current?.(items[active] || null);
  }, [active, items]);

  if (!items.length) {
    return (
      <div className="product-frame w-full border border-dashed border-champagne/30">
        <div className="absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-widest2 text-noir/35">
          No media
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((item, idx) => (
          <button
            key={`${item.type}-${item.src}-${idx}`}
            type="button"
            onClick={() => {
              setActive(idx);
              setOpen(true);
            }}
            className={`product-frame w-full border transition-all duration-300 rounded-sm group text-left ${
              active === idx ? "border-champagne ring-1 ring-champagne" : "border-transparent"
            }`}
            aria-label={item.type === "video" ? `Play ${item.alt}` : `Zoom ${item.alt}`}
          >
            {item.type === "image" ? (
              <img
                src={item.src}
                alt={item.alt}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <>
                <video
                  src={item.src}
                  muted
                  playsInline
                  preload="metadata"
                  className="pointer-events-none"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-noir/70 text-ivory flex items-center justify-center">
                    <Play size={18} className="ml-0.5" fill="currentColor" />
                  </span>
                </span>
              </>
            )}
            {tag && idx === 0 && (
              <span className="absolute top-3 left-3 bg-noir text-champagne text-[10px] uppercase tracking-widest2 px-3 py-1.5 font-semibold">
                {tag}
              </span>
            )}
          </button>
        ))}
      </div>
      {open && (
        <ProductZoomLightbox
          items={items}
          index={active}
          title={name}
          onIndexChange={setActive}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
