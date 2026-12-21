import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, Bookmark, TrendingUp, Loader2, Target } from "lucide-react";
import ProgressTracker from "@/components/ProgressTracker";
import BookCard from "@/components/BookCard";
import { api, getCurrentUser, resolveFileUrl } from "@/lib/api";
import { toast } from "sonner";

const Dashboard = () => {
  const navigate = useNavigate();

  const [userName, setUserName] = useState("Pembaca");
  const [myLibrary, setMyLibrary] = useState<any[]>([]);
  const [recentBooks, setRecentBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [pagesRead, setPagesRead] = useState(0);
  const [totalLibraryPages, setTotalLibraryPages] = useState(0);
  const [booksCompleted, setBooksCompleted] = useState(0);
  const [dailyTarget] = useState(100);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      if (!getCurrentUser()) {
        navigate("/login");
        return;
      }

      const user = getCurrentUser()!;
      setUserName(user.full_name || "Pembaca");

      // Statistik akurat dari agregat reading_progress (di backend).
      const { stats } = await api.getAllProgress();
      setPagesRead(stats.total_pages_read);
      setBooksCompleted(stats.books_completed);

      // Koleksi pribadi + progres per buku.
      const library = await api.getLibrary();
      setMyLibrary(library);
      const libTotal = library.reduce(
        (sum, b) => sum + (b.pages_read || 0) + (b.remaining_pages || 0),
        0
      );
      setTotalLibraryPages(libTotal);

      // Rekomendasi: 4 buku terbaru.
      const books = await api.getBooks();
      setRecentBooks(books.slice(0, 4));
    } catch (err: any) {
      if (err?.status === 401) {
        navigate("/login");
        return;
      }
      console.error("Dashboard error:", err);
      toast.error("Gagal memuat data dashboard");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const continueReading = myLibrary.filter((b) => (b.last_page || 0) > 0 && !b.completed);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12 bg-background font-body">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Selamat Datang, <span className="gradient-text">{userName}</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Pantau progres membacamu dan capai target harimu!
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6" data-tour="dash-stats">
          <div className="space-y-6">
            <ProgressTracker
              pagesRead={pagesRead}
              targetPages={totalLibraryPages > 0 ? totalLibraryPages : dailyTarget}
            />

            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card p-4 text-center">
                <Bookmark className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-xl font-bold text-foreground">{myLibrary.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Koleksi Saya</p>
              </div>
              <div className="glass-card p-4 text-center">
                <TrendingUp className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-xl font-bold text-foreground">{booksCompleted}</p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Buku Selesai</p>
              </div>
            </div>

            <div className="glass-card p-4 flex items-center gap-4 border-l-4 border-primary">
              <div className="bg-primary/10 p-2 rounded-lg">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase">Total Halaman Dibaca</p>
                <p className="text-lg font-bold text-foreground">{pagesRead} Halaman</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-12">
            {continueReading.length > 0 && (
              <section data-tour="dash-continue">
                <div className="flex items-center gap-2 mb-6 text-foreground">
                  <BookOpen className="w-5 h-5 text-primary" />
                  <h2 className="text-2xl font-bold font-heading">Lanjutkan Membaca</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {continueReading.map((b) => {
                    const total = (b.pages_read || 0) + (b.remaining_pages || 0);
                    const pct = total > 0 ? Math.min(100, Math.round(((b.pages_read || 0) / total) * 100)) : 0;
                    return (
                      <button
                        key={b.id}
                        onClick={() => navigate(`/reader/${b.id}`)}
                        className="glass-card p-5 flex gap-5 items-center text-left hover:border-primary/40 border border-white/5 transition-all"
                      >
                        <img
                          src={resolveFileUrl(b.cover_url)}
                          alt={b.title}
                          className="w-20 h-28 object-cover rounded-lg shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-foreground text-base truncate">{b.title}</p>
                          <p className="text-sm text-muted-foreground truncate">oleh {b.author}</p>
                          <div className="h-1.5 rounded-full bg-white/10 mt-3 overflow-hidden">
                            <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="text-xs text-primary mt-1.5 font-medium">
                            Lanjutkan Hal. {b.last_page} · {pct}%
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section data-tour="dash-etalase">
              <div className="flex items-center gap-2 mb-6 text-foreground">
                <Bookmark className="w-5 h-5 text-primary" />
                <h2 className="text-2xl font-bold font-heading">Etalase Pribadi</h2>
              </div>

              {myLibrary.length === 0 ? (
                <div className="glass-card p-12 text-center border-dashed border-2 border-white/5">
                  <p className="text-muted-foreground italic text-balance">
                    Belum ada buku di koleksimu. <br />
                    Jelajahi katalog untuk menambahkan buku favoritmu!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4 gap-6">
                  {myLibrary.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      isSavedOnLoad={true}
                      onSave={fetchDashboardData}
                      progress={{
                        pages_read: book.pages_read,
                        total_pages: (book.pages_read || 0) + (book.remaining_pages || 0),
                      }}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-xl font-bold font-heading text-foreground mb-6">Rekomendasi Cerita</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {recentBooks.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onSave={fetchDashboardData}
                  />
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
