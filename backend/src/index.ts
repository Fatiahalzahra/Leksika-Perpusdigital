import { hashPassword, verifyPassword, signToken, verifyToken, type JwtPayload } from "./auth";

export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  JWT_SECRET: string;
  PASSWORD_PEPPER: string;
  ADMIN_EMAILS: string;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
  "Access-Control-Max-Age": "86400",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function error(message: string, status = 400): Response {
  return json({ error: message }, status);
}

function isAdmin(email: string, adminEmails: string): boolean {
  return adminEmails
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .includes(email.toLowerCase());
}

async function readJson(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function getBearerToken(request: Request): string | null {
  const auth = request.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  return auth.slice(7);
}

async function getUserFromRequest(request: Request, env: Env): Promise<JwtPayload | null> {
  const token = getBearerToken(request);
  if (!token) return null;
  return verifyToken(token, env.JWT_SECRET);
}

function cleanFilename(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || "file";
}

function nowIso(): string {
  return new Date().toISOString();
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      // ---------- Public ----------
      if (method === "GET" && path === "/api/health") return json({ ok: true });

      if (method === "GET" && path === "/api/books") {
        const { results } = await env.DB.prepare("SELECT * FROM books ORDER BY created_at DESC").all();
        return json({ books: results });
      }

      if (method === "GET" && path.startsWith("/api/books/")) {
        const id = path.slice("/api/books/".length);
        if (!id) return error("Buku tidak ditemukan", 404);
        const book = await env.DB.prepare("SELECT * FROM books WHERE id = ?").bind(id).first();
        if (!book) return error("Buku tidak ditemukan", 404);
        return json({ book });
      }

      if (method === "GET" && path === "/api/libraries") {
        const { results } = await env.DB.prepare("SELECT * FROM libraries ORDER BY created_at DESC").all();
        return json({ libraries: results });
      }

      if (method === "GET" && path === "/api/bookstores") {
        const { results } = await env.DB.prepare("SELECT * FROM bookstores ORDER BY created_at DESC").all();
        return json({ bookstores: results });
      }

      if (method === "GET" && path === "/api/physical-books") {
        const { results } = await env.DB.prepare("SELECT * FROM physical_books ORDER BY created_at DESC").all();
        return json({ physical_books: results });
      }

      // ---------- Serve file dari R2 (dengan dukungan Range untuk pdf.js) ----------
      if ((method === "GET" || method === "HEAD") && path.startsWith("/api/files/")) {
        const key = path.slice("/api/files/".length);
        const object = await env.BUCKET.get(key);
        if (!object) return error("File tidak ditemukan", 404);

        const baseHeaders: Record<string, string> = {
          "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
          "Accept-Ranges": "bytes",
          "Content-Length": String(object.size),
          ...CORS_HEADERS,
        };

        if (method === "HEAD") {
          return new Response(null, { status: 200, headers: baseHeaders });
        }

        const rangeHeader = request.headers.get("Range");
        if (rangeHeader) {
          const m = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
          if (m) {
            const start = m[1] ? parseInt(m[1], 10) : 0;
            const end = m[2] ? parseInt(m[2], 10) : object.size - 1;
            const length = Math.max(0, Math.min(end, object.size - 1) - start + 1);
            const ranged = await env.BUCKET.get(key, { range: { offset: start, length } });
            if (ranged) {
              return new Response(ranged.body, {
                status: 206,
                headers: {
                  ...baseHeaders,
                  "Content-Length": String(length),
                  "Content-Range": `bytes ${start}-${start + length - 1}/${object.size}`,
                },
              });
            }
          }
        }

        return new Response(object.body, { status: 200, headers: baseHeaders });
      }

      // ---------- Auth ----------
      if (method === "POST" && path === "/api/auth/signup") {
        const body = await readJson(request);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const fullName = String(body.full_name || "").trim();

        if (!email || !password) return error("Email dan password wajib diisi", 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error("Format email tidak valid", 400);
        if (password.length < 6) return error("Password minimal 6 karakter", 400);

        const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
        if (existing) return error("Email sudah terdaftar", 409);

        const id = crypto.randomUUID();
        const hash = await hashPassword(password, env.PASSWORD_PEPPER);
        await env.DB
          .prepare("INSERT INTO users (id, email, password_hash, full_name, created_at) VALUES (?, ?, ?, ?, ?)")
          .bind(id, email, hash, fullName, nowIso())
          .run();

        const token = await signToken({ sub: id, email }, env.JWT_SECRET);
        return json({ token, user: { id, email, full_name: fullName } }, 201);
      }

      if (method === "POST" && path === "/api/auth/login") {
        const body = await readJson(request);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const user: any = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
        if (!user) return error("Email atau password salah", 401);
        const valid = await verifyPassword(password, env.PASSWORD_PEPPER, user.password_hash);
        if (!valid) return error("Email atau password salah", 401);
        const token = await signToken({ sub: user.id, email: user.email }, env.JWT_SECRET);
        return json({ token, user: { id: user.id, email: user.email, full_name: user.full_name } });
      }

      if (method === "GET" && path === "/api/auth/me") {
        const payload = await getUserFromRequest(request, env);
        if (!payload) return error("Tidak terautentikasi", 401);
        const user: any = await env.DB
          .prepare("SELECT id, email, full_name, created_at FROM users WHERE id = ?")
          .bind(payload.sub)
          .first();
        if (!user) return error("User tidak ditemukan", 404);
        return json({ user });
      }

      // ---------- Harus login (JWT) ----------
      const authUser = await getUserFromRequest(request, env);
      if (!authUser) return error("Tidak terautentikasi", 401);
      const userId = authUser.sub;

      // Library
      if (method === "GET" && path === "/api/library") {
        const { results } = await env.DB
          .prepare(
            `SELECT b.*, rp.last_page, rp.pages_read, rp.remaining_pages, rp.completed
             FROM user_library ul
             JOIN books b ON b.id = ul.book_id
             LEFT JOIN reading_progress rp ON rp.user_id = ul.user_id AND rp.book_id = ul.book_id
             WHERE ul.user_id = ?
             ORDER BY ul.created_at DESC`
          )
          .bind(userId)
          .all();
        return json({ books: results });
      }

      if (method === "POST" && path === "/api/library") {
        const body = await readJson(request);
        const bookId = String(body.book_id || "");
        if (!bookId) return error("book_id wajib diisi", 400);
        const book = await env.DB.prepare("SELECT id FROM books WHERE id = ?").bind(bookId).first();
        if (!book) return error("Buku tidak ditemukan", 404);
        await env.DB
          .prepare("INSERT OR IGNORE INTO user_library (user_id, book_id, created_at) VALUES (?, ?, ?)")
          .bind(userId, bookId, nowIso())
          .run();
        return json({ ok: true });
      }

      if (method === "DELETE" && path.startsWith("/api/library/")) {
        const bookId = path.slice("/api/library/".length);
        await env.DB.prepare("DELETE FROM user_library WHERE user_id = ? AND book_id = ?").bind(userId, bookId).run();
        return json({ ok: true });
      }

      // Progress (ringkasan + statistik)
      if (method === "GET" && path === "/api/progress") {
        const { results } = await env.DB
          .prepare("SELECT * FROM reading_progress WHERE user_id = ?")
          .bind(userId)
          .all();
        const stats = (results as any[]).reduce(
          (acc, r) => {
            acc.total_pages_read += r.pages_read || 0;
            if (r.completed) acc.books_completed += 1;
            return acc;
          },
          { total_pages_read: 0, books_completed: 0 }
        );
        return json({ progress: results, stats });
      }

      if (method === "GET" && path.startsWith("/api/progress/")) {
        const bookId = path.slice("/api/progress/".length);
        const progress = await env.DB
          .prepare("SELECT * FROM reading_progress WHERE user_id = ? AND book_id = ?")
          .bind(userId, bookId)
          .first();
        return json({ progress: progress || null });
      }

      if (method === "PUT" && path.startsWith("/api/progress/")) {
        const bookId = path.slice("/api/progress/".length);
        const body = await readJson(request);
        const lastPage = Math.max(1, parseInt(String(body.last_page ?? 1), 10) || 1);

        let visited: number[] = [];
        if (Array.isArray(body.visited_pages)) {
          visited = body.visited_pages
            .map((p: any) => parseInt(String(p), 10))
            .filter((p: number) => Number.isInteger(p) && p >= 1);
        }
        const totalPagesFromBody = parseInt(String(body.total_pages ?? 0), 10) || 0;

        const book: any = await env.DB.prepare("SELECT total_pages FROM books WHERE id = ?").bind(bookId).first();
        if (!book) return error("Buku tidak ditemukan", 404);

        const existing: any = await env.DB
          .prepare("SELECT read_pages, total_pages FROM reading_progress WHERE user_id = ? AND book_id = ?")
          .bind(userId, bookId)
          .first();

        const merged = new Set<number>();
        if (existing?.read_pages) {
          try {
            (JSON.parse(existing.read_pages) as number[]).forEach((p) => merged.add(p));
          } catch {
            /* abaikan read_pages yang korup */
          }
        }
        visited.forEach((p) => merged.add(p));

        const resolvedTotal = totalPagesFromBody || existing?.total_pages || book?.total_pages || 0;
        const pagesRead = merged.size;
        const remaining = resolvedTotal > 0 ? Math.max(resolvedTotal - pagesRead, 0) : 0;
        const completed = resolvedTotal > 0 && pagesRead >= resolvedTotal ? 1 : 0;

        const readPagesJson = JSON.stringify(Array.from(merged).sort((a, b) => a - b));
        const updatedAt = nowIso();

        await env.DB
          .prepare(
            `INSERT INTO reading_progress
               (user_id, book_id, last_page, read_pages, total_pages, pages_read, remaining_pages, completed, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(user_id, book_id) DO UPDATE SET
               last_page = excluded.last_page,
               read_pages = excluded.read_pages,
               total_pages = excluded.total_pages,
               pages_read = excluded.pages_read,
               remaining_pages = excluded.remaining_pages,
               completed = excluded.completed,
               updated_at = excluded.updated_at`
          )
          .bind(userId, bookId, lastPage, readPagesJson, resolvedTotal, pagesRead, remaining, completed, updatedAt)
          .run();

        // Otomatis masukkan buku ke Etalase Pribadi (user_library) saat progres disimpan.
        await env.DB
          .prepare("INSERT OR IGNORE INTO user_library (user_id, book_id, created_at) VALUES (?, ?, ?)")
          .bind(userId, bookId, updatedAt)
          .run();

        if (resolvedTotal > 0 && book.total_pages !== resolvedTotal) {
          await env.DB.prepare("UPDATE books SET total_pages = ? WHERE id = ?").bind(resolvedTotal, bookId).run();
        }

        const percentage = resolvedTotal > 0 ? Math.min(Math.round((pagesRead / resolvedTotal) * 100), 100) : 0;

        return json({
          progress: {
            user_id: userId,
            book_id: bookId,
            last_page: lastPage,
            read_pages: Array.from(merged).sort((a, b) => a - b),
            total_pages: resolvedTotal,
            pages_read: pagesRead,
            remaining_pages: remaining,
            completed: completed === 1,
            percentage,
            updated_at: updatedAt,
          },
        });
      }

      // ---------- Admin (email harus terdaftar di ADMIN_EMAILS) ----------

      // Upload file langsung ke R2 lewat Worker (body mentah; query ?type=&filename=)
      if (method === "POST" && path === "/api/uploads") {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const rawType = url.searchParams.get("type");
        const type = rawType === "cover" ? "cover" : rawType === "photo" ? "photo" : "pdf";
        const filename = cleanFilename(url.searchParams.get("filename") || "");
        const contentType =
          request.headers.get("Content-Type") || (type === "pdf" ? "application/pdf" : "image/jpeg");
        const folder = type === "pdf" ? "pdfs" : type === "cover" ? "covers" : "photos";
        const key = `${folder}/${Date.now()}_${filename || type}`;

        // Stream langsung dari request ke R2 (tidak menampung seluruh file di memori Worker)
        await env.BUCKET.put(key, request.body as any, {
          httpMetadata: { contentType },
        });

        return json({ key, url: `/api/files/${key}` }, 201);
      }

      if (method === "POST" && path === "/api/books") {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const body = await readJson(request);
        const title = String(body.title || "").trim();
        const author = String(body.author || "").trim();
        if (!title || !author) return error("Judul dan penulis wajib diisi", 400);
        if (!body.pdf_key || !body.cover_key) return error("File PDF & cover wajib di-upload", 400);

        const id = crypto.randomUUID();
        await env.DB
          .prepare(
            `INSERT INTO books
               (id, title, author, description, category, sub_category, pdf_url, pdf_key, cover_url, cover_key, total_pages, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            id,
            title,
            author,
            String(body.description || ""),
            String(body.category || ""),
            String(body.sub_category || ""),
            String(body.pdf_url || ""),
            String(body.pdf_key || ""),
            String(body.cover_url || ""),
            String(body.cover_key || ""),
            parseInt(String(body.total_pages ?? 0), 10) || null,
            nowIso()
          )
          .run();

        const book = await env.DB.prepare("SELECT * FROM books WHERE id = ?").bind(id).first();
        return json({ book }, 201);
      }

      if (method === "PUT" && path.startsWith("/api/books/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/books/".length);
        const existingBook: any = await env.DB.prepare("SELECT * FROM books WHERE id = ?").bind(id).first();
        if (!existingBook) return error("Buku tidak ditemukan", 404);

        const body = await readJson(request);
        const title = String(body.title ?? existingBook.title).trim();
        const author = String(body.author ?? existingBook.author).trim();
        if (!title || !author) return error("Judul dan penulis wajib diisi", 400);

        await env.DB
          .prepare(
            `UPDATE books SET
               title = ?, author = ?, description = ?, category = ?, sub_category = ?,
               pdf_url = ?, pdf_key = ?, cover_url = ?, cover_key = ?, total_pages = ?
             WHERE id = ?`
          )
          .bind(
            title,
            author,
            String(body.description ?? existingBook.description ?? ""),
            String(body.category ?? existingBook.category ?? ""),
            String(body.sub_category ?? existingBook.sub_category ?? ""),
            String(body.pdf_url ?? existingBook.pdf_url ?? ""),
            String(body.pdf_key ?? existingBook.pdf_key ?? ""),
            String(body.cover_url ?? existingBook.cover_url ?? ""),
            String(body.cover_key ?? existingBook.cover_key ?? ""),
            parseInt(String(body.total_pages ?? existingBook.total_pages ?? 0), 10) || null,
            id
          )
          .run();

        const book = await env.DB.prepare("SELECT * FROM books WHERE id = ?").bind(id).first();
        return json({ book });
      }

      if (method === "DELETE" && path.startsWith("/api/books/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/books/".length);
        const book: any = await env.DB.prepare("SELECT * FROM books WHERE id = ?").bind(id).first();
        if (!book) return error("Buku tidak ditemukan", 404);

        if (book.pdf_key) {
          try {
            await env.BUCKET.delete(book.pdf_key);
          } catch (e) {
            console.error("Gagal hapus PDF di R2:", e);
          }
        }
        if (book.cover_key) {
          try {
            await env.BUCKET.delete(book.cover_key);
          } catch (e) {
            console.error("Gagal hapus cover di R2:", e);
          }
        }

        await env.DB.prepare("DELETE FROM user_library WHERE book_id = ?").bind(id).run();
        await env.DB.prepare("DELETE FROM reading_progress WHERE book_id = ?").bind(id).run();
        await env.DB.prepare("DELETE FROM books WHERE id = ?").bind(id).run();

        return json({ ok: true });
      }

      // ---------- Perpustakaan (admin CRUD) ----------
      if (method === "POST" && path === "/api/libraries") {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const body = await readJson(request);
        const name = String(body.name || "").trim();
        if (!name) return error("Nama perpustakaan wajib diisi", 400);
        const id = crypto.randomUUID();
        await env.DB
          .prepare(
            `INSERT INTO libraries (id, name, city, address, hours, cost, facilities, maps_url, photo_url, photo_key, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            id,
            name,
            String(body.city || ""),
            String(body.address || ""),
            String(body.hours || ""),
            String(body.cost || "Gratis"),
            JSON.stringify(body.facilities || []),
            String(body.maps_url || ""),
            String(body.photo_url || ""),
            String(body.photo_key || ""),
            nowIso()
          )
          .run();
        const library = await env.DB.prepare("SELECT * FROM libraries WHERE id = ?").bind(id).first();
        return json({ library }, 201);
      }

      if (method === "PUT" && path.startsWith("/api/libraries/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/libraries/".length);
        const existing: any = await env.DB.prepare("SELECT * FROM libraries WHERE id = ?").bind(id).first();
        if (!existing) return error("Perpustakaan tidak ditemukan", 404);
        const body = await readJson(request);
        let facilities: unknown = body.facilities;
        if (facilities === undefined) {
          try {
            facilities = JSON.parse(existing.facilities || "[]");
          } catch {
            facilities = [];
          }
        }
        await env.DB
          .prepare(
            `UPDATE libraries SET name=?, city=?, address=?, hours=?, cost=?, facilities=?, maps_url=?, photo_url=?, photo_key=? WHERE id=?`
          )
          .bind(
            String(body.name ?? existing.name),
            String(body.city ?? existing.city),
            String(body.address ?? existing.address),
            String(body.hours ?? existing.hours),
            String(body.cost ?? existing.cost),
            JSON.stringify(facilities),
            String(body.maps_url ?? existing.maps_url ?? ""),
            String(body.photo_url ?? existing.photo_url ?? ""),
            String(body.photo_key ?? existing.photo_key ?? ""),
            id
          )
          .run();
        const library = await env.DB.prepare("SELECT * FROM libraries WHERE id = ?").bind(id).first();
        return json({ library });
      }

      if (method === "DELETE" && path.startsWith("/api/libraries/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/libraries/".length);
        await env.DB.prepare("DELETE FROM libraries WHERE id = ?").bind(id).run();
        return json({ ok: true });
      }

      // ---------- Toko Buku (admin CRUD) ----------
      if (method === "POST" && path === "/api/bookstores") {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const body = await readJson(request);
        const name = String(body.name || "").trim();
        if (!name) return error("Nama toko buku wajib diisi", 400);
        const id = crypto.randomUUID();
        await env.DB
          .prepare(
            `INSERT INTO bookstores (id, name, type, city, address, hours, description, maps_url, photo_url, photo_key, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            id,
            name,
            String(body.type || "baru"),
            String(body.city || ""),
            String(body.address || ""),
            String(body.hours || ""),
            String(body.description || ""),
            String(body.maps_url || ""),
            String(body.photo_url || ""),
            String(body.photo_key || ""),
            nowIso()
          )
          .run();
        const bookstore = await env.DB.prepare("SELECT * FROM bookstores WHERE id = ?").bind(id).first();
        return json({ bookstore }, 201);
      }

      if (method === "PUT" && path.startsWith("/api/bookstores/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/bookstores/".length);
        const existing: any = await env.DB.prepare("SELECT * FROM bookstores WHERE id = ?").bind(id).first();
        if (!existing) return error("Toko buku tidak ditemukan", 404);
        const body = await readJson(request);
        await env.DB
          .prepare(
            `UPDATE bookstores SET name=?, type=?, city=?, address=?, hours=?, description=?, maps_url=?, photo_url=?, photo_key=? WHERE id=?`
          )
          .bind(
            String(body.name ?? existing.name),
            String(body.type ?? existing.type),
            String(body.city ?? existing.city),
            String(body.address ?? existing.address),
            String(body.hours ?? existing.hours),
            String(body.description ?? existing.description),
            String(body.maps_url ?? existing.maps_url ?? ""),
            String(body.photo_url ?? existing.photo_url ?? ""),
            String(body.photo_key ?? existing.photo_key ?? ""),
            id
          )
          .run();
        const bookstore = await env.DB.prepare("SELECT * FROM bookstores WHERE id = ?").bind(id).first();
        return json({ bookstore });
      }

      if (method === "DELETE" && path.startsWith("/api/bookstores/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/bookstores/".length);
        await env.DB.prepare("DELETE FROM bookstores WHERE id = ?").bind(id).run();
        return json({ ok: true });
      }

      // ---------- Peminjaman buku fisik ----------
      if (method === "GET" && path === "/api/borrowings") {
        let rows;
        if (isAdmin(authUser.email, env.ADMIN_EMAILS)) {
          rows = await env.DB.prepare("SELECT * FROM borrowings ORDER BY created_at DESC").all();
        } else {
          rows = await env.DB
            .prepare("SELECT * FROM borrowings WHERE user_id = ? ORDER BY created_at DESC")
            .bind(userId)
            .all();
        }
        return json({ borrowings: rows.results });
      }

      if (method === "POST" && path === "/api/borrowings") {
        const body = await readJson(request);
        const bookId = String(body.book_id || "");
        const startDate = String(body.start_date || "");
        const endDate = String(body.end_date || "");
        if (!bookId || !startDate || !endDate) return error("Data peminjaman belum lengkap", 400);
        const start = new Date(startDate).getTime();
        const end = new Date(endDate).getTime();
        if (isNaN(start) || isNaN(end)) return error("Format tanggal tidak valid", 400);
        if (end <= start) return error("Tanggal akhir harus setelah tanggal mulai", 400);
        const days = Math.ceil((end - start) / 86400000);
        if (days > 30) return error("Maksimal peminjaman 30 hari", 400);

        const pbook: any = await env.DB
          .prepare("SELECT * FROM physical_books WHERE id = ?")
          .bind(bookId)
          .first();
        if (!pbook) return error("Buku fisik tidak ditemukan", 404);
        if (Number(pbook.stock_available) <= 0) return error("Stok buku habis / tidak tersedia", 400);

        const id = crypto.randomUUID();
        const code = "LK-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        await env.DB
          .prepare(
            `INSERT INTO borrowings (id, user_id, book_id, book_title, start_date, end_date, method, status, code, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
          )
          .bind(
            id,
            userId,
            bookId,
            pbook.title,
            startDate,
            endDate,
            String(body.method || "pickup"),
            code,
            nowIso()
          )
          .run();
        await env.DB
          .prepare("UPDATE physical_books SET stock_available = stock_available - 1, updated_at = ? WHERE id = ?")
          .bind(nowIso(), bookId)
          .run();
        const borrowing = await env.DB.prepare("SELECT * FROM borrowings WHERE id = ?").bind(id).first();
        return json({ borrowing }, 201);
      }

      if (method === "PUT" && path.startsWith("/api/borrowings/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/borrowings/".length);
        const existing: any = await env.DB.prepare("SELECT * FROM borrowings WHERE id = ?").bind(id).first();
        if (!existing) return error("Peminjaman tidak ditemukan", 404);
        const body = await readJson(request);
        const newStatus = String(body.status ?? existing.status);
        const wasReturned = existing.status === "returned";
        const nowReturned = newStatus === "returned";
        if (!wasReturned && nowReturned) {
          await env.DB
            .prepare("UPDATE physical_books SET stock_available = stock_available + 1, updated_at = ? WHERE id = ?")
            .bind(nowIso(), existing.book_id)
            .run();
        } else if (wasReturned && !nowReturned) {
          const pbook: any = await env.DB
            .prepare("SELECT * FROM physical_books WHERE id = ?")
            .bind(existing.book_id)
            .first();
          if (pbook && Number(pbook.stock_available) <= 0) return error("Stok buku habis / tidak tersedia", 400);
          await env.DB
            .prepare("UPDATE physical_books SET stock_available = stock_available - 1, updated_at = ? WHERE id = ?")
            .bind(nowIso(), existing.book_id)
            .run();
        }
        await env.DB
          .prepare(`UPDATE borrowings SET book_title=?, start_date=?, end_date=?, method=?, status=? WHERE id=?`)
          .bind(
            String(body.book_title ?? existing.book_title),
            String(body.start_date ?? existing.start_date),
            String(body.end_date ?? existing.end_date),
            String(body.method ?? existing.method),
            newStatus,
            id
          )
          .run();
        const borrowing = await env.DB.prepare("SELECT * FROM borrowings WHERE id = ?").bind(id).first();
        return json({ borrowing });
      }

      if (method === "DELETE" && path.startsWith("/api/borrowings/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/borrowings/".length);
        const existing: any = await env.DB.prepare("SELECT * FROM borrowings WHERE id = ?").bind(id).first();
        if (existing && existing.status !== "returned") {
          await env.DB
            .prepare("UPDATE physical_books SET stock_available = stock_available + 1, updated_at = ? WHERE id = ?")
            .bind(nowIso(), existing.book_id)
            .run();
        }
        await env.DB.prepare("DELETE FROM borrowings WHERE id = ?").bind(id).run();
        return json({ ok: true });
      }

      // ---------- Buku fisik (admin CRUD stok & kuota) ----------
      if (method === "POST" && path === "/api/physical-books") {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const body = await readJson(request);
        const title = String(body.title || "").trim();
        if (!title) return error("Judul buku wajib diisi", 400);
        const total = Math.max(0, parseInt(String(body.stock_total ?? "0"), 10) || 0);
        const id = crypto.randomUUID();
        await env.DB
          .prepare(
            `INSERT INTO physical_books (id, title, author, category, location, cover_url, cover_key, stock_total, stock_available, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            id,
            title,
            String(body.author || ""),
            String(body.category || "umum"),
            String(body.location || ""),
            String(body.cover_url || ""),
            String(body.cover_key || ""),
            total,
            total,
            nowIso(),
            nowIso()
          )
          .run();
        const physical_book = await env.DB.prepare("SELECT * FROM physical_books WHERE id = ?").bind(id).first();
        return json({ physical_book }, 201);
      }

      if (method === "PUT" && path.startsWith("/api/physical-books/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/physical-books/".length);
        const existing: any = await env.DB.prepare("SELECT * FROM physical_books WHERE id = ?").bind(id).first();
        if (!existing) return error("Buku fisik tidak ditemukan", 404);
        const body = await readJson(request);
        const newTotal =
          body.stock_total !== undefined ? Math.max(0, parseInt(String(body.stock_total), 10) || 0) : existing.stock_total;
        const borrowed = Math.max(0, (Number(existing.stock_total) || 0) - (Number(existing.stock_available) || 0));
        const newAvailable = Math.max(0, newTotal - borrowed);
        await env.DB
          .prepare(
            `UPDATE physical_books SET title=?, author=?, category=?, location=?, cover_url=?, cover_key=?, stock_total=?, stock_available=?, updated_at=? WHERE id=?`
          )
          .bind(
            String(body.title ?? existing.title),
            String(body.author ?? existing.author ?? ""),
            String(body.category ?? existing.category ?? ""),
            String(body.location ?? existing.location ?? ""),
            String(body.cover_url ?? existing.cover_url ?? ""),
            String(body.cover_key ?? existing.cover_key ?? ""),
            newTotal,
            newAvailable,
            nowIso(),
            id
          )
          .run();
        const physical_book = await env.DB.prepare("SELECT * FROM physical_books WHERE id = ?").bind(id).first();
        return json({ physical_book });
      }

      if (method === "DELETE" && path.startsWith("/api/physical-books/")) {
        if (!isAdmin(authUser.email, env.ADMIN_EMAILS)) return error("Akses ditolak: bukan admin", 403);
        const id = path.slice("/api/physical-books/".length);
        await env.DB.prepare("DELETE FROM physical_books WHERE id = ?").bind(id).run();
        return json({ ok: true });
      }

      // ---------- Notifikasi peringatan jatuh tempo (H-10) ----------
      if (method === "GET" && path === "/api/notifications") {
        const { results } = await env.DB
          .prepare("SELECT * FROM borrowings WHERE user_id = ? AND status = 'active' ORDER BY end_date ASC")
          .bind(userId)
          .all();
        const now = Date.now();
        const notifications: any[] = [];
        for (const b of results as any[]) {
          const end = new Date(`${b.end_date}T23:59:59Z`).getTime();
          if (isNaN(end)) continue;
          const daysLeft = Math.ceil((end - now) / 86400000);
          if (daysLeft <= 10) {
            notifications.push({
              id: `notif-${b.id}`,
              borrowing_id: b.id,
              book_title: b.book_title,
              due_date: b.end_date,
              days_left: daysLeft,
              level: daysLeft < 0 ? "overdue" : "warning",
              message:
                daysLeft < 0
                  ? `Peminjaman "${b.book_title}" sudah melewati batas pengembalian (${b.end_date}).`
                  : `Peminjaman "${b.book_title}" jatuh tempo dalam ${daysLeft} hari (${b.end_date}). Segera kembalikan.`,
            });
          }
        }
        return json({ notifications });
      }

      return error("Route tidak ditemukan", 404);
    } catch (e: any) {
      console.error("Unhandled error:", e);
      return error(e?.message || "Internal server error", 500);
    }
  },
};
