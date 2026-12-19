import { useEffect, useState, useMemo } from "react";
import HeroSection from "@/components/HeroSection";
import BookCard from "@/components/BookCard";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { api, isLoggedIn } from "@/lib/api";
import { toast } from "sonner";
import {
  History, Heart, Rocket, Brain,
  User, Zap, Sparkles, Book, Compass,
} from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  const [featuredBooks, setFeaturedBooks] = useState<any[]>([]);
  const [allBooks, setAllBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      setLoading(true);
      try {
        const books = await api.getBooks();
        setFeaturedBooks(books.slice(0, 4));
        setAllBooks(books);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  const getCategoryIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes("sejarah")) return <History className="w-6 h-6 text-amber-500" />;
    if (n.includes("romance") || n.includes("cinta")) return <Heart className="w-6 h-6 text-rose-500" />;
    if (n.includes("improvement") || n.includes("diri")) return <Rocket className="w-6 h-6 text-blue-500" />;
    if (n.includes("psikologi")) return <Brain className="w-6 h-6 text-purple-500" />;
    if (n.includes("biografi")) return <User className="w-6 h-6 text-emerald-500" />;
    if (n.includes("aksi") || n.includes("petualangan")) return <Zap className="w-6 h-6 text-orange-500" />;
    if (n.includes("motivasi") || n.includes("spirit")) return <Sparkles className="w-6 h-6 text-yellow-500" />;
    if (n.includes("filosofi") || n.includes("teras")) return <Compass className="w-6 h-6 text-indigo-500" />;
    return <Book className="w-6 h-6 text-primary" />;
  };

  const dynamicCategories = useMemo(() => {
    const counts: { [key: string]: number } = {};
    allBooks.forEach((b) => {
      const cat = b.sub_category;
      if (cat) counts[cat] = (counts[cat] || 0) + 1;
    });

    return Object.entries(counts).map(([name, count]) => ({
      name,
      count,
      icon: getCategoryIcon(name),
    }));
  }, [allBooks]);

  const handleReadClick = (id: string) => {
    if (!isLoggedIn()) {
      toast.error("Silakan daftar atau masuk terlebih dahulu untuk membaca.");
      navigate("/login");
    } else {
      navigate(`/reader/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <HeroSection />

      <section className="container mx-auto px-4 py-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-heading font-bold text-foreground"
            >
              Pilihan <span className="gradient-text">Terbaik</span>
            </motion.h2>
          </div>
          <button onClick={() => navigate("/catalog")} className="text-sm text-primary hover:underline">
            Lihat Semua →
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><div className="animate-spin h-8 w-8 border-t-2 border-primary rounded-full" /></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {featuredBooks.map((book, i) => (
              <motion.div key={book.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <BookCard book={book} onRead={() => handleReadClick(book.id)} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section className="container mx-auto px-4 pb-20">
        <motion.h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-8">
          Jelajahi <span className="gradient-text">Kategori</span>
        </motion.h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {dynamicCategories.map((cat) => (
            <motion.button
              key={cat.name}
              whileHover={{ y: -5 }}
              onClick={() => navigate(`/catalog`)}
              className="glass-card p-6 text-left border border-white/5 hover:border-primary/50 transition-all group relative overflow-hidden"
            >
              <div className="mb-4 p-3 bg-white/5 rounded-2xl w-fit group-hover:scale-110 transition-transform">
                {cat.icon}
              </div>
              <h3 className="font-heading font-bold text-foreground text-lg group-hover:text-primary transition-colors italic">
                {cat.name}
              </h3>
              <p className="text-xs text-muted-foreground font-body mt-1">
                {cat.count} Koleksi Buku
              </p>
            </motion.button>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 py-12 bg-black/20 text-center">
        <p className="text-sm text-muted-foreground">© 2026 Leksika. Perpustakaan digital untuk semua.</p>
      </footer>
    </div>
  );
};

export default Index;
