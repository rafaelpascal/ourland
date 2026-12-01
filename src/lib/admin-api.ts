export interface AdminAccount {
  id: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
}

export interface Submission {
  id: string;
  notes: string;
  createdAt: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fname?: string;
  lname?: string;
  nyscCertNo?: string;
  votersCardNo?: string;
  stateOfResidence?: string;
  whatsapp?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export interface SubmissionPage {
  items: Submission[];
  total: number;
  page: number;
  limit: number;
}

export type SubmissionType = "registrations" | "contact-messages";

// Keep development cookies on the frontend host. Vite forwards /api to Nest;
// localhost -> 127.0.0.1 requests would lose the SameSite=Strict session cookie.
const apiBase = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api/admin${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error("Unable to reach the server. Check your connection and try again.");
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data === "object" && data !== null && "message" in data
      ? (data as { message?: unknown }).message
      : undefined;
    throw new Error(typeof message === "string" ? message : "The request could not be completed.");
  }
  return data as T;
}

export const adminApi = {
  login: async (email: string, password: string) => {
    await request<AdminUser>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    // Only enter the dashboard after the server confirms the cookie is usable.
    return request<AdminUser>("/auth/me");
  },
  me: () => request<AdminUser>("/auth/me"),
  logout: () => request<{ success: boolean }>("/auth/logout", { method: "POST" }),
  submissions: (type: SubmissionType, search: string, page: number) => {
    const params = new URLSearchParams({ type, page: String(page) });
    if (search) params.set("search", search);
    return request<SubmissionPage>(`/forms?${params}`);
  },
  updateSubmission: (type: SubmissionType, item: Submission) =>
    request<Submission>(`/forms/${type}/${item.id}`, {
      method: "PATCH",
      body: JSON.stringify({ notes: item.notes }),
    }),
  deleteSubmission: (type: SubmissionType, id: string) =>
    request<{ success: boolean }>(`/forms/${type}/${id}`, { method: "DELETE" }),
  admins: () => request<AdminAccount[]>("/admins"),
  createAdmin: (email: string, password: string) =>
    request<AdminAccount>("/admins", { method: "POST", body: JSON.stringify({ email, password }) }),
  disableAdmin: (id: string) =>
    request<{ success: boolean }>(`/admins/${id}/disable`, { method: "PATCH" }),
  exportUrl: (type: SubmissionType) =>
    `${apiBase}/api/admin/forms/export/csv?type=${encodeURIComponent(type)}`,
};
