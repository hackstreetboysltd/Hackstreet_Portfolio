const API_BASE = import.meta.env.VITE_API_URL ?? ''

async function parseJson(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export class ApiError extends Error {
  constructor(message, { status, detail, code } = {}) {
    super(detail || message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail || message
    this.code = code
  }
}

export async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    ...options,
  })
  const body = await parseJson(res)
  if (!res.ok) {
    throw new ApiError(body?.detail || res.statusText, {
      status: res.status,
      detail: body?.detail,
      code: body?.code,
    })
  }
  return body
}

export function formatKsh(amount) {
  if (amount == null) return 'On request'
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount)
}