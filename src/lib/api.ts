// src/lib/api.ts
// Klien API ringan untuk backend Cloudflare Workers (menggantikan Supabase).
// Kontrak API tercantum di backend/src/index.ts.

export interface User {
  id: string;
  email: string;
  full_name: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string | null;
  category: string | null;
  sub_category: string | null;
  pdf_url: string | null; // path relatif, mis. /api/files/pdfs/xxx.pdf
  cover_url: string | null; // path relatif, mis. /api/files/covers/xxx.jpg
  pdf_key: string | null;
  cover_key: string | null;
  total_pages: number | null;
  created_at: string;
  // Field tambahan dari /api/library (join dengan progress)
  last_page?: number;
  pages_read?: number;
  remaining_pages?: number;
  completed?: number;
}

export interface Progress {
  user_id: string;
  book_id: string;
  last_page: number;
  read_pages: number[];
  total_pages: number;
  pages_read: number;
  remaining_pages: number;
  completed: boolean;
  percentage: number;
  updated_at: string;
}

export interface Stats {
  total_pages_read: number;
  books_completed: number;
}

export interface Library {
  id: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  cost: string;
  facilities: string; // JSON array string dari DB
  maps_url: string;
  photo_url: string;
  photo_key: string;
  created_at: string;
}

export interface Bookstore {
  id: string;
  name: string;
  type: string; // "baru" | "bekas"
  city: string;
  address: string;
  hours: string;
  description: string;
  maps_url: string;
  photo_url: string;
  photo_key: string;
  created_at: string;
}

export interface Borrowing {
  id: string;
  user_id: string;
  book_id: string;
  book_title: string;
  start_date: string;
  end_date: string;
  method: string;
  status: string;
  code: string;
  created_at: string;
}

export interface PhysicalBook {
  id: string;
  title: string;
  author: string;
  category: string;
  location: string;
  cover_url: string;
  cover_key: string;
  stock_total: number;
  stock_available: number;
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  borrowing_id: string;
  book_title: string;
  due_date: string;
  days_left: number;
  level: "warning" | "overdue";
  message: string;
}

const isLocalHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (isLocalHost ? "http://localhost:8787" : "https://leksika-api.fatiahalzahraa.workers.dev");
const TOKEN_KEY = "leksika-token";
const USER_KEY = "leksika-user";

let token: string | null = localStorage.getItem(TOKEN_KEY);
let currentUser: User | null = (() => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
})();

const listeners = new Set<() => void>();

export function subscribeAuth(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function emit() {
  listeners.forEach((cb) => cb());
}

export function getToken(): string | null {
  return token;
}

export function getCurrentUser(): User | null {
  return currentUser;
}

export function isLoggedIn(): boolean {
  return !!token;
}

// Ubah path relatif dari backend (mis. /api/files/...) menjadi URL penuh.
export function resolveFileUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (/^https?:\/\//.test(url)) return url;
  return `${API_BASE}${url}`;
}

function setSession(newToken: string, user: User) {
  token = newToken;
  currentUser = user;
  localStorage.setItem(TOKEN_KEY, newToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  emit();
}

export function clearSession() {
  token = null;
  currentUser = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  emit();
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = false } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    if (res.status === 401 && auth) clearSession();
    throw new ApiError(data?.error || "Terjadi kesalahan pada server", res.status);
  }
  return data as T;
}

export const api = {
  // --- Auth ---
  async signup(payload: { email: string; password: string; full_name: string }): Promise<{ token: string; user: User }> {
    const data = await request<{ token: string; user: User }>("/api/auth/signup", { method: "POST", body: payload });
    setSession(data.token, data.user);
    return data;
  },
  async login(payload: { email: string; password: string }): Promise<{ token: string; user: User }> {
    const data = await request<{ token: string; user: User }>("/api/auth/login", { method: "POST", body: payload });
    setSession(data.token, data.user);
    return data;
  },
  async me(): Promise<User | null> {
    if (!token) return null;
    try {
      const data = await request<{ user: User }>("/api/auth/me", { auth: true });
      currentUser = data.user;
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch {
      return null;
    }
  },
  logout() {
    clearSession();
  },

  // --- Buku (publik) ---
  async getBooks(): Promise<Book[]> {
    const data = await request<{ books: Book[] }>("/api/books");
    return data.books;
  },
  async getBook(id: string): Promise<Book> {
    const data = await request<{ book: Book }>(`/api/books/${id}`);
    return data.book;
  },

  // --- Koleksi (login) ---
  async getLibrary(): Promise<Book[]> {
    const data = await request<{ books: Book[] }>("/api/library", { auth: true });
    return data.books;
  },
  async addToLibrary(bookId: string): Promise<void> {
    await request("/api/library", { method: "POST", body: { book_id: bookId }, auth: true });
  },
  async removeFromLibrary(bookId: string): Promise<void> {
    await request(`/api/library/${bookId}`, { method: "DELETE", auth: true });
  },

  // --- Progres membaca (login) ---
  async getProgress(bookId: string): Promise<Progress | null> {
    const data = await request<{ progress: Progress | null }>(`/api/progress/${bookId}`, { auth: true });
    return data.progress;
  },
  async getAllProgress(): Promise<{ progress: Progress[]; stats: Stats }> {
    return request<{ progress: Progress[]; stats: Stats }>("/api/progress", { auth: true });
  },
  async saveProgress(
    bookId: string,
    payload: { last_page: number; visited_pages: number[]; total_pages?: number }
  ): Promise<Progress> {
    const data = await request<{ progress: Progress }>(`/api/progress/${bookId}`, {
      method: "PUT",
      body: payload,
      auth: true,
    });
    return data.progress;
  },

  // --- Admin ---
  uploadFile(
    file: File,
    type: "pdf" | "cover" | "photo",
    onProgress?: (pct: number) => void
  ): Promise<{ key: string; url: string }> {
    const qs = `type=${type}&filename=${encodeURIComponent(file.name)}`;
    const tk = localStorage.getItem(TOKEN_KEY);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}/api/uploads?${qs}`);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      if (tk) xhr.setRequestHeader("Authorization", `Bearer ${tk}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        let data: any = {};
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          /* body bukan JSON */
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as { key: string; url: string });
        } else {
          reject(new ApiError(data?.error || `Gagal upload file (${xhr.status})`, xhr.status));
        }
      };
      xhr.onerror = () =>
        reject(new ApiError("Gagal jaringan saat upload. Cek koneksi atau alamat API.", 0));
      xhr.send(file);
    });
  },
  async createBook(payload: Partial<Book>): Promise<Book> {
    const data = await request<{ book: Book }>("/api/books", { method: "POST", body: payload, auth: true });
    return data.book;
  },
  async updateBook(id: string, payload: Partial<Book>): Promise<Book> {
    const data = await request<{ book: Book }>(`/api/books/${id}`, { method: "PUT", body: payload, auth: true });
    return data.book;
  },
  async deleteBook(id: string): Promise<void> {
    await request(`/api/books/${id}`, { method: "DELETE", auth: true });
  },

  // --- Perpustakaan ---
  async getLibraries(): Promise<Library[]> {
    const data = await request<{ libraries: Library[] }>("/api/libraries");
    return data.libraries;
  },
  async createLibrary(payload: Partial<Library>): Promise<Library> {
    const data = await request<{ library: Library }>("/api/libraries", { method: "POST", body: payload, auth: true });
    return data.library;
  },
  async updateLibrary(id: string, payload: Partial<Library>): Promise<Library> {
    const data = await request<{ library: Library }>(`/api/libraries/${id}`, { method: "PUT", body: payload, auth: true });
    return data.library;
  },
  async deleteLibrary(id: string): Promise<void> {
    await request(`/api/libraries/${id}`, { method: "DELETE", auth: true });
  },

  // --- Toko Buku ---
  async getBookstores(): Promise<Bookstore[]> {
    const data = await request<{ bookstores: Bookstore[] }>("/api/bookstores");
    return data.bookstores;
  },
  async createBookstore(payload: Partial<Bookstore>): Promise<Bookstore> {
    const data = await request<{ bookstore: Bookstore }>("/api/bookstores", { method: "POST", body: payload, auth: true });
    return data.bookstore;
  },
  async updateBookstore(id: string, payload: Partial<Bookstore>): Promise<Bookstore> {
    const data = await request<{ bookstore: Bookstore }>(`/api/bookstores/${id}`, { method: "PUT", body: payload, auth: true });
    return data.bookstore;
  },
  async deleteBookstore(id: string): Promise<void> {
    await request(`/api/bookstores/${id}`, { method: "DELETE", auth: true });
  },

  // --- Peminjaman ---
  async getBorrowings(): Promise<Borrowing[]> {
    const data = await request<{ borrowings: Borrowing[] }>("/api/borrowings", { auth: true });
    return data.borrowings;
  },
  async createBorrowing(payload: {
    book_id: string;
    start_date: string;
    end_date: string;
    method: string;
    book_title?: string;
  }): Promise<Borrowing> {
    const data = await request<{ borrowing: Borrowing }>("/api/borrowings", { method: "POST", body: payload, auth: true });
    return data.borrowing;
  },
  async updateBorrowing(id: string, payload: Partial<Borrowing>): Promise<Borrowing> {
    const data = await request<{ borrowing: Borrowing }>(`/api/borrowings/${id}`, { method: "PUT", body: payload, auth: true });
    return data.borrowing;
  },
  async deleteBorrowing(id: string): Promise<void> {
    await request(`/api/borrowings/${id}`, { method: "DELETE", auth: true });
  },

  // --- Buku Fisik (stok & kuota) ---
  async getPhysicalBooks(): Promise<PhysicalBook[]> {
    const data = await request<{ physical_books: PhysicalBook[] }>("/api/physical-books");
    return data.physical_books;
  },
  async createPhysicalBook(payload: Partial<PhysicalBook>): Promise<PhysicalBook> {
    const data = await request<{ physical_book: PhysicalBook }>("/api/physical-books", { method: "POST", body: payload, auth: true });
    return data.physical_book;
  },
  async updatePhysicalBook(id: string, payload: Partial<PhysicalBook>): Promise<PhysicalBook> {
    const data = await request<{ physical_book: PhysicalBook }>(`/api/physical-books/${id}`, { method: "PUT", body: payload, auth: true });
    return data.physical_book;
  },
  async deletePhysicalBook(id: string): Promise<void> {
    await request(`/api/physical-books/${id}`, { method: "DELETE", auth: true });
  },

  // --- Notifikasi ---
  async getNotifications(): Promise<AppNotification[]> {
    const data = await request<{ notifications: AppNotification[] }>("/api/notifications", { auth: true });
    return data.notifications;
  },
};
