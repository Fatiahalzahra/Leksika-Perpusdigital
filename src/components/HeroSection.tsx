import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import heroImage from "@/assets/hero-library.jpg";

const HeroSection = () => {
  const [stats, setStats] = useState({ books: 0, categories: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const books = await api.getBooks();
        const uniqueCategories = new Set(books.map((b) => b.sub_category).filter(Boolean));
        setStats({ books: books.length, categories: uniqueCategories.size });
      } catch (error) {
        console.error("Gagal mengambil statistik:", error);
      }
    };

    fetchStats();
  }, []);

  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Perpustakaan digital dengan cahaya violet"
          className="w-full h-full object-cover"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>

      <div className="absolute top-1/4 right-1/4 w-64 h-64 rounded-full bg-primary/10 blur-[100px] animate-pulse-glow" />
      <div className="absolute bottom-1/3 left-1/3 w-48 h-48 rounded-full bg-accent/20 blur-[80px] animate-pulse-glow" style={{ animationDelay: "1.5s" }} />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-2xl space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-sm font-body text-lavender"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            Perpustakaan Digital Indonesia
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="text-5xl md:text-7xl font-heading font-bold leading-[1.1]"
          >
            <span className="text-foreground">Jelajahi Dunia</span>
            <br />
            <span className="gradient-text">Lewat Halaman</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-lg text-muted-foreground font-body max-w-lg leading-relaxed"
          >
            Koleksi buku fiksi dan motivasi terkurasi untuk membawamu ke petualangan baru.
            Baca, simpan, dan lacak progresmu.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="flex flex-wrap gap-4"
          >
            <Link
              to="/catalog"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-violet text-primary-foreground font-body font-semibold text-sm glow-violet hover:opacity-90 transition-opacity"
            >
              Mulai Membaca
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-border text-foreground font-body font-semibold text-sm hover:bg-secondary transition-colors"
            >
              Daftar Gratis
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex gap-12 pt-4"
          >
            <div>
              <p className="text-3xl font-heading font-bold gradient-text">{stats.books}+</p>
              <p className="text-sm text-muted-foreground font-body">Buku</p>
            </div>
            <div>
              <p className="text-3xl font-heading font-bold gradient-text">{stats.categories}</p>
              <p className="text-sm text-muted-foreground font-body">Kategori</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
