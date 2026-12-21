import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Upload, Plus, Image as ImageIcon, Loader2, Trash2, BookOpen, LogOut, Edit3, X,
  Library, Store, ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import {
  api, getCurrentUser, subscribeAuth, resolveFileUrl,
  type User as UserType, type Library as LibraryRow, type Bookstore, type Borrowing, type PhysicalBook,
} from "@/lib/api";

// DATA PEMETAAN SUB KATEGORI
const subCategoryMap: { [key: string]: string[] } = {
  "Fiksi": ["fiksi-sejarah", "fiksi-romance", "fiksi-aksi", "antologi cerpen", "fiksi-fantasi"],
  "Non-Fiksi": ["self-improvement", "psikologi"],
  "Komik": ["Manga", "Manhwa", "Komik Lokal"],
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function parseFacilities(raw: string): string[] {
  try {
    const arr = JSON.parse(raw || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
const inputCls =
  "w-full p-3 bg-white/5 border border-white/10 rounded-xl outline-none text-white focus:border-violet-500/50";
const labelCls = "text-[10px] text-slate-400 uppercase font-bold px-1";

/* ============================ TAB: BUKU ============================ */
const BooksTab = () => {
  const [books, setBooks] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Fiksi");
  const [subCategory, setSubCategory] = useState("fiksi-sejarah");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);

  const fetchBooks = async () => {
    try {
      setBooks(await api.getBooks());
    } catch (err: any) {
      toast.error("Gagal memuat katalog: " + (err?.message || ""));
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const startEdit = (book: any) => {
    setEditingId(book.id);
    setTitle(book.title);
    setAuthor(book.author);
    setDescription(book.description || "");
    setCategory(book.category || "Fiksi");
    setSubCategory(book.sub_category || subCategoryMap[book.category || "Fiksi"][0]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setDescription("");
    setPdfFile(null);
    setCoverFile(null);
    setCategory("Fiksi");
    setSubCategory("fiksi-sejarah");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus buku ini?")) return;
    try {
      await api.deleteBook(id);
      toast.success("Buku berhasil dihapus!");
      fetchBooks();
    } catch (err: any) {
      toast.error("Gagal hapus: " + (err?.message || ""));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      // Validasi lebih awal supaya file besar tidak ter-upload sia-sia
      if (!editingId && !pdfFile) throw new Error("File PDF wajib dipilih!");
      if (!editingId && !coverFile) throw new Error("Cover buku wajib dipilih!");

      const existing = editingId ? books.find((b) => b.id === editingId) : null;
      let pdfKey = existing?.pdf_key || undefined;
      let pdfUrl = existing?.pdf_url || undefined;
      let coverKey = existing?.cover_key || undefined;
      let coverUrl = existing?.cover_url || undefined;

      if (pdfFile) {
        setUploadPct(0);
        const r = await api.uploadFile(pdfFile, "pdf", (p) => setUploadPct(p));
        pdfKey = r.key;
        pdfUrl = r.url;
      }
      if (coverFile) {
        setUploadPct(null);
        const r = await api.uploadFile(coverFile, "cover");
        coverKey = r.key;
        coverUrl = r.url;
      }

      if (editingId) {
        await api.updateBook(editingId, {
          title, author, description, category, sub_category: subCategory,
          pdf_key: pdfKey, pdf_url: pdfUrl, cover_key: coverKey, cover_url: coverUrl,
        });
        toast.success("Buku diperbarui!");
      } else {
        if (!pdfFile || !coverFile) throw new Error("File PDF & Cover wajib ada!");
        await api.createBook({
          title, author, description, category, sub_category: subCategory,
          pdf_key: pdfKey, pdf_url: pdfUrl, cover_key: coverKey, cover_url: coverUrl,
        });
        toast.success("Buku baru berhasil dipublikasikan!");
      }

      cancelEdit();
      fetchBooks();
    } catch (err: any) {
      toast.error("Gagal: " + (err?.message || ""));
    } finally {
      setUploading(false);
      setUploadPct(null);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4">
        <form onSubmit={handleSubmit} className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4 sticky top-28">
          <div className="flex justify-between items-center">
            <p className="text-violet-400 font-bold flex items-center gap-2">
              {editingId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingId ? "Mode Edit" : "Tambah Koleksi"}
            </p>
            {editingId && <button type="button" onClick={cancelEdit} className="text-slate-400 hover:text-white"><X size={18} /></button>}
          </div>

          <input type="text" placeholder="Judul Buku" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} required />
          <input type="text" placeholder="Penulis" value={author} onChange={(e) => setAuthor(e.target.value)} className={inputCls} required />
          <textarea placeholder="Sinopsis..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 bg-white/5 border border-white/10 rounded-xl outline-none h-24 text-white focus:border-violet-500/50" />

          <div className="space-y-1">
            <label className={labelCls}>Kategori Utama</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubCategory(subCategoryMap[e.target.value][0]);
              }}
              className="w-full p-3 bg-[#1e293b] border border-white/10 rounded-xl text-white outline-none focus:border-violet-500"
            >
              {Object.keys(subCategoryMap).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className={labelCls}>Sub-Kategori (Genre)</label>
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className="w-full p-3 bg-[#1e293b] border border-white/10 rounded-xl text-white outline-none focus:border-violet-500"
            >
              {subCategoryMap[category].map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="p-4 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center cursor-pointer hover:border-violet-500/50 transition-colors">
              <Upload size={20} className="mb-1 text-slate-400" />
              <span className="text-[10px] truncate w-full text-center text-slate-300">{pdfFile ? pdfFile.name : "Upload PDF"}</span>
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} />
            </label>
            <label className="p-4 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center cursor-pointer hover:border-violet-500/50 transition-colors">
              <ImageIcon size={20} className="mb-1 text-slate-400" />
              <span className="text-[10px] truncate w-full text-center text-slate-300">{coverFile ? coverFile.name : "Upload Cover"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <button type="submit" disabled={uploading} className="w-full py-4 bg-violet-600 hover:bg-violet-700 rounded-2xl font-bold flex justify-center transition-all shadow-lg shadow-violet-600/20 disabled:opacity-60">
            {uploading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="animate-spin" />
                {uploadPct !== null ? `Mengupload PDF ${uploadPct}%` : "Memproses..."}
              </span>
            ) : editingId ? (
              "Simpan Perubahan"
            ) : (
              "Publikasikan"
            )}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 bg-white/5 rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10 flex justify-between">
          <h3 className="font-bold flex items-center gap-2"><BookOpen className="text-violet-400" /> Katalog ({books.length})</h3>
        </div>
        <div className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {books.map((b) => (
            <div key={b.id} className="flex items-center justify-between p-4 hover:bg-white/5 transition-all group">
              <div className="flex items-center gap-4">
                <img src={resolveFileUrl(b.cover_url)} className="w-12 h-16 rounded-lg object-cover bg-slate-800 shadow-md" alt={b.title} />
                <div>
                  <p className="font-bold text-slate-100">{b.title}</p>
                  <p className="text-xs text-slate-400 mb-2">{b.author}</p>
                  <div className="flex gap-2">
                    <span className="text-[9px] bg-violet-500/20 text-violet-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">{b.category}</span>
                    <span className="text-[9px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">{b.sub_category}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => startEdit(b)} className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors">
                  <Edit3 size={18} />
                </button>
                <button onClick={() => handleDelete(b.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {books.length === 0 && <div className="p-10 text-center text-slate-500">Belum ada koleksi buku.</div>}
        </div>
      </div>
    </div>
  );
};

/* ============================ TAB: PERPUSTAKAAN ============================ */
const LibrariesTab = () => {
  const [rows, setRows] = useState<LibraryRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [hours, setHours] = useState("");
  const [cost, setCost] = useState("Gratis");
  const [facilities, setFacilities] = useState("Wi-Fi, Silent Room, Kafe, Reservasi Online");
  const [mapsUrl, setMapsUrl] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setRows(await api.getLibraries());
    } catch (err: any) {
      toast.error("Gagal memuat perpustakaan: " + (err?.message || ""));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditingId(null);
    setName("");
    setCity("");
    setAddress("");
    setHours("");
    setCost("Gratis");
    setFacilities("Wi-Fi, Silent Room, Kafe, Reservasi Online");
    setMapsUrl("");
    setPhotoFile(null);
  };

  const startEdit = (l: LibraryRow) => {
    setEditingId(l.id);
    setName(l.name);
    setCity(l.city || "");
    setAddress(l.address || "");
    setHours(l.hours || "");
    setCost(l.cost || "Gratis");
    setFacilities(parseFacilities(l.facilities).join(", "));
    setMapsUrl(l.maps_url || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let photoKey: string | undefined;
      let photoUrl: string | undefined;
      if (photoFile) {
        const r = await api.uploadFile(photoFile, "photo");
        photoKey = r.key;
        photoUrl = r.url;
      }
      const payload: any = {
        name,
        city,
        address,
        hours,
        cost,
        facilities: facilities.split(",").map((s) => s.trim()).filter(Boolean),
        maps_url: mapsUrl,
      };
      if (photoKey) {
        payload.photo_key = photoKey;
        payload.photo_url = photoUrl;
      }
      if (editingId) {
        await api.updateLibrary(editingId, payload);
        toast.success("Perpustakaan diperbarui!");
      } else {
        await api.createLibrary(payload);
        toast.success("Perpustakaan ditambahkan!");
      }
      reset();
      load();
    } catch (err: any) {
      toast.error("Gagal: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Yakin ingin menghapus perpustakaan ini?")) return;
    try {
      await api.deleteLibrary(id);
      toast.success("Perpustakaan dihapus!");
      load();
    } catch (err: any) {
      toast.error("Gagal hapus: " + (err?.message || ""));
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4">
        <form onSubmit={submit} className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4 sticky top-28">
          <div className="flex justify-between items-center">
            <p className="text-violet-400 font-bold flex items-center gap-2">
              {editingId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingId ? "Edit Perpustakaan" : "Tambah Perpustakaan"}
            </p>
            {editingId && <button type="button" onClick={reset} className="text-slate-400 hover:text-white"><X size={18} /></button>}
          </div>

          <input type="text" placeholder="Nama Perpustakaan" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} required />
          <input type="text" placeholder="Kota (mis. Jakarta Pusat, Bandung)" value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Alamat" value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Jam Buka (mis. Senin–Jumat, 08.00–16.00)" value={hours} onChange={(e) => setHours(e.target.value)} className={inputCls} />

          <div className="space-y-1">
            <label className={labelCls}>Biaya</label>
            <select value={cost} onChange={(e) => setCost(e.target.value)} className="w-full p-3 bg-[#1e293b] border border-white/10 rounded-xl text-white outline-none focus:border-violet-500">
              <option value="Gratis">Gratis</option>
              <option value="Berbayar">Berbayar</option>
            </select>
          </div>

          <input type="text" placeholder="Fasilitas (pisahkan koma)" value={facilities} onChange={(e) => setFacilities(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Link Google Maps (opsional)" value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} className={inputCls} />

          <label className="p-4 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center cursor-pointer hover:border-violet-500/50 transition-colors">
            <ImageIcon size={20} className="mb-1 text-slate-400" />
            <span className="text-[10px] truncate w-full text-center text-slate-300">
              {photoFile ? photoFile.name : editingId ? "Ganti Foto (opsional)" : "Upload Foto Perpustakaan"}
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
          </label>

          <button type="submit" disabled={saving} className="w-full py-4 bg-violet-600 hover:bg-violet-700 rounded-2xl font-bold flex justify-center transition-all shadow-lg shadow-violet-600/20">
            {saving ? <Loader2 className="animate-spin" /> : editingId ? "Simpan Perubahan" : "Tambahkan"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 bg-white/5 rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10 flex justify-between">
          <h3 className="font-bold flex items-center gap-2"><Library className="text-violet-400" /> Perpustakaan ({rows.length})</h3>
        </div>
        <div className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {rows.map((l) => (
            <div key={l.id} className="flex items-center justify-between p-4 hover:bg-white/5 transition-all group">
              <div className="flex items-center gap-4">
                {l.photo_url ? (
                  <img src={resolveFileUrl(l.photo_url)} className="w-16 h-10 rounded-lg object-cover bg-slate-800 shadow-md" alt={l.name} />
                ) : (
                  <div className="w-16 h-10 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-300/60"><Library size={18} /></div>
                )}
                <div>
                  <p className="font-bold text-slate-100">{l.name}</p>
                  <p className="text-xs text-slate-400">{l.city} · {l.hours}</p>
                  <div className="flex gap-2 mt-1">
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${l.cost === "Gratis" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>{l.cost}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => startEdit(l)} className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors">
                  <Edit3 size={18} />
                </button>
                <button onClick={() => remove(l.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {rows.length === 0 && <div className="p-10 text-center text-slate-500">Belum ada perpustakaan.</div>}
        </div>
      </div>
    </div>
  );
};

/* ============================ TAB: TOKO BUKU ============================ */
const BookstoresTab = () => {
  const [rows, setRows] = useState<Bookstore[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("baru");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [hours, setHours] = useState("");
  const [description, setDescription] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setRows(await api.getBookstores());
    } catch (err: any) {
      toast.error("Gagal memuat toko buku: " + (err?.message || ""));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditingId(null);
    setName("");
    setType("baru");
    setCity("");
    setAddress("");
    setHours("");
    setDescription("");
    setMapsUrl("");
    setPhotoFile(null);
  };

  const startEdit = (s: Bookstore) => {
    setEditingId(s.id);
    setName(s.name);
    setType(s.type || "baru");
    setCity(s.city || "");
    setAddress(s.address || "");
    setHours(s.hours || "");
    setDescription(s.description || "");
    setMapsUrl(s.maps_url || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let photoKey: string | undefined;
      let photoUrl: string | undefined;
      if (photoFile) {
        const r = await api.uploadFile(photoFile, "photo");
        photoKey = r.key;
        photoUrl = r.url;
      }
      const payload: any = { name, type, city, address, hours, description, maps_url: mapsUrl };
      if (photoKey) {
        payload.photo_key = photoKey;
        payload.photo_url = photoUrl;
      }
      if (editingId) {
        await api.updateBookstore(editingId, payload);
        toast.success("Toko buku diperbarui!");
      } else {
        await api.createBookstore(payload);
        toast.success("Toko buku ditambahkan!");
      }
      reset();
      load();
    } catch (err: any) {
      toast.error("Gagal: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Yakin ingin menghapus toko buku ini?")) return;
    try {
      await api.deleteBookstore(id);
      toast.success("Toko buku dihapus!");
      load();
    } catch (err: any) {
      toast.error("Gagal hapus: " + (err?.message || ""));
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4">
        <form onSubmit={submit} className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4 sticky top-28">
          <div className="flex justify-between items-center">
            <p className="text-violet-400 font-bold flex items-center gap-2">
              {editingId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingId ? "Edit Toko Buku" : "Tambah Toko Buku"}
            </p>
            {editingId && <button type="button" onClick={reset} className="text-slate-400 hover:text-white"><X size={18} /></button>}
          </div>

          <input type="text" placeholder="Nama Toko Buku" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} required />

          <div className="space-y-1">
            <label className={labelCls}>Jenis</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full p-3 bg-[#1e293b] border border-white/10 rounded-xl text-white outline-none focus:border-violet-500">
              <option value="baru">Buku Baru</option>
              <option value="bekas">Buku Bekas</option>
            </select>
          </div>

          <input type="text" placeholder="Kota (mis. Jakarta Pusat, Bandung)" value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Alamat" value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Jam Buka" value={hours} onChange={(e) => setHours(e.target.value)} className={inputCls} />
          <textarea placeholder="Deskripsi singkat..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 bg-white/5 border border-white/10 rounded-xl outline-none h-20 text-white focus:border-violet-500/50" />
          <input type="text" placeholder="Link Google Maps (opsional)" value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} className={inputCls} />

          <label className="p-4 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center cursor-pointer hover:border-violet-500/50 transition-colors">
            <ImageIcon size={20} className="mb-1 text-slate-400" />
            <span className="text-[10px] truncate w-full text-center text-slate-300">
              {photoFile ? photoFile.name : editingId ? "Ganti Foto (opsional)" : "Upload Foto Toko"}
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
          </label>

          <button type="submit" disabled={saving} className="w-full py-4 bg-violet-600 hover:bg-violet-700 rounded-2xl font-bold flex justify-center transition-all shadow-lg shadow-violet-600/20">
            {saving ? <Loader2 className="animate-spin" /> : editingId ? "Simpan Perubahan" : "Tambahkan"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 bg-white/5 rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10 flex justify-between">
          <h3 className="font-bold flex items-center gap-2"><Store className="text-violet-400" /> Toko Buku ({rows.length})</h3>
        </div>
        <div className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {rows.map((s) => (
            <div key={s.id} className="flex items-center justify-between p-4 hover:bg-white/5 transition-all group">
              <div className="flex items-center gap-4">
                {s.photo_url ? (
                  <img src={resolveFileUrl(s.photo_url)} className="w-16 h-10 rounded-lg object-cover bg-slate-800 shadow-md" alt={s.name} />
                ) : (
                  <div className="w-16 h-10 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-300/60"><Store size={18} /></div>
                )}
                <div>
                  <p className="font-bold text-slate-100">{s.name}</p>
                  <p className="text-xs text-slate-400">{s.city} · {s.hours}</p>
                  <div className="flex gap-2 mt-1">
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${s.type === "bekas" ? "bg-amber-500/20 text-amber-300" : "bg-violet-500/25 text-violet-200"}`}>
                      {s.type === "bekas" ? "Buku Bekas" : "Buku Baru"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => startEdit(s)} className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors">
                  <Edit3 size={18} />
                </button>
                <button onClick={() => remove(s.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {rows.length === 0 && <div className="p-10 text-center text-slate-500">Belum ada toko buku.</div>}
        </div>
      </div>
    </div>
  );
};

/* ============================ TAB: PEMINJAMAN ============================ */
const BorrowingsListTab = () => {
  const [rows, setRows] = useState<Borrowing[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [bookId, setBookId] = useState("");
  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(addDays(todayStr(), 7));
  const [method, setMethod] = useState("pickup");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [b, bo] = await Promise.all([api.getBorrowings(), api.getPhysicalBooks()]);
      setRows(b);
      setBooks(bo);
      if (bo.length) setBookId((prev) => prev || bo[0].id);
    } catch (err: any) {
      toast.error("Gagal memuat peminjaman: " + (err?.message || ""));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookId) return toast.error("Pilih buku terlebih dahulu.");
    setSaving(true);
    try {
      await api.createBorrowing({ book_id: bookId, start_date: startDate, end_date: endDate, method });
      toast.success("Peminjaman ditambahkan!");
      const t = todayStr();
      setStartDate(t);
      setEndDate(addDays(t, 7));
      load();
    } catch (err: any) {
      toast.error("Gagal: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (b: Borrowing) => {
    try {
      await api.updateBorrowing(b.id, { status: b.status === "returned" ? "active" : "returned" });
      load();
    } catch (err: any) {
      toast.error("Gagal ubah status: " + (err?.message || ""));
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Yakin ingin menghapus data peminjaman ini?")) return;
    try {
      await api.deleteBorrowing(id);
      toast.success("Peminjaman dihapus!");
      load();
    } catch (err: any) {
      toast.error("Gagal hapus: " + (err?.message || ""));
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4">
        <form onSubmit={submit} className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4 sticky top-28">
          <p className="text-violet-400 font-bold flex items-center gap-2"><Plus size={18} /> Tambah Peminjaman</p>

          <div className="space-y-1">
            <label className={labelCls}>Buku</label>
            <select value={bookId} onChange={(e) => setBookId(e.target.value)} className="w-full p-3 bg-[#1e293b] border border-white/10 rounded-xl text-white outline-none focus:border-violet-500">
              {books.map((b) => (
                <option key={b.id} value={b.id}>{b.title}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Tanggal Mulai</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full mt-1 p-3 bg-white/5 border border-white/10 rounded-xl outline-none text-white" style={{ colorScheme: "dark" }} />
            </div>
            <div>
              <label className={labelCls}>Tanggal Akhir</label>
              <input type="date" value={endDate} min={startDate ? addDays(startDate, 1) : undefined} max={startDate ? addDays(startDate, 30) : undefined} onChange={(e) => setEndDate(e.target.value)} className="w-full mt-1 p-3 bg-white/5 border border-white/10 rounded-xl outline-none text-white" style={{ colorScheme: "dark" }} />
            </div>
          </div>

          <div className="space-y-1">
            <label className={labelCls}>Metode Ambil</label>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full p-3 bg-[#1e293b] border border-white/10 rounded-xl text-white outline-none focus:border-violet-500">
              <option value="pickup">Pick-up di lokasi</option>
              <option value="kurir">Kurir</option>
            </select>
          </div>

          <button type="submit" disabled={saving} className="w-full py-4 bg-violet-600 hover:bg-violet-700 rounded-2xl font-bold flex justify-center transition-all shadow-lg shadow-violet-600/20">
            {saving ? <Loader2 className="animate-spin" /> : "Tambahkan"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 bg-white/5 rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10 flex justify-between">
          <h3 className="font-bold flex items-center gap-2"><ClipboardList className="text-violet-400" /> Peminjaman ({rows.length})</h3>
        </div>
        <div className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {rows.map((b) => {
            const returned = b.status === "returned";
            return (
              <div key={b.id} className="flex items-center justify-between gap-4 p-4 hover:bg-white/5 transition-all group">
                <div className="min-w-0">
                  <p className="font-bold text-slate-100 truncate">{b.book_title || "(tanpa judul)"}</p>
                  <p className="text-xs text-slate-400">
                    {b.code ? `${b.code} · ` : ""}{b.start_date} → {b.end_date} · {b.method === "kurir" ? "Kurir" : "Pick-up"}
                  </p>
                  <span className={`inline-block mt-1 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${returned ? "bg-emerald-500/20 text-emerald-300" : "bg-violet-500/25 text-violet-200"}`}>
                    {returned ? "Dikembalikan" : "Aktif"}
                  </span>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => toggleStatus(b)} className="px-3 py-1.5 text-xs font-semibold text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg transition-colors">
                    {returned ? "Aktifkan" : "Tandai Kembali"}
                  </button>
                  <button onClick={() => remove(b.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
          {rows.length === 0 && <div className="p-10 text-center text-slate-500">Belum ada data peminjaman.</div>}
        </div>
      </div>
    </div>
  );
};

/* ============================ TAB: STOK BUKU FISIK ============================ */
const PhysicalBooksTab = () => {
  const [rows, setRows] = useState<PhysicalBook[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [stockTotal, setStockTotal] = useState("1");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setRows(await api.getPhysicalBooks());
    } catch (err: any) {
      toast.error("Gagal memuat buku fisik: " + (err?.message || ""));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setCategory("");
    setLocation("");
    setStockTotal("1");
    setCoverFile(null);
  };

  const startEdit = (p: PhysicalBook) => {
    setEditingId(p.id);
    setTitle(p.title);
    setAuthor(p.author || "");
    setCategory(p.category || "");
    setLocation(p.location || "");
    setStockTotal(String(p.stock_total ?? 0));
    setCoverFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let coverKey: string | undefined;
      let coverUrl: string | undefined;
      if (coverFile) {
        const r = await api.uploadFile(coverFile, "photo");
        coverKey = r.key;
        coverUrl = r.url;
      }
      const payload: any = {
        title,
        author,
        category,
        location,
        stock_total: Math.max(0, parseInt(stockTotal || "0", 10) || 0),
      };
      if (coverKey) {
        payload.cover_key = coverKey;
        payload.cover_url = coverUrl;
      }
      if (editingId) {
        await api.updatePhysicalBook(editingId, payload);
        toast.success("Buku fisik diperbarui!");
      } else {
        await api.createPhysicalBook(payload);
        toast.success("Buku fisik ditambahkan!");
      }
      reset();
      load();
    } catch (err: any) {
      toast.error("Gagal: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Yakin ingin menghapus buku fisik ini?")) return;
    try {
      await api.deletePhysicalBook(id);
      toast.success("Buku fisik dihapus!");
      load();
    } catch (err: any) {
      toast.error("Gagal hapus: " + (err?.message || ""));
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4">
        <form onSubmit={submit} className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4 sticky top-28">
          <div className="flex justify-between items-center">
            <p className="text-violet-400 font-bold flex items-center gap-2">
              {editingId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingId ? "Edit Buku Fisik" : "Tambah Buku Fisik"}
            </p>
            {editingId && <button type="button" onClick={reset} className="text-slate-400 hover:text-white"><X size={18} /></button>}
          </div>

          <input type="text" placeholder="Judul Buku" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} required />
          <input type="text" placeholder="Penulis" value={author} onChange={(e) => setAuthor(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Kategori" value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} />
          <input type="text" placeholder="Lokasi rak / cabang" value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />

          <div className="space-y-1">
            <label className={labelCls}>Total Kuota (eksemplar tersedia)</label>
            <input
              type="number"
              min={0}
              value={stockTotal}
              onChange={(e) => setStockTotal(e.target.value)}
              className={inputCls}
              required
            />
          </div>

          <label className="p-4 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center cursor-pointer hover:border-violet-500/50 transition-colors">
            <ImageIcon size={20} className="mb-1 text-slate-400" />
            <span className="text-[10px] truncate w-full text-center text-slate-300">
              {coverFile ? coverFile.name : editingId ? "Ganti Cover (opsional)" : "Upload Cover"}
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
          </label>

          <button type="submit" disabled={saving} className="w-full py-4 bg-violet-600 hover:bg-violet-700 rounded-2xl font-bold flex justify-center transition-all shadow-lg shadow-violet-600/20">
            {saving ? <Loader2 className="animate-spin" /> : editingId ? "Simpan Perubahan" : "Tambahkan"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 bg-white/5 rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-6 border-b border-white/10 flex justify-between">
          <h3 className="font-bold flex items-center gap-2"><BookOpen className="text-violet-400" /> Stok Buku Fisik ({rows.length})</h3>
        </div>
        <div className="divide-y divide-white/5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {rows.map((p) => {
            const available = Number(p.stock_available) || 0;
            const total = Number(p.stock_total) || 0;
            return (
              <div key={p.id} className="flex items-center justify-between gap-4 p-4 hover:bg-white/5 transition-all group">
                <div className="flex items-center gap-4 min-w-0">
                  {p.cover_url ? (
                    <img src={resolveFileUrl(p.cover_url)} className="w-12 h-16 rounded-lg object-cover bg-slate-800 shadow-md shrink-0" alt={p.title} />
                  ) : (
                    <div className="w-12 h-16 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-300/60 shrink-0"><BookOpen size={18} /></div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-slate-100 truncate">{p.title}</p>
                    <p className="text-xs text-slate-400 truncate">{p.author} · {p.location}</p>
                    <span className={`inline-block mt-1 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${available > 0 ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-500/20 text-slate-300"}`}>
                      {available > 0 ? `Tersedia ${available} / ${total} eks` : "Stok Habis"}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => startEdit(p)} className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors">
                    <Edit3 size={18} />
                  </button>
                  <button onClick={() => remove(p.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            );
          })}
          {rows.length === 0 && <div className="p-10 text-center text-slate-500">Belum ada buku fisik.</div>}
        </div>
      </div>
    </div>
  );
};

/* ============================ TAB: PEMINJAMAN (wrapper) ============================ */
const PeminjamanTab = () => {
  const [sub, setSub] = useState<"stok" | "daftar">("stok");
  const btnCls = (active: boolean) =>
    `px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
      active ? "bg-violet-600 border-violet-500 text-white" : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setSub("stok")} className={btnCls(sub === "stok")}>
          Stok Buku Fisik
        </button>
        <button type="button" onClick={() => setSub("daftar")} className={btnCls(sub === "daftar")}>
          Daftar Peminjaman
        </button>
      </div>
      {sub === "stok" ? <PhysicalBooksTab /> : <BorrowingsListTab />}
    </div>
  );
};

/* ============================ ADMIN SHELL ============================ */
const Admin = () => {
  const [user, setUser] = useState<UserType | null>(getCurrentUser());
  const [emailField, setEmailField] = useState("");
  const [passField, setPassField] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"books" | "libraries" | "bookstores" | "borrowings">("books");

  useEffect(() => {
    return subscribeAuth(() => setUser(getCurrentUser()));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.login({ email: emailField, password: passField });
      toast.success("Selamat Datang, Admin!");
    } catch (err: any) {
      toast.error("Gagal Login: " + (err?.message || ""));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f172a] p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 w-full max-w-md bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
          <h2 className="text-2xl font-bold text-white text-center mb-6">Admin Login</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="email" placeholder="Email" value={emailField} onChange={(e) => setEmailField(e.target.value)} className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white outline-none" required />
            <input type="password" placeholder="Password" value={passField} onChange={(e) => setPassField(e.target.value)} className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white outline-none" required />
            <button type="submit" disabled={loading} className="w-full py-4 rounded-xl bg-violet-600 text-white font-bold transition-all hover:bg-violet-500">
              {loading ? "Loading..." : "Masuk Sekarang"}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  const tabs: { id: typeof tab; label: string; icon: any }[] = [
    { id: "books", label: "Buku", icon: BookOpen },
    { id: "libraries", label: "Perpustakaan", icon: Library },
    { id: "bookstores", label: "Toko Buku", icon: Store },
    { id: "borrowings", label: "Peminjaman", icon: ClipboardList },
  ];

  return (
    <div className="min-h-screen pt-28 pb-12 px-4 bg-[#0f172a] text-white">
      <div className="max-w-[1500px] mx-auto flex justify-between items-center mb-6">
        <h1 className="text-3xl font-black">Control <span className="text-violet-400">Center</span></h1>
        <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-red-400 border border-red-400/20 rounded-xl font-bold hover:bg-red-400/10 transition-all">
          <LogOut size={18} /> Keluar
        </button>
      </div>

      <div className="max-w-[1500px] mx-auto flex flex-wrap gap-2 mb-8">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border ${
                active
                  ? "bg-violet-600 border-violet-500 text-white shadow-lg shadow-violet-600/20"
                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="max-w-[1500px] mx-auto">
        {tab === "books" && <BooksTab />}
        {tab === "libraries" && <LibrariesTab />}
        {tab === "bookstores" && <BookstoresTab />}
        {tab === "borrowings" && <PeminjamanTab />}
      </div>
    </div>
  );
};

export default Admin;
