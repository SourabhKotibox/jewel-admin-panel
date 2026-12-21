import { useRef, useState } from "react";
import { Link2, Loader2, Upload, X } from "lucide-react";
import { assetUrl, uploadFile } from "../../api/client";
import { OutlineButton, fieldClass, labelClass } from "./AdminUI";

const ACCEPT = ".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime";
const MAX_BYTES = 12 * 1024 * 1024;

function isVideoFile(file) {
  const name = String(file?.name || "");
  const type = String(file?.type || "");
  return /\.(mp4|webm|mov)$/i.test(name) || /^video\/(mp4|webm|quicktime)$/i.test(type);
}

/** Keep /uploads/... paths, matching how product images are stored. */
function storedUrl(res) {
  const url = res?.url || res?.absoluteUrl || "";
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  }
  return url;
}

/**
 * One or more product videos. Uploads through the same helper as images:
 * POST /api/upload, multipart field "file", response url (fallback absoluteUrl).
 */
export default function MultiVideoFieldInput({
  label = "Videos",
  fieldKey = "videos",
  value = "",
  onChange,
  used = "product",
}) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const lines = String(value || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setError("");
    setUploading(true);
    const urls = [];
    const problems = [];
    try {
      for (const file of files) {
        if (!isVideoFile(file)) {
          problems.push(`${file.name}: use .mp4, .webm, or .mov`);
          continue;
        }
        if (file.size > MAX_BYTES) {
          problems.push(`${file.name}: larger than the 12 MB upload limit`);
          continue;
        }
        const res = await uploadFile(file, {
          used: `${used}:${fieldKey || label}`,
          name: file.name,
          portal: "admin",
        });
        const url = storedUrl(res);
        if (!url) problems.push(`${file.name}: upload returned no URL`);
        else urls.push(url);
      }
      if (urls.length) onChange([...lines, ...urls].join("\n"));
      if (problems.length) setError(problems.join(" "));
      else if (!urls.length) setError("Upload succeeded but no URL returned");
    } catch (err) {
      setError(err.message || "Upload failed — login as admin first");
    } finally {
      setUploading(false);
    }
  };

  const removeAt = (idx) => {
    onChange(lines.filter((_, i) => i !== idx).join("\n"));
  };

  return (
    <div className="md:col-span-2 space-y-3">
      <label className={labelClass}>
        {label}
        {fieldKey ? (
          <span className="ml-2 normal-case tracking-normal text-noir/25 font-mono text-[9px]">
            {fieldKey}
          </span>
        ) : null}
      </label>
      <p className="text-xs text-noir/55 -mt-1 leading-relaxed">
        Optional. MP4, WebM, or MOV · under <strong className="text-noir/80">12 MB</strong> each.
        Saved on the product as <span className="font-mono text-[11px]">videos</span>.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest2 text-noir/40">
          <Upload size={12} /> Upload videos
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={handleUpload}
        />
        <OutlineButton
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="!py-2 !px-3"
        >
          {uploading ? (
            <>
              <Loader2 size={14} className="animate-spin" /> Uploading…
            </>
          ) : (
            <>
              <Upload size={14} /> Choose videos
            </>
          )}
        </OutlineButton>
      </div>

      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest2 text-noir/40">
        <Link2 size={12} /> Or paste URLs /uploads/… (one per line)
      </div>
      <textarea
        rows={3}
        className={fieldClass}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={"/uploads/…mp4\nhttps://…"}
      />

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {lines.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {lines.map((src, i) => (
            <div key={`${src}-${i}`} className="relative">
              <div className="product-frame w-full rounded-lg border border-champagne/15 bg-stone-100">
                <video
                  src={assetUrl(src)}
                  controls
                  playsInline
                  preload="metadata"
                  className="bg-black"
                />
              </div>
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="absolute top-1 right-1 p-1 rounded-full bg-noir/70 text-ivory hover:bg-rose-600"
                title="Remove video"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
