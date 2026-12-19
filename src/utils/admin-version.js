export function freshAdminUrl(path = window.location.href) {
  const url = new URL(path, window.location.origin)
  url.searchParams.set('_admin_refresh', Date.now().toString(36))
  return url.href
}
