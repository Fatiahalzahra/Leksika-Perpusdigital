import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Clock, Wallet, Wifi, Volume2, Coffee, CalendarCheck, ExternalLink, Library, Loader2 } from "lucide-react";
import { api, resolveFileUrl, type Library as LibraryRow } from "@/lib/api";

const CITIES = ["Semua", "Jakarta Pusat", "Jakarta Selatan", "Depok", "Tangerang", "Bandung"];

function parseFacilities(raw: string): string[] {
  try {
    const arr = JSON.parse(raw || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

const facilityIcon = (f: string) => {
  if (f === "Wi-Fi") return <Wifi className="w-3.5 h-3.5" />;
  if (f === "Silent Room") return <Volume2 className="w-3.5 h-3.5" />;
  if (f === "Kafe") return <Coffee className="w-3.5 h-3.5" />;
  if (f === "Reservasi Online") return <CalendarCheck className="w-3.5 h-3.5" />;
  return null;
};

const JelajahPerpus = () => {
  const [rows, setRows] = useState<LibraryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState("Semua");

  useEffect(() => {
    api
      .getLibraries()
      .then((data) => setRows(data))
      .catch((e) => console.error("Gagal memuat perpustakaan:", e))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (city === "Semua" ? rows : rows.filter((l) => l.city === city)),
    [rows, city]
  );

  const openRoute = (spot: LibraryRow) => {
    const q =
      spot.maps_url && spot.maps_url.startsWith("http")
        ? spot.maps_url
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${spot.name} ${spot.address}`)}`;
    window.open(q, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen pt-24 pb-16 bg-background">
      <div className="container mx-auto px-4 space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium mb-4">
            <Library className="w-3.5 h-3.5" /> Rekomendasi Perpustakaan Jabodetabek & Bandung
          </div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Jelajah <span className="gradient-text">Perpustakaan</span>
          </h1>
          <p className="text-muted-foreground font-body text-sm mt-1">
            Temukan perpustakaan dan ruang baca terbaik di Jabodetabek & Bandung — lengkap dengan foto, jam buka, biaya, dan fasilitas.
          </p>
        </motion.div>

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

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-9 h-9 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filtered.map((spot, i) => {
              const facilities = parseFacilities(spot.facilities);
              const photo = resolveFileUrl(spot.photo_url);
              return (
                <motion.div
                  key={spot.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-2xl bg-[#18122b]/80 border border-white/10 backdrop-blur-xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[16/9] bg-gradient-to-br from-violet-900/40 to-slate-900 overflow-hidden">
                    {photo ? (
                      <img
                        src={photo}
                        alt={spot.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-violet-300/40">
                        <Library className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18122b] via-transparent to-transparent" />
                    <span
                      className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        spot.cost === "Gratis"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      }`}
                    >
                      {spot.cost}
                    </span>
                  </div>

                  <div className="p-5 flex flex-col gap-3 flex-grow">
                    <div>
                      <h3 className="font-heading font-bold text-lg text-foreground leading-snug">{spot.name}</h3>
                      <p className="text-xs text-violet-300/80 mt-0.5">{spot.city}</p>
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
                      {facilities.map((f) => (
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
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
            <p className="text-muted-foreground italic">Belum ada rekomendasi perpustakaan di kota ini.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default JelajahPerpus;
