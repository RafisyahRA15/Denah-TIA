export async function classRequest(path: string, options?: RequestInit): Promise<Response> {
  return fetch(path, { ...options, cache: 'no-store' })
}
