import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CloudRain, Coffee, Music, Volume2, X, Pause, ExternalLink, LogOut, CheckCircle2, Loader2 } from "lucide-react";
import {
  beginSpotifyLogin,
  disconnectSpotify,
  getSpotifyClientId,
  getSpotifyMe,
  getSpotifyRedirectUri,
  getToken,
  playOnSpotify,
  setSpotifyClientId,
} from "@/lib/spotify";

type SoundId = "hujan" | "kafe" | "lofi";

const SOUNDS: { id: SoundId; label: string; icon: any }[] = [
  { id: "hujan", label: "Hujan", icon: CloudRain },
  { id: "kafe", label: "Kafe", icon: Coffee },
  { id: "lofi", label: "Lo-Fi", icon: Music },
];

// Playlist publik Spotify (valid, sudah dicek lewat oEmbed Spotify)
const SPOTIFY_PLAYLISTS: Record<SoundId, string> = {
  hujan: "37i9dQZF1DX8ymr6UES7vc", // Rain Sounds
  kafe: "1JJgzNrj8GZhgPkGpKXI2s", // Jazz Cafe Playlist
  lofi: "08ni1Rm9VVY0ICswzquKF2", // lofi hip hop radio beats to relax/study to
};

const AmbientSound = () => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"spotify" | "lokal">("spotify");
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState<SoundId>("hujan");
  const [volume, setVolume] = useState(60);

  // Spotify akun pribadi
  const [me, setMe] = useState<{ name?: string; product?: string } | null>(null);
  const [savedId, setSavedId] = useState(getSpotifyClientId());
  const [clientIdInput, setClientIdInput] = useState(getSpotifyClientId());
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  /* ---------- Suara lokal (Web Audio) ---------- */
  const stop = () => {
    if (srcRef.current) {
      try {
        srcRef.current.stop();
      } catch {
        /* sudah berhenti */
      }
      srcRef.current = null;
    }
    setPlaying(false);
  };

  const start = (type: SoundId) => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!ctxRef.current) ctxRef.current = new Ctx();
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      stop();

      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      if (type === "hujan") {
        filter.type = "highpass";
        filter.frequency.value = 700;
      } else if (type === "kafe") {
        filter.type = "lowpass";
        filter.frequency.value = 650;
      } else {
        filter.type = "lowpass";
        filter.frequency.value = 320;
      }

      const gain = ctx.createGain();
      gain.gain.value = (volume / 100) * 0.35;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      srcRef.current = src;
      gainRef.current = gain;
      setActive(type);
      setPlaying(true);
    } catch (e) {
      console.error("AmbientSound error:", e);
    }
  };

  /* ---------- Cek koneksi Spotify ---------- */
  useEffect(() => {
    if (!getToken()) return;
    let alive = true;
    getSpotifyMe().then((res) => {
      if (!alive) return;
      if (res.ok) {
        setMe({ name: res.data?.display_name, product: res.data?.product });
      } else if (res.status === 401) {
        disconnectSpotify();
        setMe(null);
      }
    });
    return () => {
      alive = false;
    };
  }, [open]);

  const connectSpotify = async () => {
    if (!getSpotifyClientId()) {
      if (!clientIdInput.trim()) {
        setStatus("Tempel Client ID Spotify dulu.");
        return;
      }
      setSpotifyClientId(clientIdInput);
      setSavedId(getSpotifyClientId());
    }
    setBusy(true);
    const res = await beginSpotifyLogin();
    if (!res.ok) {
      setBusy(false);
      setStatus(res.error || "Gagal memulai login Spotify.");
    }
  };

  const disconnect = () => {
    disconnectSpotify();
    setMe(null);
    setStatus("Terputus dari Spotify.");
  };

  const playViaSpotify = async (type: SoundId) => {
    setBusy(true);
    setStatus("Menghubungi Spotify...");
    const res = await playOnSpotify(`spotify:playlist:${SPOTIFY_PLAYLISTS[type]}`);
    setBusy(false);
    const label = SOUNDS.find((s) => s.id === type)?.label || "";
    if (res.ok) {
      setStatus(`Memutar "${label}" di akun Spotify kamu.`);
    } else if (res.status === 403) {
      setStatus("Akun Spotify Free belum bisa dikontrol dari luar. Buka aplikasi/web Spotify lalu pakai tombol di bawah.");
    } else if (res.status === 404) {
      setStatus("Tidak ada perangkat Spotify aktif. Buka aplikasi atau web Spotify dulu, lalu coba lagi.");
    } else {
      setStatus(res.error || "Gagal memutar di Spotify.");
    }
  };

  const selectSound = (type: SoundId) => {
    if (mode === "lokal") {
      if (playing && active === type) {
        stop();
        return;
      }
      start(type);
      return;
    }
    setActive(type);
    if (me) void playViaSpotify(type);
    else setStatus("Hubungkan akun Spotify dulu untuk memutar langsung di akunmu.");
  };

  const switchMode = (m: "spotify" | "lokal") => {
    if (m === "spotify") stop();
    setMode(m);
    setStatus("");
  };

  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = (volume / 100) * 0.35;
  }, [volume]);

  useEffect(() => {
    return () => {
      stop();
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playlistId = SPOTIFY_PLAYLISTS[active];
  const activeLabel = SOUNDS.find((s) => s.id === active)?.label || "";

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="mb-3 w-80 max-w-[90vw] max-h-[80vh] overflow-y-auto rounded-2xl bg-[#18122b]/95 border border-white/10 backdrop-blur-xl p-4 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-300">Ambient Sound</p>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5 border border-white/10 mb-3">
              <button
                onClick={() => switchMode("spotify")}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  mode === "spotify" ? "bg-[#1DB954] text-black" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Spotify
              </button>
              <button
                onClick={() => switchMode("lokal")}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  mode === "lokal" ? "bg-violet-600 text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Suara Lokal
              </button>
            </div>

            {mode === "spotify" && (
              <>
                {me ? (
                  <div className="mb-3 rounded-xl border border-[#1DB954]/30 bg-[#1DB954]/10 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[#1DB954] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1DB954] truncate">Terhubung ke Spotify</p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {me.name || "Akun Spotify"}
                            {me.product ? ` · ${me.product}` : ""}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={disconnect}
                        title="Putuskan"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mb-3 rounded-xl border border-white/10 bg-white/5 p-3 space-y-2">
                    <p className="text-[11px] text-muted-foreground">
                      Hubungkan akun Spotify-mu supaya tombol di bawah langsung memutar di aplikasi/web Spotify pribadimu.
                    </p>
                    {savedId ? (
                      <button
                        onClick={connectSpotify}
                        disabled={busy}
                        className="w-full py-2 rounded-xl bg-[#1DB954] text-black text-xs font-bold hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-1.5"
                      >
                        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Hubungkan akun Spotify
                      </button>
                    ) : (
                      <>
                        <input
                          value={clientIdInput}
                          onChange={(e) => setClientIdInput(e.target.value)}
                          placeholder="Tempel Spotify Client ID"
                          className="w-full p-2 rounded-lg bg-white/5 border border-white/10 text-xs text-foreground outline-none focus:border-[#1DB954]/60"
                        />
                        <button
                          onClick={() => {
                            if (!clientIdInput.trim()) return;
                            setSpotifyClientId(clientIdInput);
                            setSavedId(getSpotifyClientId());
                            setStatus("Client ID tersimpan. Klik 'Hubungkan akun Spotify'.");
                          }}
                          className="w-full py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-foreground hover:bg-white/15"
                        >
                          Simpan Client ID
                        </button>
                      </>
                    )}
                    <details className="text-[10px] text-muted-foreground">
                      <summary className="cursor-pointer select-none">Cara dapat Client ID (1 menit)</summary>
                      <ol className="list-decimal pl-4 mt-1 space-y-0.5">
                        <li>Buka developer.spotify.com/dashboard lalu login.</li>
                        <li>Create app (isi bebas, pilih Web API).</li>
                        <li>
                          Redirect URI: <code className="break-all text-violet-200">{getSpotifyRedirectUri()}</code>
                        </li>
                        <li>Copy Client ID → tempel di atas → Simpan → Hubungkan.</li>
                      </ol>
                    </details>
                  </div>
                )}
              </>
            )}

            {status && <p className="text-[10px] text-violet-200 mb-2 leading-snug">{status}</p>}

            <div className="grid grid-cols-3 gap-2 mb-3">
              {SOUNDS.map((s) => {
                const Icon = s.icon;
                const isActive = mode === "spotify" ? active === s.id : playing && active === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => selectSound(s.id)}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-[11px] font-semibold transition-all ${
                      isActive
                        ? "bg-violet-600/25 border-violet-500/60 text-violet-100"
                        : "bg-white/5 border-white/10 text-muted-foreground hover:border-white/20"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {s.label}
                  </button>
                );
              })}
            </div>

            {mode === "spotify" ? (
              <>
                {!me && (
                  <>
                    <p className="text-[10px] text-muted-foreground mb-2">
                      Atau putar lewat player Spotify (tanpa login):
                    </p>
                    <iframe
                      key={active}
                      title={`Spotify — ${activeLabel}`}
                      src={`https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`}
                      width="100%"
                      height="152"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="rounded-xl border-0"
                    />
                  </>
                )}

                <a
                  href={`spotify:playlist:${playlistId}`}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/40 text-[#1DB954] text-xs font-semibold hover:bg-[#1DB954]/25 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Buka di aplikasi Spotify
                </a>
                <a
                  href={`https://open.spotify.com/playlist/${playlistId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 block text-center text-[10px] text-muted-foreground hover:text-foreground underline"
                >
                  atau buka di web Spotify
                </a>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-violet-300 shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-full accent-violet-500"
                    aria-label="Volume"
                  />
                  {playing && (
                    <button
                      onClick={stop}
                      className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white hover:border-white/25"
                      title="Jeda suara"
                    >
                      <Pause className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">
                  Suasana dibuat langsung di browser (Web Audio), tanpa file audio.
                </p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        {mode === "lokal" && playing && (
          <button
            onClick={stop}
            className="p-3 rounded-full bg-[#18122b]/90 border border-white/10 text-white hover:border-white/25 transition-colors"
            title="Jeda suara"
          >
            <Pause className="w-4 h-4" />
          </button>
        )}
      <button
        onClick={() => setOpen((o) => !o)}
        data-tour="ambient-btn"
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#18122b]/90 border border-white/10 backdrop-blur-xl text-white text-sm font-semibold hover:border-violet-500/50 transition-colors shadow-lg"
        title="Ambient Sound"
      >
          <Music className="w-4 h-4 text-violet-300" />
          <span className="hidden sm:inline">{mode === "lokal" && playing ? activeLabel : "Ambient"}</span>
        </button>
      </div>
    </div>
  );
};

export default AmbientSound;
