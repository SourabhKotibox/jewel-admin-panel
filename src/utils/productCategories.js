/** Unwrap a category id that may be a string or a populated ref. */
export function unwrapCategoryId(value) {
  if (value == null || value === "") return "";
  if (typeof value === "object") return String(value._id || value.id || "");
  return String(value);
}

/** Flatten category names stored as strings, nested arrays, or populated docs. */
export function flattenCategoryNames(value) {
  const raw = Array.isArray(value) ? value : value ? [value] : [];
  const out = [];
  for (const item of raw) {
    if (item == null || item === "") continue;
    if (Array.isArray(item)) {
      out.push(...flattenCategoryNames(item));
      continue;
    }
    if (typeof item === "object") {
      const name = String(item.name || item.label || "").trim();
      if (name) out.push(name);
      continue;
    }
    const name = String(item).trim();
    if (name) out.push(name);
  }
  return [...new Set(out)];
}

/**
 * Products persist the category two ways:
 * - `category` is an array of names (what the products list shows)
 * - `categoryId` is the Category ObjectId
 * `categoryIds` is often an empty array, which is still an array, so callers
 * must not treat it as the only source of ids.
 */
export function readProductCategories(product) {
  const fromList = (Array.isArray(product?.categoryIds) ? product.categoryIds : [])
    .map(unwrapCategoryId)
    .filter(Boolean);
  const single = unwrapCategoryId(product?.categoryId);
  const categoryIds = fromList.length ? fromList : single ? [single] : [];
  const nameSource =
    Array.isArray(product?.categories) && product.categories.length
      ? product.categories
      : product?.category;
  return { categoryIds, categories: flattenCategoryNames(nameSource) };
}

export function matchCategory(options, name) {
  const key = String(name || "").trim().toLowerCase();
  if (!key || !options?.length) return null;
  return (
    options.find((c) => String(c.name || "").toLowerCase() === key) ||
    options.find((c) => String(c.slug || "").toLowerCase() === key) ||
    options.find((c) => String(c.label || "").toLowerCase() === key) ||
    null
  );
}

/** Keep ids that exist in the catalogue; otherwise resolve saved names. */
export function resolveCategorySelection(categoryIds, categories, options) {
  const list = options || [];
  const ids = (categoryIds || []).map(String).filter(Boolean);
  const known = ids.filter((id) => list.some((c) => String(c.id) === id));
  if (known.length) {
    return {
      categoryIds: known,
      categories: known
        .map((id) => {
          const cat = list.find((c) => String(c.id) === id);
          return cat?.name || cat?.label || "";
        })
        .filter(Boolean),
    };
  }
  const found = [];
  for (const name of flattenCategoryNames(categories)) {
    const cat = matchCategory(list, name);
    if (cat && !found.some((c) => String(c.id) === String(cat.id))) found.push(cat);
  }
  if (!found.length) {
    return { categoryIds: ids, categories: flattenCategoryNames(categories) };
  }
  return {
    categoryIds: found.map((c) => String(c.id)),
    categories: found.map((c) => c.name || c.label).filter(Boolean),
  };
}
