/** Calling the website's own server routes from the browser, with every failure turned into a plain message. */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; code?: string; fields?: Record<string, string> };

export async function api<T = unknown>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body !== undefined ? { "content-type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null;
    // anything the shop owner changes can change what shoppers see, so let the page know it should fetch the shop again
    if (res.ok && method !== "GET" && typeof window !== "undefined" && path.startsWith("/api/admin/")) window.dispatchEvent(new Event("tt-shop-changed"));
    if (res.ok) return { ok: true, data: json as T };
    return { ok: false, status: res.status, error: json?.error?.message ?? "Something went wrong. Please try again.", code: json?.error?.code, fields: json?.error?.fields };
  } catch {
    return { ok: false, status: 0, error: "We couldn't reach the server. Check your connection and try again." };
  }
}
