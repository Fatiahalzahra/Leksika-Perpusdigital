import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { completeSpotifyLogin, takeReturnPath } from "@/lib/spotify";

const SpotifyCallback = () => {
  const navigate = useNavigate();
  const [msg, setMsg] = useState("Menghubungkan ke Spotify...");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const err = params.get("error");
    const returnTo = takeReturnPath();

    if (err || !code) {
      setMsg(err ? `Spotify menolak login: ${err}` : "Kode otorisasi tidak ditemukan.");
      return;
    }

    completeSpotifyLogin(code).then((res) => {
      if (res.ok) {
        setOk(true);
        setMsg("Berhasil terhubung ke Spotify! Mengalihkan...");
        window.setTimeout(() => navigate(returnTo, { replace: true }), 1200);
      } else {
        setMsg(res.error || "Gagal terhubung ke Spotify.");
      }
    });
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#18122b] border border-white/10 p-8 text-center space-y-4">
        <h1 className="text-xl font-heading font-bold text-foreground">Hubungkan Spotify</h1>
        <p className={`text-sm ${ok ? "text-emerald-400" : "text-muted-foreground"}`}>{msg}</p>
        <button
          onClick={() => navigate("/", { replace: true })}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] text-white font-semibold text-sm hover:opacity-90"
        >
          Kembali ke Leksika
        </button>
      </div>
    </div>
  );
};

export default SpotifyCallback;
