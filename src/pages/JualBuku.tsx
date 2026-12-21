import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Clock, ExternalLink, ShoppingBag, Loader2, Store } from "lucide-react";
import { api, resolveFileUrl, type Bookstore } from "@/lib/api";

const PREFERRED_CITIES = ["Jakarta Pusat", "Jakarta Selatan", "Depok", "Tangerang", "Bekasi", "Bogor", "Bandung"];

const JualBuku = () => {
  const [rows, setRows] = useState<Bookstore[]>([]);
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState("Semua");
  const [type, setType] = useState<"Semua" | "baru" | "bekas">("Semua");

  useEffect(() => {
    api
      .getBookstores()
      .then((data) => setRows(data))
      .catch((e) => console.error("Gagal memuat toko buku:", e))
      .finally(() => setLoading(false));
  }, []);

  const cities = useMemo(() => {
    const present = new Set(rows.map((r) => r.city).filter(Boolean));
    const ordered = PREFERRED_CITIES.filter((c) => present.has(c));
    const rest = Array.from(present).filter((c) => !PREFERRED_CITIES.includes(c));
    return ["Semua", ...ordered, ...rest];
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const okCity = city === "Semua" || r.city === city;
      const okType = type === "Semua" || r.type === type;
      return okCity && okType;
    });
  }, [rows, city, type]);

  const openRoute = (spot: Bookstore) => {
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
            <ShoppingBag className="w-3.5 h-3.5" /> Jual Buku — Jabodetabek & Bandung
          </div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Jual <span className="gradient-text">Buku</span>
          </h1>
          <p className="text-muted-foreground font-body text-sm mt-1">
            Toko buku bekas dan toko buku besar (seperti Gramedia) di wilayah Jabodetabek dan Bandung.
          </p>
        </motion.div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {["Semua", "baru", "bekas"].map((t) => (
              <button
                key={t}
                onClick={() => setType(t as any)}
                className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-medium transition-all border whitespace-nowrap ${
                  type === t
                    ? "bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white border-violet-400 shadow-lg shadow-violet-500/20"
                    : "bg-[#18122b]/60 text-muted-foreground border-white/5 hover:border-white/15"
                }`}
              >
                {t === "Semua" ? "Semua Jenis" : t === "baru" ? "Buku Baru" : "Buku Bekas"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                  city === c
                    ? "bg-violet-600/30 text-violet-200 border-violet-500/50"
                    : "bg-[#18122b]/60 text-muted-foreground border-white/5 hover:border-white/15"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-9 h-9 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
            <p className="text-muted-foreground italic">Belum ada toko buku di wilayah ini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filtered.map((spot, i) => {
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
                        <Store className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18122b] via-transparent to-transparent" />
                    <span
                      className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        spot.type === "bekas"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-violet-500/25 text-violet-200 border border-violet-400/30"
                      }`}
                    >
                      {spot.type === "bekas" ? "Buku Bekas" : "Buku Baru"}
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
                    {spot.description && (
                      <p className="text-sm text-muted-foreground">{spot.description}</p>
                    )}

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
      </div>
    </div>
  );
};

export default JualBuku;
