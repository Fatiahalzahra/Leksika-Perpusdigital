import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Upload, Plus, Image as ImageIcon, Loader2, Trash2, BookOpen, LogOut, Edit3, X } from "lucide-react";
import { toast } from "sonner";
import { api, getCurrentUser, subscribeAuth, resolveFileUrl, type User as UserType } from "@/lib/api";

// DATA PEMETAAN SUB KATEGORI
const subCategoryMap: { [key: string]: string[] } = {
  "Fiksi": ["fiksi-sejarah", "fiksi-romance", "fiksi-aksi", "antologi cerpen", "fiksi-fantasi"],
  "Non-Fiksi": ["self-improvement", "psikologi"],
  "Komik": ["Manga", "Manhwa", "Komik Lokal"],
};

const Admin = () => {
  const [user, setUser] = useState<UserType | null>(getCurrentUser());
  const [emailField, setEmailField] = useState("");
  const [passField, setPassField] = useState("");

  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Fiksi");
  const [subCategory, setSubCategory] = useState("fiksi-sejarah");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  useEffect(() => {
    if (getCurrentUser()) fetchBooks();
    return subscribeAuth(() => setUser(getCurrentUser()));
  }, []);

  const fetchBooks = async () => {
    try {
      const data = await api.getBooks();
      setBooks(data);
    } catch (err: any) {
      toast.error("Gagal memuat katalog: " + (err?.message || ""));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.login({ email: emailField, password: passField });
      toast.success("Selamat Datang, Admin!");
      fetchBooks();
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
      const existing = editingId ? books.find((b) => b.id === editingId) : null;

      let pdfKey = existing?.pdf_key || undefined;
      let pdfUrl = existing?.pdf_url || undefined;
      let coverKey = existing?.cover_key || undefined;
      let coverUrl = existing?.cover_url || undefined;

      if (pdfFile) {
        const r = await api.uploadFile(pdfFile, "pdf");
        pdfKey = r.key;
        pdfUrl = r.url;
      }
      if (coverFile) {
        const r = await api.uploadFile(coverFile, "cover");
        coverKey = r.key;
        coverUrl = r.url;
      }

      if (editingId) {
        await api.updateBook(editingId, {
          title,
          author,
          description,
          category,
          sub_category: subCategory,
          pdf_key: pdfKey,
          pdf_url: pdfUrl,
          cover_key: coverKey,
          cover_url: coverUrl,
        });
        toast.success("Buku diperbarui!");
      } else {
        if (!pdfFile || !coverFile) throw new Error("File PDF & Cover wajib ada!");
        await api.createBook({
          title,
          author,
          description,
          category,
          sub_category: subCategory,
          pdf_key: pdfKey,
          pdf_url: pdfUrl,
          cover_key: coverKey,
          cover_url: coverUrl,
        });
        toast.success("Buku baru berhasil dipublikasikan!");
      }

      cancelEdit();
      fetchBooks();
    } catch (err: any) {
      toast.error("Gagal: " + (err?.message || ""));
    } finally {
      setUploading(false);
    }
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

  return (
    <div className="min-h-screen pt-28 pb-12 px-4 bg-[#0f172a] text-white">
      <div className="max-w-6xl mx-auto flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black">Control <span className="text-violet-400">Center</span></h1>
        <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-red-400 border border-red-400/20 rounded-xl font-bold hover:bg-red-400/10 transition-all">
          <LogOut size={18} /> Keluar
        </button>
      </div>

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

            <input type="text" placeholder="Judul Buku" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full p-3 bg-white/5 border border-white/10 rounded-xl outline-none text-white focus:border-violet-500/50" required />
            <input type="text" placeholder="Penulis" value={author} onChange={(e) => setAuthor(e.target.value)} className="w-full p-3 bg-white/5 border border-white/10 rounded-xl outline-none text-white focus:border-violet-500/50" required />
            <textarea placeholder="Sinopsis..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 bg-white/5 border border-white/10 rounded-xl outline-none h-24 text-white focus:border-violet-500/50" />

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-bold px-1">Kategori Utama</label>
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
              <label className="text-[10px] text-slate-400 uppercase font-bold px-1">Sub-Kategori (Genre)</label>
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

            <button type="submit" disabled={uploading} className="w-full py-4 bg-violet-600 hover:bg-violet-700 rounded-2xl font-bold flex justify-center transition-all shadow-lg shadow-violet-600/20">
              {uploading ? <Loader2 className="animate-spin" /> : editingId ? "Simpan Perubahan" : "Publikasikan"}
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
    </div>
  );
};

export default Admin;
