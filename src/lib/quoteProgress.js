import { api } from './api'

const pendingProgress = new Set()

/** Saves wizard progress for one custom service to the signed-in user's profile. */
export function saveQuoteProgress(serviceId, progress) {
  const request = api(`/api/me/quotes/${encodeURIComponent(serviceId)}`, {
    method: 'PUT',
    body: JSON.stringify(progress),
  }).catch(() => {})
  const settled = request.finally(() => pendingProgress.delete(settled))
  pendingProgress.add(settled)
  return request
}

/** Resolves once progress writes started in this tab have finished. */
export function progressSettled() {
  return Promise.all(pendingProgress)
}
