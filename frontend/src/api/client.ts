const BASE_URL = '/api';

async function request<T>(path: string, options = {}): Promise<T> {
    const url = `${BASE_URL}${path}`;
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        ...options,
    });
    if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
    }
    const data = await res.json();
    return data;
}

export const apiGet = <T>(
    path: string,
    params: Record<string, unknown> = {},
): Promise<T> => {
    const query = new URLSearchParams(
        Object.entries(params)
            .filter(([, value]) => value != null)
            .map(([key, value]) => [key, String(value)]),
    ).toString();
    return request(query ? `${path}?${query}` : path);
};

export async function apiPost<T>(
    path: string,
    body: Record<string, unknown>,
): Promise<T> {
    const url = `${BASE_URL}${path}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return res.json();
}

export async function apiPatch<T>(
    path: string,
    body: Record<string, unknown>,
): Promise<T> {
    const url = `${BASE_URL}${path}`;
    const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return res.json();
}

export async function apiDelete(path: string): Promise<void> {
    const url = `${BASE_URL}${path}`;
    const res = await fetch(url, { method: 'DELETE' });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
}
