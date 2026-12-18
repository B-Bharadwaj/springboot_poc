// Shared by the Shop and the Products page.
export const ALL = { type: 'all' };

export const SORTS = [
  { value: 'default', label: 'Default' },
  { value: 'name-asc', label: 'Name A to Z' },
  { value: 'name-desc', label: 'Name Z to A' },
  { value: 'price-asc', label: 'Price low to high' },
  { value: 'price-desc', label: 'Price high to low' },
];

export function urlFor(filter) {
  if (filter.type === 'search') return `/api/products/search?name=${encodeURIComponent(filter.value)}`;
  if (filter.type === 'cheap') return `/api/products/cheap?maxPrice=${encodeURIComponent(filter.value)}`;
  return '/api/products';
}

export function filterText(filter) {
  if (filter.type === 'id') return `Product ID ${filter.value}`;
  return filter.type === 'search' ? `Name contains "${filter.value}"` : `Price up to ${filter.value}`;
}

// Sorts a copy in the browser; ties keep their original order (stable).
export function sortProducts(list, sort) {
  if (sort === 'default') return list;
  const dir = sort.endsWith('desc') ? -1 : 1;
  const byName = sort.startsWith('name');
  return list
    .map((product, index) => ({ product, index }))
    .sort((a, b) => {
      const diff = byName
        ? a.product.name.localeCompare(b.product.name, undefined, { numeric: true, sensitivity: 'base' })
        : Number(a.product.price) - Number(b.product.price);
      return diff * dir || a.index - b.index;
    })
    .map((entry) => entry.product);
}
