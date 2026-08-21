/**
 * One place that knows how to talk to /api — including what a failure looks
 * like, so every form in the site reports errors the same way.
 */

export async function post(path, body) {
  return request(path, { method: 'POST', body: JSON.stringify(body) })
}

export async function put(path, body) {
  return request(path, { method: 'PUT', body: JSON.stringify(body) })
}

export async function patch(path, body) {
  return request(path, { method: 'PATCH', body: JSON.stringify(body) })
}

export async function del(path, body) {
  return request(path, { method: 'DELETE', body: JSON.stringify(body) })
}

export async function get(path, params) {
  const query = params
    ? `?${new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()}`
    : ''
  return request(`${path}${query}`, { method: 'GET' })
}

async function request(path, options) {
  // A GET must not carry a body — fetch rejects it outright.
  if (options.method === 'GET') delete options.body

  let res
  try {
    res = await fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      credentials: 'same-origin',
    })
  } catch {
    throw new ApiError('We could not reach the server. Check your connection and try again.', 0)
  }

  const payload = await res.json().catch(() => null)

  if (!res.ok || payload?.ok === false) {
    throw new ApiError(
      payload?.error || 'Something went wrong. Please try again.',
      res.status,
      payload,
    )
  }
  return payload
}

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message)
    this.status = status
    this.payload = payload
  }
}
