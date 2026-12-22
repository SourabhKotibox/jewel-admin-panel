import { assetUrl } from "../../api/client";

/** Images first so the card cover stays the first photo, then product videos. */
export function productMediaItems(images = [], videos = [], name = "Product") {
  const photos = (images || [])
    .map((src) => assetUrl(src))
    .filter(Boolean)
    .map((src, i) => ({
      type: "image",
      src,
      alt: i === 0 ? name : `${name} ${i + 1}`,
    }));
  const clips = (videos || [])
    .map((src) => assetUrl(src))
    .filter(Boolean)
    .map((src, i) => ({
      type: "video",
      src,
      alt: `${name} video ${i + 1}`,
    }));
  return [...photos, ...clips];
}
