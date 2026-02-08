const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

async function upload<T>(url: string, formData: FormData): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Upload failed');
  }
  return res.json();
}

// Price Lists
export const priceLists = {
  list: () => request<any[]>('/price-lists'),
  get: (id: number) => request<any>(`/price-lists/${id}`),
  delete: (id: number) => request<any>(`/price-lists/${id}`, { method: 'DELETE' }),
  items: (id: number, search?: string) =>
    request<any[]>(`/price-lists/${id}/items${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return upload<any>('/price-lists/upload', fd);
  },
  import: (data: any) =>
    request<any>('/price-lists/import', { method: 'POST', body: JSON.stringify(data) }),
};

// Articles
export const articles = {
  list: (params?: { search?: string; price_list_id?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.price_list_id) q.set('price_list_id', String(params.price_list_id));
    if (params?.limit) q.set('limit', String(params.limit));
    return request<any[]>(`/articles?${q.toString()}`);
  },
  get: (id: number) => request<any>(`/articles/${id}`),
  create: (data: any) => request<any>('/articles', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: any) =>
    request<any>(`/articles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request<any>(`/articles/${id}`, { method: 'DELETE' }),
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return upload<any>('/articles/upload', fd);
  },
  import: (data: any) =>
    request<any>('/articles/import', { method: 'POST', body: JSON.stringify(data) }),
};

// Projects
export const projects = {
  list: () => request<any[]>('/projects'),
  get: (id: number) => request<any>(`/projects/${id}`),
  create: (data: any) =>
    request<any>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: any) =>
    request<any>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<any>(`/projects/${id}`, { method: 'DELETE' }),
  duplicate: (id: number) =>
    request<any>(`/projects/${id}/duplicate`, { method: 'POST' }),
  summary: (id: number) => request<any>(`/projects/${id}/summary`),
};

// Titles
export const titles = {
  list: (projectId: number) => request<any[]>(`/titles?project_id=${projectId}`),
  create: (data: any) =>
    request<any>('/titles', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: any) =>
    request<any>(`/titles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<any>(`/titles/${id}`, { method: 'DELETE' }),
  reorder: (order: number[]) =>
    request<any>('/titles/reorder', { method: 'PUT', body: JSON.stringify({ order }) }),
  copy: (id: number, targetProjectId: number) =>
    request<any>(`/titles/${id}/copy`, {
      method: 'POST',
      body: JSON.stringify({ target_project_id: targetProjectId }),
    }),
};

// Line Items
export const lineItems = {
  list: (titleId: number) => request<any[]>(`/line-items?title_id=${titleId}`),
  create: (data: any) =>
    request<any>('/line-items', { method: 'POST', body: JSON.stringify(data) }),
  batchCreate: (titleId: number, items: any[]) =>
    request<any[]>('/line-items/batch', {
      method: 'POST',
      body: JSON.stringify({ title_id: titleId, items }),
    }),
  update: (id: number, data: any) =>
    request<any>(`/line-items/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<any>(`/line-items/${id}`, { method: 'DELETE' }),
  reorder: (order: number[]) =>
    request<any>('/line-items/reorder', { method: 'PUT', body: JSON.stringify({ order }) }),
};

// Export (returns blob URLs)
export const exportApi = {
  excelUrl: (projectId: number) => `${BASE}/export/excel/${projectId}`,
  pdfUrl: (projectId: number) => `${BASE}/export/pdf/${projectId}`,
};

// Settings
export const settings = {
  get: () => request<Record<string, string>>('/settings'),
  update: (key: string, value: string) =>
    request<any>(`/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value }) }),
};
