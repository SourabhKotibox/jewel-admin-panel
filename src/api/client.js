/**
 * API client — separate JWT for admin vs storefront user
 */
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5002/api";
const ORIGIN = API_URL.replace(/\/api\/?$/, "");

export const TOKEN_KEYS = {
  admin: "madhu_admin_token",
  user: "madhu_user_token",
  legacy: "madhu_token",
};

export const USER_KEYS = {
  admin: "madhu_admin_user",
  user: "madhu_user_user",
  legacy: "madhu_user",
};

export function getToken(portal = "admin") {
  if (portal === "admin") {
    return localStorage.getItem(TOKEN_KEYS.admin) || localStorage.getItem(TOKEN_KEYS.legacy);
  }
  // Never fall back to admin/legacy token on the storefront
  return localStorage.getItem(TOKEN_KEYS.user);
}

export function assetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      if (ORIGIN) {
        const originUrl = new URL(ORIGIN);
        if (url.pathname.startsWith("/uploads/") && url.hostname === originUrl.hostname) {
          return `${ORIGIN}${url.pathname}${url.search}`;
        }
      }
      return path;
    } catch {
      return path;
    }
  }
  if (path.startsWith("data:")) return path;
  if (!ORIGIN) return path;
  return `${ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

function appPath() {
  const base = String(import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  const raw = window.location.pathname || "/";
  if (base && raw.startsWith(base)) return raw.slice(base.length) || "/";
  return raw;
}

function loginHref(path) {
  const base = String(import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
  return `${base}${String(path).replace(/^\//, "")}`;
}

export async function api(path, { method = "GET", body, token, portal = "admin", formData, skipAuthRedirect } = {}) {
  const headers = {};
  const authToken = token || getToken(portal);
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: payload,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !skipAuthRedirect) {
      const path = appPath();
      if (portal === "admin") {
        localStorage.removeItem(TOKEN_KEYS.admin);
        localStorage.removeItem(USER_KEYS.admin);
        localStorage.removeItem(TOKEN_KEYS.legacy);
        localStorage.removeItem(USER_KEYS.legacy);
        if (path.startsWith("/admin") && path !== "/admin/login") {
          window.location.href = loginHref("/admin/login");
        }
      } else {
        localStorage.removeItem(TOKEN_KEYS.user);
        localStorage.removeItem(USER_KEYS.user);
        if (!path.startsWith("/admin") && path !== "/account") {
          window.location.href = loginHref("/account");
        }
      }
    }
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function uploadForm(file, { used = "", name } = {}) {
  const fd = new FormData();
  fd.append("file", file);
  if (name) fd.append("name", name);
  if (used) fd.append("used", used);
  return fd;
}

/** Image and other general uploads. POST /api/upload */
export async function uploadFile(file, { used = "", name, portal = "admin" } = {}) {
  return api("/upload", { method: "POST", formData: uploadForm(file, { used, name }), portal });
}

/** Product videos. POST /api/upload/video — mp4, webm, mov, up to 50 MB. */
export async function uploadVideo(file, { used = "", name, portal = "admin" } = {}) {
  return api("/upload/video", { method: "POST", formData: uploadForm(file, { used, name }), portal });
}

/** Map admin entity keys → API paths */
export const ENTITY_API = {
  inventory: "/inventory",
  invoices: "/invoices",
  shipments: "/shipments",
  refunds: "/refunds",
  transactions: "/transactions",
  attributes: "/attributes",
  customers: "/customers",
  coupons: "/coupons",
  campaigns: "/campaigns",
  reviews: "/reviews",
  newsletter: "/newsletter",
  "cms-pages": "/cms-pages",
  "dynamic-pages": "/dynamic-pages",
  faqs: "/faqs",
  blog: "/blog",
  taxes: "/taxes",
  roles: "/roles",
  users: "/auth/admin/users",
  categories: "/categories",
  stores: "/stores",
  testimonials: "/testimonials",
  media: "/media",
  orders: "/orders",
  products: "/products",
  "jewelry-types": "/jewelry-types",
};

export { API_URL, ORIGIN };
