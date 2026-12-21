import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft, X, Sparkles } from "lucide-react";
import { isLoggedIn, subscribeAuth } from "@/lib/api";

const FLAG = "leksika-tour-v2";
export const OPEN_WIZARD_EVENT = "leksika:open-wizard";

interface Step {
  route?: string;
  selector?: string;
  optional?: boolean;
  title: string;
  desc: string;
}

const STEPS: Step[] = [
  {
    route: "/",
    title: "Selamat datang di Leksika! 👋",
    desc: "Ini tur interaktif singkat: aplikasi akan menyorot tombol dan halaman aslinya satu per satu. Klik Berikutnya untuk mulai.",
  },
  { route: "/", selector: '[data-tour="nav-home"]', title: "Beranda", desc: "Halaman utama: rekomendasi buku pilihan, kategori, dan hero perpustakaan." },
  { route: "/", selector: '[data-tour="nav-catalog"]', title: "Katalog", desc: "Semua ebook ada di sini. Kamu bisa cari judul/penulis dan filter kategori." },
  { route: "/", selector: '[data-tour="nav-library"]', title: "Koleksi Saya", desc: "Dashboard pribadi: statistik halaman dibaca, buku selesai, etalase, dan tombol lanjut baca." },
  { route: "/", selector: '[data-tour="nav-pinjam"]', title: "Pinjam Fisik", desc: "Etalase peminjaman buku cetak: cek stok, pilih tanggal mulai–akhir (maks 30 hari) dan metode ambil, lalu dapat tiket digital." },
  { route: "/", selector: '[data-tour="nav-jelajah"]', title: "Jelajah Perpus", desc: "Rekomendasi perpustakaan di Jabodetabek & Bandung lengkap dengan jam buka, fasilitas, dan rute Google Maps." },
  { route: "/", selector: '[data-tour="nav-jual"]', title: "Jual Buku", desc: "Direktori toko buku baru (seperti Gramedia) dan toko buku bekas di Jabodetabek dan Bandung." },
  { route: "/", selector: '[data-tour="notif-bell"]', title: "Notifikasi", desc: "Lonceng ini memberi peringatan saat pinjaman buku hampir jatuh tempo (H-10) atau sudah lewat." },
  { route: "/", selector: '[data-tour="help-btn"]', title: "Tombol Panduan", desc: "Klik ikon tanda tanya ini kapan saja untuk membuka tur ini kembali." },
  { route: "/", selector: '[data-tour="ambient-btn"]', title: "Ambient Sound", desc: "Musik latar hujan/kafe/lo-fi — bisa juga dihubungkan ke akun Spotify pribadimu." },
  { route: "/catalog", selector: '[data-tour="catalog-search"]', title: "Pencarian Buku", desc: "Ketik judul buku atau nama penulis di sini untuk mencari dengan cepat." },
  { route: "/catalog", selector: '[data-tour="catalog-filters"]', title: "Filter Kategori", desc: "Saring katalog berdasarkan genre: fiksi-sejarah, fiksi-romance, psikologi, self-improvement, dan lainnya." },
  { route: "/catalog", selector: '[data-tour="card-baca"]', title: "Tombol Baca", desc: "Klik untuk membuka reader dan mulai membaca ebook. Progres halaman akan tersimpan." },
  { route: "/catalog", selector: '[data-tour="card-simpan"]', title: "Tombol Simpan", desc: "Ikon bookmark: simpan buku ke Etalase Pribadi. Klik lagi untuk menghapusnya dari koleksi." },
  { route: "/dashboard", selector: '[data-tour="dash-stats"]', title: "Statistik Membaca", desc: "Ringkasan target harian, total halaman dibaca, jumlah koleksi, dan buku yang sudah selesai." },
  { route: "/dashboard", selector: '[data-tour="dash-continue"]', optional: true, title: "Lanjutkan Membaca", desc: "Buku yang belum selesai muncul di panel ini. Klik untuk lanjut membaca dari halaman terakhir." },
  { route: "/dashboard", selector: '[data-tour="dash-etalase"]', title: "Etalase Pribadi", desc: "Semua buku yang kamu simpan dengan tombol bookmark ada di rak ini, lengkap dengan progres bacaan." },
  {
    route: "/dashboard",
    title: "Selesai! 🎉",
    desc: "Itu tadi tur Leksika. Selamat menjelajah, meminjam, dan membaca! Kamu bisa membuka panduan ini lagi lewat ikon ? di navbar.",
  },
];

function findVisible(selector: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(selector);
  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) return el;
  }
  return null;
}

const OnboardingWizard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState<DOMRect | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Buka otomatis untuk user baru yang sudah login; atau via event tombol panduan.
  useEffect(() => {
    const maybeAutoOpen = () => {
      if (!localStorage.getItem(FLAG) && isLoggedIn()) {
        setIndex(0);
        setOpen(true);
      }
    };
    maybeAutoOpen();
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribeAuth(() => maybeAutoOpen());
    } catch {
      /* abaikan */
    }
    const onOpenEvent = () => {
      setIndex(0);
      setTarget(null);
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
    setTarget(null);
    setPos(null);
    setIndex(0);
  };

  const next = () => setIndex((i) => Math.min(i + 1, STEPS.length - 1));
  const back = () => setIndex((i) => Math.max(i - 1, 0));

  // Mesin tur: pindah halaman, tunggu elemen muncul, sorot.
  useEffect(() => {
    if (!open) return;
    const step = STEPS[index];
    if (!step) return;
    let cancelled = false;

    const setup = async () => {
      setTarget(null);
      setPos(null);

      if (step.route && location.pathname !== step.route) {
        navigate(step.route);
      }

      if (!step.selector) {
        setWaiting(false);
        return;
      }

      setWaiting(true);
      const timeoutMs = step.optional ? 2500 : 9000;
      const start = Date.now();
      let el: HTMLElement | null = null;
      while (Date.now() - start < timeoutMs) {
        if (cancelled) return;
        el = findVisible(step.selector);
        if (el) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      if (cancelled) return;

      if (!el) {
        if (step.optional) {
          setWaiting(false);
          setIndex((i) => i + 1);
          return;
        }
        // Fallback: elemen tidak ketemu → tampilkan kartu di tengah.
        setWaiting(false);
        setTarget(null);
        return;
      }

      // Jangan scroll untuk elemen navbar (fixed) atau yang sudah terlihat —
      // scrollIntoView pada elemen fixed bisa membuat halaman meloncat & sorotan meleset.
      const r0 = el.getBoundingClientRect();
      const isFixedNav = !!el.closest("nav");
      const inView =
        r0.top >= 0 &&
        r0.bottom <= window.innerHeight &&
        r0.left >= 0 &&
        r0.right <= window.innerWidth;

      if (!isFixedNav && !inView) {
        el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        await new Promise((r) => setTimeout(r, 600));
      } else {
        await new Promise((r) => setTimeout(r, 120));
      }
      if (cancelled) return;

      const measure = () => {
        const e = findVisible(step.selector!);
        if (e && !cancelled) setTarget(e.getBoundingClientRect());
      };
      measure();
      setWaiting(false);
      // Ukur ulang setelah font/gambar/layout settle.
      const remeasure = window.setTimeout(measure, 500);
      // (timeout tidak perlu dibersihkan ketat; guard `cancelled` mencegah set usang)
      void remeasure;
    };

    setup();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index, location.pathname]);

  // Posisi ulang saat scroll/resize.
  useEffect(() => {
    if (!open) return;
    const reposition = () => {
      const step = STEPS[index];
      if (!step?.selector) return;
      const el = findVisible(step.selector);
      if (el) setTarget(el.getBoundingClientRect());
    };
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, index]);

  // Hitung posisi tooltip agar muat di layar.
  useLayoutEffect(() => {
    if (!target) {
      setPos(null);
      return;
    }
    const th = tooltipRef.current?.offsetHeight || 220;
    const tw = 330;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 14;

    let top: number;
    if (vh - target.bottom >= th + 24) {
      top = target.bottom + pad;
    } else if (target.top >= th + 24) {
      top = target.top - th - pad;
    } else {
      top = Math.max(12, Math.min(target.bottom + pad, vh - th - 12));
    }
    const left = Math.max(12, Math.min(target.left + target.width / 2 - tw / 2, vw - tw - 12));
    setPos({ top, left });
  }, [target, index, waiting]);

  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;
  const isFirst = index === 0;
  const pad = 8;

  const cardContent = (
    <>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
          {waiting ? "Menyiapkan halaman..." : `Langkah ${index + 1}/${STEPS.length}`}
        </span>
        <button onClick={finish} className="text-muted-foreground hover:text-foreground" title="Lewati tur">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="h-1 rounded-full bg-white/10 mb-4 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#7c3aed] to-[#9333ea] transition-all duration-300"
          style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <h2 className="text-lg font-heading font-bold text-foreground mb-2">{step?.title}</h2>
      <p className="text-sm text-muted-foreground leading-relaxed">{step?.desc}</p>

      <div className="flex items-center justify-between gap-2 mt-5">
        <button onClick={finish} className="px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          Lewati
        </button>
        <div className="flex items-center gap-2">
          {!isFirst && (
            <button
              onClick={back}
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
              onClick={next}
              disabled={waiting}
              className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white text-sm font-bold hover:opacity-90 shadow-lg shadow-violet-600/20 disabled:opacity-50"
            >
              Berikutnya <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {target && pos ? (
            <>
              {/* Blokir klik di luar area sorotan (4 panel) */}
              <div className="fixed z-[100] bg-[rgba(6,3,16,0.72)]" style={{ top: 0, left: 0, right: 0, height: Math.max(0, target.top - pad) }} />
              <div className="fixed z-[100] bg-[rgba(6,3,16,0.72)]" style={{ top: target.bottom + pad, left: 0, right: 0, bottom: 0 }} />
              <div className="fixed z-[100] bg-[rgba(6,3,16,0.72)]" style={{ top: target.top - pad, left: 0, width: Math.max(0, target.left - pad), height: target.height + pad * 2 }} />
              <div className="fixed z-[100] bg-[rgba(6,3,16,0.72)]" style={{ top: target.top - pad, left: target.right + pad, right: 0, height: target.height + pad * 2 }} />

              {/* Bingkai sorotan */}
              <div
                className="fixed z-[100] pointer-events-none rounded-2xl border-2 border-violet-400/90 transition-all duration-300"
                style={{
                  top: target.top - pad,
                  left: target.left - pad,
                  width: target.width + pad * 2,
                  height: target.height + pad * 2,
                  boxShadow: "0 0 28px rgba(124,58,237,0.55)",
                }}
              />

              {/* Tooltip */}
              <motion.div
                ref={tooltipRef}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="fixed z-[101] w-[330px] max-w-[90vw] rounded-2xl bg-[#18122b] border border-white/10 p-5 shadow-2xl"
                style={{ top: pos.top, left: pos.left }}
              >
                {cardContent}
              </motion.div>
            </>
          ) : (
            <>
              <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm" onClick={finish} />
              <motion.div
                ref={tooltipRef}
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="fixed z-[101] w-full max-w-md left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#18122b] border border-white/10 p-6 shadow-2xl"
              >
                {cardContent}
              </motion.div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingWizard;
