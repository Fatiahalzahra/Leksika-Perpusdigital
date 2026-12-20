import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CloudRain, Coffee, Music, Volume2, X, Play, Pause, ExternalLink } from "lucide-react";

type SoundId = "hujan" | "kafe" | "lofi";

const SOUNDS: { id: SoundId; label: string; icon: any }[] = [
  { id: "hujan", label: "Hujan", icon: CloudRain },
  { id: "kafe", label: "Kafe", icon: Coffee },
  { id: "lofi", label: "Lo-Fi", icon: Music },
];

const SPOTIFY_QUERIES: Record<SoundId, string> = {
  hujan: "rain sounds for reading",
  kafe: "cafe ambience",
  lofi: "lofi hip hop reading",
};

const AmbientSound = () => {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState<SoundId>("hujan");
  const [volume, setVolume] = useState(60);

  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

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

  const toggleSound = (type: SoundId) => {
    if (playing && active === type) {
      stop();
    } else {
      start(type);
    }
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

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="mb-3 w-64 rounded-2xl bg-[#18122b]/95 border border-white/10 backdrop-blur-xl p-4 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-300">Ambient Sound</p>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {SOUNDS.map((s) => {
                const Icon = s.icon;
                const isActive = playing && active === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => toggleSound(s.id)}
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
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">
              Suasana dibuat langsung di browser (Web Audio), tanpa file audio.
            </p>

            <a
              href={`https://open.spotify.com/search/${encodeURIComponent(SPOTIFY_QUERIES[active])}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl bg-[#1DB954]/15 border border-[#1DB954]/40 text-[#1DB954] text-xs font-semibold hover:bg-[#1DB954]/25 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Buka Playlist di Spotify
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        {playing && (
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
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#18122b]/90 border border-white/10 backdrop-blur-xl text-white text-sm font-semibold hover:border-violet-500/50 transition-colors shadow-lg"
          title="Ambient Sound"
        >
          {playing ? <Volume2 className="w-4 h-4 text-violet-300" /> : <Music className="w-4 h-4 text-violet-300" />}
          <span className="hidden sm:inline">{playing ? SOUNDS.find((s) => s.id === active)?.label : "Ambient"}</span>
        </button>
      </div>
    </div>
  );
};

export default AmbientSound;
