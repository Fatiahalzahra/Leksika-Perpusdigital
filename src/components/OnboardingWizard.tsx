import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Bookmark,
  Library,
  MapPin,
  Store,
  LayoutDashboard,
  Music,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
} from "lucide-react";
import { isLoggedIn, subscribeAuth } from "@/lib/api";

const FLAG = "leksika-onboarded-v1";
export const OPEN_WIZARD_EVENT = "leksika:open-wizard";

const STEPS = [
  {
    icon: Sparkles,
    title: "Selamat datang di Leksika!",
    desc: "Perpustakaan digital untuk membaca ebook, meminjam buku fisik, dan menjelajah perpustakaan serta toko buku. Ikuti tur singkat ini.",
  },
  {
    icon: BookOpen,
    title: "Katalog & Baca Buku",
    desc: "Cari judul atau penulis, filter kategori, lalu klik tombol Baca di bagian bawah kartu buku untuk membukanya di reader.",
  },
  {
    icon: Bookmark,
    title: "Simpan & Progres Baca",
    desc: "Klik ikon bookmark untuk menyimpan buku ke Etalase Pribadi. Saat membaca, klik 'Simpan & Selesai' — halaman yang sudah dibaca dan sisa halaman dihitung otomatis. Lanjutkan kapan saja dari menu Koleksi Saya.",
  },
  {
    icon: Library,
    title: "Pinjam Fisik",
    desc: "Etalase peminjaman buku fisik: cek stok real-time, pilih tanggal mulai & akhir (maksimal 30 hari) serta metode ambil, lalu dapatkan tiket pinjam digital dengan QR.",
  },
  {
    icon: MapPin,
    title: "Jelajah Perpus",
    desc: "Rekomendasi perpustakaan di Jabodetabek & Bandung lengkap dengan alamat, jam buka, biaya, fasilitas, dan tombol rute Google Maps.",
  },
  {
    icon: Store,
    title: "Jual Buku",
    desc: "Direktori toko buku baru (seperti Gramedia) dan toko buku bekas di wilayah Jabodetabek dan Bandung.",
  },
  {
    icon: LayoutDashboard,
    title: "Koleksi Saya",
    desc: "Dashboard berisi statistik: total halaman dibaca, buku selesai, buku di etalase, dan panel 'Lanjutkan Membaca'.",
  },
  {
    icon: Music,
    title: "Musik & Notifikasi",
    desc: "Tombol Ambient di kanan bawah untuk suara hujan/kafe/lo-fi atau Spotify. Lonceng di navbar memberi peringatan saat pinjaman hampir jatuh tempo.",
  },
];

const OnboardingWizard = () => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const maybeAutoOpen = () => {
      if (!localStorage.getItem(FLAG) && isLoggedIn()) {
        setStep(0);
        setOpen(true);
      }
    };
    maybeAutoOpen();
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribeAuth(() => maybeAutoOpen());
    } catch {
      /* subscribe tidak tersedia */
    }
    const onOpenEvent = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_WIZARD_EVENT, onOpenEvent);
    return () => {
      try {
        unsub?.();
      } catch {
        /* abaikan */
      }
      window.removeEventListener(OPEN_WIZARD_EVENT, onOpenEvent);
    };
  }, []);

  const finish = () => {
    localStorage.setItem(FLAG, "1");
    setOpen(false);
  };

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={finish}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#18122b] border border-white/10 p-6 relative shadow-2xl"
          >
            <button
              onClick={finish}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              title="Lewati"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7c3aed] to-[#9333ea] flex items-center justify-center mb-5 shadow-lg shadow-violet-600/30">
              <Icon className="w-7 h-7 text-white" />
            </div>

            <p className="text-[11px] font-bold uppercase tracking-wider text-violet-300 mb-1">
              Panduan Leksika · {step + 1}/{STEPS.length}
            </p>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">{current.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed min-h-[84px]">{current.desc}</p>

            <div className="flex items-center justify-center gap-1.5 my-4">
              {STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setStep(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step ? "w-6 bg-violet-500" : "w-1.5 bg-white/15 hover:bg-white/30"
                  }`}
                  aria-label={`Langkah ${i + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                onClick={finish}
                className="px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Lewati
              </button>
              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm font-semibold text-foreground hover:bg-white/10"
                  >
                    <ChevronLeft className="w-4 h-4" /> Kembali
                  </button>
                )}
                {isLast ? (
                  <button
                    onClick={finish}
                    className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white text-sm font-bold hover:opacity-90 shadow-lg shadow-violet-600/20"
                  >
                    Selesai <Sparkles className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setStep((s) => s + 1)}
                    className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white text-sm font-bold hover:opacity-90 shadow-lg shadow-violet-600/20"
                  >
                    Berikutnya <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingWizard;
