import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, X, Store, Truck, Calendar, CheckCircle2, BookOpen, Loader2, Info } from "lucide-react";
import { api, resolveFileUrl } from "@/lib/api";
import { toast } from "sonner";

interface PhysicalBook {
  id: string;
  title: string;
  author: string;
  cover: string;
  category: string;
  location: string;
  stock: number;
  total: number;
}

const LOCATIONS = [
  "Rak A-3 · Perpustakaan Pusat",
  "Rak B-1 · Perpustakaan Pusat",
  "Rak C-2 · Cabang Selatan",
  "Rak D-4 · Cabang Timur",
];

const FALLBACK_BOOKS: PhysicalBook[] = [
  { id: "f1", title: "Pilar Terakhir", author: "Faaz Elmiya", cover: "", category: "fiksi-aksi", location: LOCATIONS[0], stock: 3, total: 3 },
  { id: "f2", title: "Philosophia", author: "Tidak diketahui", cover: "", category: "fiksi-sejarah", location: LOCATIONS[1], stock: 2, total: 2 },
  { id: "f3", title: "Lust", author: "Manishmanisha", cover: "", category: "fiksi-sejarah", location: LOCATIONS[2], stock: 0, total: 2 },
  { id: "f4", title: "Egosentris", author: "Syahid Muhammad", cover: "", category: "fiksi-sejarah", location: LOCATIONS[3], stock: 1, total: 2 },
  { id: "f5", title: "You've Reached Sam", author: "Dustin Thao", cover: "", category: "fiksi-romance", location: LOCATIONS[0], stock: 4, total: 4 },
  { id: "f6", title: "Filosofi Teras", author: "Henry Manampiring", cover: "", category: "psikologi", location: LOCATIONS[1], stock: 0, total: 3 },
];

const MAX_DAYS = 30;

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(start: string, end: string) {
  return Math.round((new Date(end + "T00:00:00Z").getTime() - new Date(start + "T00:00:00Z").getTime()) / 86400000);
}
function fmtDate(iso: string) {
  if (!iso) return "-";
  const d = new Date(iso + (iso.length <= 10 ? "T00:00:00Z" : ""));
  return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function QrPlaceholder({ value, className = "" }: { value: string; className?: string }) {
  const size = 21;
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cells: any[] = [];
  const isFinder = (x: number, y: number) => {
    if (x < 7 && y < 7) return true;
    if (x >= size - 7 && y < 7) return true;
    if (x < 7 && y >= size - 7) return true;
    return false;
  };
  const finderOn = (x: number, y: number) => {
    const lx = x >= size - 7 ? x - (size - 7) : x;
    const ly = y >= size - 7 ? y - (size - 7) : y;
    return lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const on = isFinder(x, y) ? finderOn(x, y) : ((h >> ((x * 7 + y * 13) % 23)) & 1) === 1;
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />);
    }
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} shapeRendering="crispEdges">
      {cells}
    </svg>
  );
}

const PinjamFisik = () => {
  const [books, setBooks] = useState<PhysicalBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Semua");
  const [status, setStatus] = useState<"Semua" | "Tersedia" | "Dipinjam">("Semua");

  const [selected, setSelected] = useState<PhysicalBook | null>(null);
  const [method, setMethod] = useState<"pickup" | "kurir">("pickup");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<{
    code: string;
    start: string;
    due: string;
    days: number;
    book: PhysicalBook;
    method: "pickup" | "kurir";
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await api.getPhysicalBooks();
        const mapped: PhysicalBook[] = data.map((p) => ({
          id: p.id,
          title: p.title,
          author: p.author || "Tidak diketahui",
          cover: resolveFileUrl(p.cover_url),
          category: p.category || "umum",
          location: p.location || "-",
          stock: Number(p.stock_available) || 0,
          total: Number(p.stock_total) || 0,
        }));
        setBooks(mapped.length ? mapped : FALLBACK_BOOKS);
      } catch {
        setBooks(FALLBACK_BOOKS);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(books.map((b) => b.category).filter(Boolean));
    return ["Semua", ...Array.from(set)];
  }, [books]);

  const filtered = useMemo(() => {
    return books.filter((b) => {
      const okCat = category === "Semua" || b.category === category;
      const okStatus = status === "Semua" ? true : status === "Tersedia" ? b.stock > 0 : b.stock === 0;
      return okCat && okStatus;
    });
  }, [books, category, status]);

  const openModal = (book: PhysicalBook) => {
    setSelected(book);
    setMethod("pickup");
    setTicket(null);
    const t = todayStr();
    setStartDate(t);
    setEndDate(addDays(t, 7));
  };

  const onStartChange = (v: string) => {
    setStartDate(v);
    if (!v) return;
    const maxEnd = addDays(v, MAX_DAYS);
    if (!endDate || endDate <= v || endDate > maxEnd) setEndDate(addDays(v, 7));
  };

  const submit = async () => {
    if (!selected) return;
    if (!startDate || !endDate) {
      toast.error("Isi tanggal mulai dan tanggal akhir.");
      return;
    }
    if (endDate <= startDate) {
      toast.error("Tanggal akhir harus setelah tanggal mulai.");
      return;
    }
    const days = daysBetween(startDate, endDate);
    if (days > MAX_DAYS) {
      toast.error(`Maksimal peminjaman ${MAX_DAYS} hari.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createBorrowing({
        book_id: selected.id,
        start_date: startDate,
        end_date: endDate,
        method,
        book_title: selected.title,
      });
      setTicket({
        code: res.code,
        start: fmtDate(res.start_date || startDate),
        due: fmtDate(res.end_date || endDate),
        days,
        book: selected,
        method,
      });
      setBooks((prev) =>
        prev.map((b) => (b.id === selected.id ? { ...b, stock: Math.max(0, b.stock - 1) } : b))
      );
      toast.success("Peminjaman berhasil dibuat!");
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat peminjaman.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-background">
      <div className="container mx-auto px-4 space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Pinjam <span className="gradient-text">Buku Fisik</span>
          </h1>
          <p className="text-muted-foreground font-body text-sm mt-1">
            Etalase peminjaman buku fisik — cek stok real-time, pilih tanggal pinjam (maks. {MAX_DAYS} hari), dan dapatkan tiket digital.
          </p>
        </motion.div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-medium transition-all border whitespace-nowrap ${
                  category === c
                    ? "bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white border-violet-400 shadow-lg shadow-violet-500/20"
                    : "bg-[#18122b]/60 text-muted-foreground border-white/5 hover:border-white/15"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(["Semua", "Tersedia", "Dipinjam"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                  status === s
                    ? "bg-violet-600/30 text-violet-200 border-violet-500/50"
                    : "bg-[#18122b]/60 text-muted-foreground border-white/5 hover:border-white/15"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-9 h-9 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
            <p className="text-muted-foreground italic">Tidak ada buku fisik yang cocok.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
            {filtered.map((book, i) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="rounded-2xl bg-[#18122b]/80 border border-white/10 backdrop-blur-xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-gradient-to-br from-violet-900/40 to-slate-900 overflow-hidden">
                  {book.cover ? (
                    <img
                      src={book.cover}
                      alt={book.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-violet-300/50">
                      <BookOpen className="w-10 h-10" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        book.stock > 0
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-500/20 text-slate-300 border border-slate-500/30"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${book.stock > 0 ? "bg-emerald-400" : "bg-slate-400"}`} />
                      {book.stock > 0 ? `Tersedia • ${book.stock}${book.total ? ` dari ${book.total}` : ""} eks` : "Stok Habis"}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex flex-col flex-grow gap-2">
                  <h3 className="font-bold text-foreground text-sm leading-snug line-clamp-2">{book.title}</h3>
                  <p className="text-xs text-muted-foreground">oleh {book.author}</p>
                  <div className="flex items-center gap-1.5 text-[11px] text-violet-300/80 mt-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{book.location}</span>
                  </div>
                  <div className="mt-auto pt-3">
                    <button
                      onClick={() => openModal(book)}
                      disabled={book.stock === 0}
                      className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        book.stock > 0
                          ? "bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white hover:opacity-90 shadow-lg shadow-violet-600/20"
                          : "bg-white/5 text-muted-foreground cursor-not-allowed"
                      }`}
                    >
                      {book.stock > 0 ? "Pinjam Sekarang" : "Stok Habis"}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#18122b] border border-white/10 rounded-2xl p-6 relative max-h-[90vh] overflow-y-auto"
            >
              <button onClick={() => setSelected(null)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>

              {!ticket ? (
                <>
                  <h2 className="text-xl font-heading font-bold text-foreground mb-1">Konfirmasi Peminjaman</h2>
                  <p className="text-xs text-muted-foreground mb-5">Pilih metode ambil dan rentang tanggal pinjam.</p>

                  <div className="flex gap-4 items-center bg-white/5 rounded-xl p-3 mb-5 border border-white/10">
                    <div className="w-12 h-16 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                      {selected.cover && <img src={selected.cover} alt={selected.title} className="w-full h-full object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-foreground truncate">{selected.title}</p>
                      <p className="text-xs text-muted-foreground truncate">oleh {selected.author}</p>
                      <p className="text-[11px] text-violet-300/80 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {selected.location}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Metode Ambil</p>
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <button
                      onClick={() => setMethod("pickup")}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border transition-all ${
                        method === "pickup"
                          ? "bg-violet-600/25 border-violet-500/60 text-violet-100"
                          : "bg-white/5 border-white/10 text-muted-foreground hover:border-white/20"
                      }`}
                    >
                      <Store className="w-4 h-4" /> Pick-up
                    </button>
                    <button
                      onClick={() => setMethod("kurir")}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border transition-all ${
                        method === "kurir"
                          ? "bg-violet-600/25 border-violet-500/60 text-violet-100"
                          : "bg-white/5 border-white/10 text-muted-foreground hover:border-white/20"
                      }`}
                    >
                      <Truck className="w-4 h-4" /> Kurir
                    </button>
                  </div>

                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Tanggal Peminjaman</p>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <div>
                      <label className="text-[11px] text-muted-foreground">Tanggal Mulai</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => onStartChange(e.target.value)}
                        className="w-full mt-1 p-2.5 rounded-xl bg-white/5 border border-white/10 text-foreground text-sm outline-none focus:border-violet-500/60"
                        style={{ colorScheme: "dark" }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">Tanggal Akhir</label>
                      <input
                        type="date"
                        value={endDate}
                        min={startDate ? addDays(startDate, 1) : undefined}
                        max={startDate ? addDays(startDate, MAX_DAYS) : undefined}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full mt-1 p-2.5 rounded-xl bg-white/5 border border-white/10 text-foreground text-sm outline-none focus:border-violet-500/60"
                        style={{ colorScheme: "dark" }}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground mb-5 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-violet-300" />
                    Maksimal peminjaman {MAX_DAYS} hari
                    {startDate && endDate && endDate > startDate ? ` · durasi ${daysBetween(startDate, endDate)} hari` : ""}
                  </p>

                  <button
                    onClick={submit}
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white font-bold hover:opacity-90 transition-opacity shadow-lg shadow-violet-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Konfirmasi Peminjaman"}
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-emerald-400 mb-4">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-semibold">Peminjaman berhasil</span>
                  </div>
                  <h2 className="text-xl font-heading font-bold text-foreground mb-4">Tiket Pinjam Digital</h2>

                  <div className="bg-white rounded-2xl p-5 flex flex-col items-center text-slate-900">
                    <QrPlaceholder value={ticket.code} className="w-44 h-44" />
                    <p className="mt-3 font-mono font-bold tracking-widest text-lg">{ticket.code}</p>
                  </div>

                  <div className="mt-5 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Buku</span>
                      <span className="font-semibold text-foreground text-right">{ticket.book.title}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Metode</span>
                      <span className="font-semibold text-foreground">{ticket.method === "pickup" ? "Pick-up di lokasi" : "Kurir"}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Tanggal mulai</span>
                      <span className="font-semibold text-foreground text-right">{ticket.start}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Durasi</span>
                      <span className="font-semibold text-foreground">{ticket.days} hari</span>
                    </div>
                    <div className="flex justify-between gap-4 bg-violet-500/10 border border-violet-500/20 rounded-xl px-3 py-2">
                      <span className="text-violet-300 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" /> Jatuh tempo
                      </span>
                      <span className="font-bold text-violet-100 text-right">{ticket.due}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground mt-4">
                    Tunjukkan tiket ini saat mengambil buku. QR di atas adalah placeholder.
                  </p>

                  <button
                    onClick={() => setSelected(null)}
                    className="w-full mt-5 py-3 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    Selesai
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PinjamFisik;
