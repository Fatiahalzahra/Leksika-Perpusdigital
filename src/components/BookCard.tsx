import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, BookmarkCheck, Loader2, BookOpen } from "lucide-react";
import { motion } from "framer-motion";
import { api, isLoggedIn, resolveFileUrl } from "@/lib/api";
import { toast } from "sonner";

interface BookCardProps {
  book: any;
  isSavedOnLoad?: boolean;
  saved?: boolean;
  onSave?: () => void;
  onRead?: () => void;
  progress?: { pages_read?: number; total_pages?: number };
}

const categoryColors: Record<string, string> = {
  "fiksi-sejarah": "from-amber-500/20 to-amber-700/10 text-amber-300",
  "fiksi-romance": "from-pink-500/20 to-pink-700/10 text-pink-300",
  "fiksi-aksi": "from-red-500/20 to-red-700/10 text-red-300",
  "fiksi-fantasi": "from-purple-500/20 to-purple-700/10 text-purple-300",
  "self-improvement": "from-emerald-500/20 to-emerald-700/10 text-emerald-300",
  "psikologi": "from-cyan-500/20 to-cyan-700/10 text-cyan-300",
};

const BookCard = ({ book, isSavedOnLoad = false, saved, onSave, onRead, progress }: BookCardProps) => {
  const navigate = useNavigate();
  const [isSaved, setIsSaved] = useState(isSavedOnLoad || !!saved);
  const [loading, setLoading] = useState(false);

  const subCat = book?.sub_category || "umum";
  const colorKey = subCat.toLowerCase().replace(/\s+/g, "-");
  const colorClass = categoryColors[colorKey] || "from-primary/20 to-accent/10 text-primary";

  // Sinkronkan state saat prop `saved` berubah (kontrol dari parent).
  useEffect(() => {
    if (saved !== undefined) setIsSaved(saved);
  }, [saved]);

  const handleToggleCollection = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isLoggedIn()) {
      toast.error("Login dulu yuk!");
      navigate("/login");
      return;
    }

    setLoading(true);
    try {
      if (isSaved) {
        await api.removeFromLibrary(book.id);
        setIsSaved(false);
        toast.info("Dihapus dari koleksi.");
      } else {
        await api.addToLibrary(book.id);
        setIsSaved(true);
        toast.success("Berhasil disimpan!");
      }
      if (onSave) onSave();
    } catch (err: any) {
      toast.error(err?.message || "Gagal update koleksi.");
    } finally {
      setLoading(false);
    }
  };

  const handleReadClick = async () => {
    if (onRead) {
      await onRead();
    } else {
      navigate(`/reader/${book.id}`);
    }
  };

  const progressPercent =
    progress && progress.total_pages
      ? Math.min(100, Math.round(((progress.pages_read || 0) / progress.total_pages) * 100))
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="glass-card group overflow-hidden transition-all duration-300 flex flex-col h-full relative border border-white/5 hover:border-primary/30"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-slate-800 rounded-t-xl">
        <img
          src={resolveFileUrl(book.cover_url)}
          alt={book.title}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
          loading="eager"
        />
      </div>

      <div className="p-4 pt-3 space-y-2 flex-grow bg-slate-900/40 flex flex-col">
        <div className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-gradient-to-r ${colorClass}`}>
          {subCat}
        </div>
        <h3 className="font-bold text-white text-sm line-clamp-2 leading-tight group-hover:text-primary transition-colors">
          {book.title}
        </h3>
        <p className="text-muted-foreground text-[11px]">oleh {book.author}</p>

        {progress && progress.total_pages ? (
          <div className="pt-1">
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              {progress.pages_read || 0}/{progress.total_pages} hlm · {progressPercent}%
            </p>
          </div>
        ) : null}

        <div className="mt-auto pt-3 flex items-center gap-2">
          <button
            onClick={handleReadClick}
            data-tour="card-baca"
            className="flex-1 py-2.5 bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white rounded-xl font-bold text-sm shadow-lg shadow-violet-600/20 active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4" /> Baca
          </button>

          <button
            onClick={handleToggleCollection}
            disabled={loading}
            data-tour="card-simpan"
            title={isSaved ? "Tersimpan di koleksi" : "Simpan ke koleksi"}
            className={`p-2.5 rounded-xl border transition-all active:scale-90 ${
              isSaved
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                : "bg-white/5 border-white/10 text-muted-foreground hover:text-white hover:border-white/25"
            }`}
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isSaved ? (
              <BookmarkCheck className="w-5 h-5" />
            ) : (
              <Bookmark className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default BookCard;
