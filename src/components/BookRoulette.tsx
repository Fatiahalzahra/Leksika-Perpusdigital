import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dices, X, Sparkles, RefreshCw } from "lucide-react";

interface Pick {
  title: string;
  author: string;
  quote: string;
}

const MOODS = [
  { id: "galau", label: "Galau", emoji: "🌧️" },
  { id: "adrenalin", label: "Adrenalin", emoji: "⚡" },
  { id: "santai", label: "Santai", emoji: "🍃" },
  { id: "overthinking", label: "Overthinking", emoji: "🌀" },
];

const PICKS: Record<string, Pick[]> = {
  galau: [
    { title: "Laut Bercerita", author: "Leila S. Chudori", quote: "Yang hilang belum tentu pergi; ia hanya menunggu untuk ditemukan kembali." },
    { title: "You've Reached Sam", author: "Dustin Thao", quote: "Kadang melepas bukan berarti berhenti mencintai." },
  ],
  adrenalin: [
    { title: "Pilar Terakhir", author: "Faaz Elmiya", quote: "Satu sandi, lima nyawa. Saat hukum tuli, biarkan senjata yang bicara." },
    { title: "The Silent Patient", author: "Alex Michaelides", quote: "Ada rahasia yang lebih sunyi daripada diam." },
  ],
  santai: [
    { title: "Filosofi Teras", author: "Henry Manampiring", quote: "Kita tidak bisa mengendalikan apa yang terjadi, hanya bagaimana menyikapinya." },
    { title: "Before the Coffee Gets Cold", author: "Toshikazu Kawaguchi", quote: "Waktu tidak menunggu, tapi secangkir kopi bisa memberi kesempatan." },
  ],
  overthinking: [
    { title: "Atomic Habits", author: "James Clear", quote: "Perubahan kecil yang konsisten mengalahkan niat besar yang sesaat." },
    { title: "Thinking, Fast and Slow", author: "Daniel Kahneman", quote: "Pikiran kita sering keliru tanpa sadar sedang keliru." },
  ],
};

const BookRoulette = () => {
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<Pick | null>(null);

  const spin = () => {
    if (!mood) return;
    setSpinning(true);
    setResult(null);
    window.setTimeout(() => {
      const pool = PICKS[mood];
      setResult(pool[Math.floor(Math.random() * pool.length)]);
      setSpinning(false);
    }, 1100);
  };

  const close = () => {
    setOpen(false);
    setSpinning(false);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 left-6 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white font-semibold text-sm shadow-lg shadow-violet-600/30 hover:opacity-90 transition-opacity"
        title="Book Roulette"
      >
        <Dices className="w-5 h-5" />
        <span className="hidden sm:inline">Book Roulette</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={close}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#18122b] border border-white/10 p-6 relative"
            >
              <button
                onClick={close}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-violet-300 mb-1">
                <Dices className="w-5 h-5" />
                <span className="text-xs font-bold uppercase tracking-wider">Book Roulette</span>
              </div>
              <h2 className="text-2xl font-heading font-bold text-foreground mb-1">
                Pilih <span className="gradient-text">Mood</span>-mu
              </h2>
              <p className="text-sm text-muted-foreground mb-5">
                Putar roda dan biarkan satu buku misteri menemuimu.
              </p>

              <div className="grid grid-cols-2 gap-3 mb-5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMood(m.id)}
                    disabled={spinning}
                    className={`py-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      mood === m.id
                        ? "bg-violet-600/25 border-violet-500/60 text-violet-100"
                        : "bg-white/5 border-white/10 text-muted-foreground hover:border-white/20"
                    }`}
                  >
                    <span>{m.emoji}</span>
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                onClick={spin}
                disabled={!mood || spinning}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white font-bold disabled:opacity-40 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                {spinning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Memutar...
                  </>
                ) : result ? (
                  <>
                    <RefreshCw className="w-4 h-4" /> Putar Lagi
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Putar Roda
                  </>
                )}
              </button>

              <AnimatePresence mode="wait">
                {result && !spinning && (
                  <motion.div
                    key={result.title}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-5 rounded-xl bg-white/5 border border-violet-500/30 p-4"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-violet-300 font-bold mb-1">
                      Rekomendasi untukmu
                    </p>
                    <p className="text-lg font-bold text-foreground">{result.title}</p>
                    <p className="text-xs text-muted-foreground mb-3">oleh {result.author}</p>
                    <p className="text-sm text-violet-100/90 italic">“{result.quote}”</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default BookRoulette;
