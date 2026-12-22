import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, X, ZoomIn } from "lucide-react";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const CLICK_SCALE = 2.5;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/**
 * Full-screen product media viewer.
 * Images: zoom buttons, click-to-zoom, wheel, pinch, and drag-to-pan.
 * Videos: native play, mute, and fullscreen controls.
 */
export default function ProductZoomLightbox({ items, index, onIndexChange, onClose, title }) {
  const safeIndex = clamp(index || 0, 0, Math.max(0, items.length - 1));
  const item = items[safeIndex];
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [clickZoom, setClickZoom] = useState(true);
  const stageRef = useRef(null);
  const closeRef = useRef(null);
  const gesture = useRef(null);
  const stateRef = useRef({ scale: 1, offset: { x: 0, y: 0 }, clickZoom: true });

  useEffect(() => {
    stateRef.current = { scale, offset, clickZoom };
  }, [scale, offset, clickZoom]);

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    gesture.current = null;
  }, [safeIndex, item?.src]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const applyScale = (next) => {
    const prev = stateRef.current.scale || 1;
    const s = clamp(next, MIN_SCALE, MAX_SCALE);
    const nextOffset =
      s <= 1.001
        ? { x: 0, y: 0 }
        : {
            x: stateRef.current.offset.x * (s / prev),
            y: stateRef.current.offset.y * (s / prev),
          };
    stateRef.current.scale = s <= 1.001 ? 1 : s;
    stateRef.current.offset = nextOffset;
    setScale(stateRef.current.scale);
    setOffset(nextOffset);
  };

  const step = (dir) => {
    if (items.length < 2) return;
    onIndexChange((safeIndex + dir + items.length) % items.length);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      const tag = e.target?.tagName;
      if (tag === "VIDEO" || tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        if (item?.type === "image") applyScale(stateRef.current.scale * 1.25);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        if (item?.type === "image") applyScale(stateRef.current.scale / 1.25);
      } else if (e.key === "0") {
        e.preventDefault();
        applyScale(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [safeIndex, items.length, item?.type, onClose, onIndexChange]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || item?.type !== "image") return undefined;

    const onWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      applyScale(stateRef.current.scale * factor);
    };

    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        const [a, b] = e.touches;
        gesture.current = {
          mode: "pinch",
          dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
          scale: stateRef.current.scale,
        };
        return;
      }
      if (e.touches.length === 1) {
        const t = e.touches[0];
        gesture.current = {
          mode: stateRef.current.scale > 1 ? "pan" : "tap",
          x: t.clientX,
          y: t.clientY,
          ox: stateRef.current.offset.x,
          oy: stateRef.current.offset.y,
          moved: false,
        };
      }
    };

    const onTouchMove = (e) => {
      const g = gesture.current;
      if (!g) return;
      if (g.mode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        const [a, b] = e.touches;
        const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
        applyScale(g.scale * (dist / g.dist));
        return;
      }
      if ((g.mode === "pan" || g.mode === "tap") && e.touches.length === 1 && stateRef.current.scale > 1) {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - g.x;
        const dy = t.clientY - g.y;
        if (Math.hypot(dx, dy) > 6) g.moved = true;
        const next = { x: g.ox + dx, y: g.oy + dy };
        stateRef.current.offset = next;
        setOffset(next);
      }
    };

    const onTouchEnd = (e) => {
      const g = gesture.current;
      if (!g) return;
      if (g.mode === "pinch") {
        if (e.touches.length < 2) gesture.current = null;
        return;
      }
      const t = e.changedTouches[0];
      const moved = t ? Math.hypot(t.clientX - g.x, t.clientY - g.y) > 8 : g.moved;
      gesture.current = null;
      if (!moved && stateRef.current.clickZoom) {
        applyScale(stateRef.current.scale > 1 ? 1 : CLICK_SCALE);
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [item?.type, item?.src]);

  if (!item) return null;

  const isImage = item.type === "image";
  const zoomed = scale > 1.01;

  const onPointerDown = (e) => {
    if (!isImage || e.pointerType === "touch") return;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId || !zoomed) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 4) g.moved = true;
    const next = { x: g.ox + dx, y: g.oy + dy };
    stateRef.current.offset = next;
    setOffset(next);
  };

  const onPointerUp = (e) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (g.moved || !clickZoom) return;
    applyScale(zoomed ? 1 : CLICK_SCALE);
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-noir text-ivory"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} gallery` : "Product gallery"}
    >
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between gap-3 px-3 sm:px-5 py-3 pointer-events-none">
        <p className="text-[11px] uppercase tracking-widest2 text-ivory/70 truncate pointer-events-none">
          {title} · {safeIndex + 1} / {items.length}
          {item.type === "video" ? " · Video" : ""}
        </p>
        <div className="flex items-center gap-1.5 shrink-0 pointer-events-auto">
          {isImage && (
            <>
              <button
                type="button"
                onClick={() => applyScale(scale / 1.25)}
                className="p-2 rounded-full bg-ivory/10 hover:bg-ivory/20"
                aria-label="Zoom out"
              >
                <Minus size={16} />
              </button>
              <button
                type="button"
                onClick={() => applyScale(scale * 1.25)}
                className="p-2 rounded-full bg-ivory/10 hover:bg-ivory/20"
                aria-label="Zoom in"
              >
                <Plus size={16} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setClickZoom((v) => {
                    stateRef.current.clickZoom = !v;
                    return !v;
                  })
                }
                aria-pressed={clickZoom}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[10px] uppercase tracking-widest2 ${
                  clickZoom ? "bg-champagne text-noir" : "bg-ivory/10 text-ivory"
                }`}
              >
                <ZoomIn size={14} />
                Click to zoom
              </button>
            </>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-ivory/10 hover:bg-ivory/20"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => step(-1)}
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-ivory/10 hover:bg-ivory/20 pointer-events-auto"
            aria-label="Previous"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-ivory/10 hover:bg-ivory/20 pointer-events-auto"
            aria-label="Next"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}

      <div
        ref={stageRef}
        className="absolute inset-0 flex items-center justify-center px-12 sm:px-20 pt-16 pb-24 overflow-hidden"
        style={{ touchAction: isImage ? "none" : "auto" }}
      >
        {isImage ? (
          <img
            src={item.src}
            alt={item.alt || title || ""}
            draggable={false}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              gesture.current = null;
            }}
            className={`max-h-full max-w-full select-none ${
              zoomed ? "cursor-grab active:cursor-grabbing" : clickZoom ? "cursor-zoom-in" : "cursor-default"
            }`}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: "center center",
            }}
          />
        ) : (
          <video
            key={item.src}
            src={item.src}
            controls
            playsInline
            preload="metadata"
            className="max-h-full max-w-full bg-black"
            aria-label={item.alt || `${title} video`}
          />
        )}
      </div>

      {items.length > 1 && (
        <div className="absolute bottom-0 left-0 right-0 z-10 px-4 pb-4 pointer-events-none">
          <div className="flex justify-center gap-2 overflow-x-auto pointer-events-auto">
            {items.map((media, i) => (
              <button
                key={`${media.type}-${media.src}-${i}`}
                type="button"
                onClick={() => onIndexChange(i)}
                aria-label={media.type === "video" ? `Show video ${i + 1}` : `Show image ${i + 1}`}
                aria-current={i === safeIndex}
                className={`product-frame w-12 sm:w-14 shrink-0 rounded-sm border ${
                  i === safeIndex ? "border-champagne" : "border-transparent opacity-70"
                }`}
              >
                {media.type === "image" ? (
                  <img src={media.src} alt="" />
                ) : (
                  <video src={media.src} muted playsInline preload="metadata" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
