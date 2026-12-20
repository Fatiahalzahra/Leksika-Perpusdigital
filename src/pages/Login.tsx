import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Eye, EyeOff, Mail, User, Lock } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "@/lib/api";
import { toast } from "sonner";

const Login = () => {
  const location = useLocation();
  const [isRegister, setIsRegister] = useState(location.pathname === "/register");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  const navigate = useNavigate();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        await api.signup({ email, password, full_name: fullName });
        toast.success("Pendaftaran berhasil! Kamu sudah masuk.");
        navigate("/dashboard");
      } else {
        await api.login({ email, password });
        toast.success("Selamat datang kembali!");
        navigate("/dashboard");
      }
    } catch (err: any) {
      toast.error(err?.message || "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-12 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md mx-4"
      >
        <div className="glass-card p-8 space-y-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-xl gradient-violet flex items-center justify-center glow-violet mx-auto mb-4">
              <BookOpen className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-heading font-bold text-foreground">
              {isRegister ? "Daftar di Leksika" : "Masuk ke Leksika"}
            </h1>
            <p className="text-sm text-muted-foreground font-body mt-1">
              {isRegister ? "Buat akun untuk akses penuh" : "Selamat datang kembali"}
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleAuth}>
            {isRegister && (
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Nama Lengkap"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-lg bg-secondary text-foreground font-body text-sm border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                  required
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-secondary text-foreground font-body text-sm border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Kata Sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-3 rounded-lg bg-secondary text-foreground font-body text-sm border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg gradient-violet text-primary-foreground font-body font-semibold text-sm glow-violet hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading ? "Sedang Memproses..." : isRegister ? "Daftar" : "Masuk"}
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={() => {
                const next = !isRegister;
                setIsRegister(next);
                navigate(next ? "/register" : "/login");
              }}
              className="text-sm text-muted-foreground font-body hover:text-primary transition-colors"
            >
              {isRegister ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
