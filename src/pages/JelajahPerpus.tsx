import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Clock, Wallet, Wifi, Volume2, Coffee, CalendarCheck, ExternalLink, Library } from "lucide-react";

interface LibrarySpot {
  id: string;
  name: string;
  city: "Jakarta Pusat" | "Jakarta Selatan" | "Depok" | "Tangerang";
  address: string;
  hours: string;
  cost: "Gratis" | "Berbayar";
  facilities: string[];
}

const CITIES = ["Semua", "Jakarta Pusat", "Jakarta Selatan", "Depok", "Tangerang"] as const;

const LIBRARIES: LibrarySpot[] = [
  {
    id: "1",
    name: "Perpustakaan Jakarta (Cikini TIM)",
    city: "Jakarta Pusat",
    address: "Jl. Cikini Raya No. 73, Menteng, Jakarta Pusat",
    hours: "Selasa–Minggu, 09.00–18.00",
    cost: "Gratis",
    facilities: ["Wi-Fi", "Silent Room", "Kafe", "Reservasi Online"],
  },
  {
    id: "2",
    name: "Perpusnas RI (Gambir)",
    city: "Jakarta Pusat",
    address: "Jl. Medan Merdeka Selatan No. 11, Gambir, Jakarta Pusat",
    hours: "Senin–Jumat, 08.00–16.00",
    cost: "Gratis",
    facilities: ["Wi-Fi", "Silent Room", "Reservasi Online"],
  },
  {
    id: "3",
    name: "Baca di Tebet",
    city: "Jakarta Selatan",
    address: "Jl. Tebet Barat Dalam Raya No. 12, Tebet, Jakarta Selatan",
    hours: "Selasa–Minggu, 09.00–19.00",
    cost: "Gratis",
    facilities: ["Wi-Fi", "Kafe", "Reservasi Online"],
  },
  {
    id: "4",
    name: "Erasmus Huis",
    city: "Jakarta Selatan",
    address: "Jl. H.R. Rasuna Said Kav. S-3, Kuningan, Jakarta Selatan",
    hours: "Senin–Sabtu, 10.00–18.00",
    cost: "Gratis",
    facilities: ["Wi-Fi", "Kafe", "Reservasi Online"],
  },
  {
    id: "5",
    name: "Goethe-Institut Menteng",
    city: "Jakarta Pusat",
    address: "Jl. Sam Ratulangi No. 9, Menteng, Jakarta Pusat",
    hours: "Senin–Jumat, 10.00–19.00",
    cost: "Gratis",
    facilities: ["Wi-Fi", "Silent Room", "Kafe"],
  },
  {
    id: "6",
    name: "Perpustakaan UI (Depok)",
    city: "Depok",
    address: "Kampus UI Depok, Jl. Margonda Raya, Depok",
    hours: "Senin–Jumat, 08.00–16.00",
    cost: "Gratis",
    facilities: ["Wi-Fi", "Silent Room", "Reservasi Online"],
  },
  {
    id: "7",
    name: "OMAH Library (Jakbar/Tangerang)",
    city: "Tangerang",
    address: "Jl. Alam Utama, Gading Serpong, Tangerang",
    hours: "Selasa–Minggu, 10.00–19.00",
    cost: "Berbayar",
    facilities: ["Wi-Fi", "Silent Room", "Kafe", "Reservasi Online"],
  },
];

const facilityIcon = (f: string) => {
  if (f === "Wi-Fi") return <Wifi className="w-3.5 h-3.5" />;
  if (f === "Silent Room") return <Volume2 className="w-3.5 h-3.5" />;
  if (f === "Kafe") return <Coffee className="w-3.5 h-3.5" />;
  if (f === "Reservasi Online") return <CalendarCheck className="w-3.5 h-3.5" />;
  return null;
};

const JelajahPerpus = () => {
  const [city, setCity] = useState<(typeof CITIES)[number]>("Semua");

  const filtered = useMemo(
    () => (city === "Semua" ? LIBRARIES : LIBRARIES.filter((l) => l.city === city)),
    [city]
  );

  const openRoute = (spot: LibrarySpot) => {
    const q = encodeURIComponent(`${spot.name} ${spot.address}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-background">
      <div className="container mx-auto px-4 space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium mb-4">
            <Library className="w-3.5 h-3.5" /> Rekomendasi Perpustakaan Jabodetabek
          </div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Jelajah <span className="gradient-text">Perpustakaan</span>
          </h1>
          <p className="text-muted-foreground font-body text-sm mt-1">
            Temukan perpustakaan dan ruang baca terbaik di sekitar Jabodetabek — lengkap dengan jam buka, biaya, dan fasilitas.
          </p>
        </motion.div>

        {/* Filter kota */}
        <div className="flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <button
              key={c}
              onClick={() => setCity(c)}
              className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-medium transition-all border whitespace-nowrap ${
                city === c
                  ? "bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white border-violet-400 shadow-lg shadow-violet-500/20"
                  : "bg-[#18122b]/60 text-muted-foreground border-white/5 hover:border-white/15"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((spot, i) => (
            <motion.div
              key={spot.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-2xl bg-[#18122b]/80 border border-white/10 backdrop-blur-xl p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-heading font-bold text-lg text-foreground leading-snug">{spot.name}</h3>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    spot.cost === "Gratis"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {spot.cost}
                </span>
              </div>

              <p className="text-sm text-muted-foreground flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-violet-400" />
                <span>{spot.address}</span>
              </p>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0 text-violet-400" />
                <span>{spot.hours}</span>
              </p>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Wallet className="w-4 h-4 shrink-0 text-violet-400" />
                <span>{spot.cost === "Gratis" ? "Gratis untuk umum" : "Berbayar (tergantung layanan)"}</span>
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {spot.facilities.map((f) => (
                  <span
                    key={f}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-violet-200/90"
                  >
                    {facilityIcon(f)}
                    {f}
                  </span>
                ))}
              </div>

              <button
                onClick={() => openRoute(spot)}
                className="mt-auto w-full mt-3 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-violet-600/20"
              >
                <ExternalLink className="w-4 h-4" /> Lihat Detail / Rute
              </button>
            </motion.div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
            <p className="text-muted-foreground italic">Belum ada rekomendasi perpustakaan di kota ini.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default JelajahPerpus;
