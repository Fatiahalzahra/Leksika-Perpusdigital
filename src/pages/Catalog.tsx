import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import BookCard from "@/components/BookCard";
import SearchBar from "@/components/SearchBar";
import { api, isLoggedIn } from "@/lib/api";
import { toast } from "sonner";

const Catalog = () => {
  const [search, setSearch] = useState("");
  const [selectedSub, setSelectedSub] = useState("Semua");
  const [realBooks, setRealBooks] = useState<any[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const refreshLibrary = async () => {
    if (!isLoggedIn()) return;
    try {
      const lib = await api.getLibrary();
      setSavedIds(new Set(lib.map((b) => b.id)));
    } catch {
      /* abaikan */
    }
  };

  useEffect(() => {
    const fetchBooks = async () => {
      setLoading(true);
      try {
        const books = await api.getBooks();
        setRealBooks(books);
      } catch (err) {
        console.error(err);
        toast.error("Gagal mengambil data buku");
      } finally {
        setLoading(false);
      }
    };

    fetchBooks();
    refreshLibrary();
  }, []);

  const dynamicSubCategories = useMemo(() => {
    const rawSubs = realBooks.map((book) => book.sub_category);
    const uniqueSubs = Array.from(new Set(rawSubs)).filter(Boolean);
    return ["Semua", ...uniqueSubs];
  }, [realBooks]);

  const filtered = useMemo(() => {
    return realBooks.filter((book) => {
      const titleMatch = book.title?.toLowerCase().includes(search.toLowerCase());
      const authorMatch = book.author?.toLowerCase().includes(search.toLowerCase());
      const matchesSearch = !search || titleMatch || authorMatch;

      const currentSub = book.sub_category;
      const matchesSub = selectedSub === "Semua" || currentSub === selectedSub;

      return matchesSearch && matchesSub;
    });
  }, [search, selectedSub, realBooks]);

  const handleReadClick = (id: string) => {
    if (!isLoggedIn()) {
      toast.error("Silakan masuk terlebih dahulu untuk membaca.");
      navigate("/login");
    } else {
      navigate(`/reader/${id}`);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-12 bg-background">
      <div className="container mx-auto px-4 space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Katalog <span className="gradient-text">Buku</span>
          </h1>
          <p className="text-muted-foreground font-body text-sm mt-1">
            Temukan bacaan favoritmu dari koleksi fiksi dan motivasi
          </p>
        </motion.div>

        <div data-tour="catalog-search">
          <SearchBar value={search} onChange={setSearch} />
        </div>

        <div data-tour="catalog-filters" className="flex flex-wrap gap-2 pb-4 overflow-x-auto no-scrollbar">
          {dynamicSubCategories.map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSub(sub)}
              className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-medium transition-all border whitespace-nowrap ${
                selectedSub === sub
                  ? "bg-violet-600 text-white border-violet-500 shadow-lg shadow-violet-500/20"
                  : "bg-secondary/40 text-muted-foreground border-white/5 hover:border-white/10"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20 animate-pulse text-primary font-medium">
            Memuat katalog terbaik untukmu...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
            <p className="text-muted-foreground italic">Tidak ada buku ditemukan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
            {filtered.map((book, i) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <BookCard
                  book={book}
                  saved={savedIds.has(book.id)}
                  onSave={refreshLibrary}
                  onRead={() => handleReadClick(book.id)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Catalog;
