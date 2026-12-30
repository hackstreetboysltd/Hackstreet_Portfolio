/** True when path is part of the signed-in catalog (products hub, sectors, app detail). */
export function isCatalogPath(path) {
  if (typeof path !== 'string') return false
  const base = path.split('?')[0] || ''
  return base === '/products' || base.startsWith('/products/')
}