import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, X, Save, Book as BookIcon, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { api, isLoggedIn, resolveFileUrl, type Progress } from "@/lib/api";

import { Worker, Viewer } from "@react-pdf-viewer/core";
import "@react-pdf-viewer/core/lib/styles/index.css";

const Reader = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [book, setBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [isReading, setIsReading] = useState(false);

  const [lastSavedPage, setLastSavedPage] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  // Halaman yang sudah pernah dibuka/dibaca (Set unik) — inti perbaikan progres.
  const [visitedPages, setVisitedPages] = useState<Set<number>>(new Set([1]));
  const [lastSaveResult, setLastSaveResult] = useState<Progress | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      if (!isLoggedIn()) {
        navigate("/login");
        return;
      }

      const bookData = await api.getBook(id);
      setBook(bookData);

      const progress = await api.getProgress(id);
      if (progress) {
        setLastSavedPage(progress.last_page || 1);
        setCurrentPage(progress.last_page || 1);
        const read = new Set<number>((progress.read_pages || []).map((p) => Number(p)));
        read.add(progress.last_page || 1);
        setVisitedPages(read);
      } else {
        setVisitedPages(new Set([1]));
      }
    } catch (err: any) {
      if (err?.status === 404) navigate("/catalog");
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePageChange = (e: any) => {
    const page = e.currentPage + 1;
    setCurrentPage(page);
    setVisitedPages((prev) => {
      if (prev.has(page)) return prev;
      const next = new Set(prev);
      next.add(page);
      return next;
    });
  };

  const totalPages = book?.total_pages || 0;
  const pagesReadNow = visitedPages.size;
  const remainingNow = totalPages > 0 ? Math.max(totalPages - pagesReadNow, 0) : 0;

  const handleSaveProgress = async () => {
    if (!id) return;
    setSaveLoading(true);
    try {
      const saved = await api.saveProgress(id, {
        last_page: currentPage,
        visited_pages: Array.from(visitedPages),
        total_pages: totalPages || undefined,
      });

      setLastSavedPage(saved.last_page);
      setLastSaveResult(saved);
      if (saved.total_pages) {
        setBook((p: any) => ({ ...p, total_pages: saved.total_pages }));
      }

      if (saved.completed) {
        toast.success(`Selamat! Kamu menyelesaikan "${book?.title}" 🎉`, {
          description: `Semua ${saved.total_pages} halaman sudah dibaca.`,
          duration: 5000,
        });
      } else {
        toast.success("Progres tersimpan!", {
          description: `Sudah dibaca ${saved.pages_read} halaman (${saved.percentage}%). Sisa ${saved.remaining_pages} halaman.`,
          duration: 5000,
        });
      }
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan progres.");
    } finally {
      setSaveLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-primary w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      <AnimatePresence mode="wait">
        {!isReading ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="container mx-auto px-4 md:px-8 pt-24 md:pt-28 pb-12 min-h-screen"
          >
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6 md:mb-8"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </button>

            <div className="grid lg:grid-cols-[minmax(260px,360px)_1fr] gap-10 lg:gap-16 items-start max-w-6xl mx-auto w-full">
              <div className="flex flex-col items-center lg:sticky lg:top-24">
                <div className="relative group">
                  <img
                    src={resolveFileUrl(book?.cover_url)}
                    alt={book?.title}
                    className="w-56 md:w-72 lg:w-80 rounded-2xl shadow-2xl shadow-primary/20 object-cover border border-white/10"
                  />
                  {lastSavedPage > 1 && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur px-4 py-1.5 rounded-full border border-white/10">
                      <p className="text-white text-xs font-semibold whitespace-nowrap">
                        Terakhir dibaca: Hal. {lastSavedPage}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6 min-w-0">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight">{book?.title}</h1>
                <div className="flex flex-wrap gap-3">
                  <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase">{book?.sub_category}</span>
                  <span className="bg-white/5 text-white/70 px-3 py-1 rounded-full text-xs">{book?.author}</span>
                </div>

                <div className="bg-white/5 p-5 md:p-6 rounded-2xl border border-white/10">
                  <p className={`text-white/60 text-sm leading-relaxed ${synopsisExpanded ? "" : "line-clamp-4"}`}>
                    {book?.description || "Sinopsis belum tersedia."}
                  </p>
                  {book?.description && book.description.length > 180 && (
                    <button
                      onClick={() => setSynopsisExpanded((v) => !v)}
                      className="mt-2 text-xs font-semibold text-primary hover:underline"
                    >
                      {synopsisExpanded ? "Sembunyikan" : "Lihat selengkapnya"}
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setIsReading(true)}
                  className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg hover:scale-[1.02] transition-all flex items-center justify-center gap-3 shadow-lg shadow-primary/20"
                >
                  <BookIcon className="w-5 h-5" />
                  {lastSavedPage > 1 ? `Lanjutkan Hal. ${lastSavedPage}` : "Mulai Membaca"}
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="reader-active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[60] bg-slate-950 flex flex-col"
          >
            <div className="p-4 bg-slate-900/95 flex items-center justify-between border-b border-white/10">
              <button onClick={() => setIsReading(false)} className="p-2 text-white/70 hover:text-white">
                <X />
              </button>

              <div className="flex items-center gap-4">
                <div className="text-white text-sm font-medium">
                  Hal. <span className="text-primary font-bold">{currentPage}</span> / {totalPages || "?"}
                  {" · "}
                  <span className="text-emerald-400">{pagesReadNow} hlm dibaca</span>
                </div>
                <button
                  onClick={handleSaveProgress}
                  disabled={saveLoading}
                  className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-full text-sm font-bold text-white disabled:opacity-50 transition-colors"
                >
                  {saveLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Simpan & Selesai
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-slate-900/95 border-b border-white/10 px-4 py-2">
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${totalPages > 0 ? Math.min(100, Math.round((pagesReadNow / totalPages) * 100)) : 0}%` }}
                />
              </div>
            </div>

            <AnimatePresence>
              {lastSaveResult && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-emerald-600/15 border-b border-emerald-600/30 px-4 py-2 flex items-center gap-2 text-emerald-300 text-sm"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {lastSaveResult.completed
                      ? `Buku selesai! ${lastSaveResult.total_pages} halaman sudah dibaca.`
                      : `Tersimpan: sudah dibaca ${lastSaveResult.pages_read} halaman (${lastSaveResult.percentage}%), sisa ${lastSaveResult.remaining_pages} halaman.`}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex-grow overflow-hidden bg-slate-800 relative">
              <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js">
                {book?.pdf_url && (
                  <Viewer
                    fileUrl={resolveFileUrl(book.pdf_url)}
                    initialPage={lastSavedPage > 0 ? lastSavedPage - 1 : 0}
                    onPageChange={handlePageChange}
                    onDocumentLoad={(e) => {
                      if (e.doc.numPages !== book.total_pages) {
                        setBook((p: any) => ({ ...p, total_pages: e.doc.numPages }));
                      }
                    }}
                  />
                )}
              </Worker>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Reader;
