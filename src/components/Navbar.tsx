import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Menu, X, User, LayoutDashboard, LogOut, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api, getCurrentUser, subscribeAuth, type User as UserType } from "@/lib/api";
import NotifBell from "@/components/NotifBell";
import { toast } from "sonner";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<UserType | null>(getCurrentUser());
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Validasi token sekali saat mount; jika tidak valid, bersihkan sesi.
    api.me().then((u) => {
      if (!u && getCurrentUser()) setUser(null);
    });
    return subscribeAuth(() => setUser(getCurrentUser()));
  }, []);

  const handleLogout = () => {
    api.logout();
    toast.success("Berhasil keluar");
    navigate("/");
  };

  const links = [
    { to: "/", label: "Beranda", tour: "nav-home" },
    { to: "/catalog", label: "Katalog", tour: "nav-catalog" },
    ...(user ? [{ to: "/dashboard", label: "Koleksi Saya", icon: LayoutDashboard, tour: "nav-library" }] : []),
    { to: "/pinjam-fisik", label: "Pinjam Fisik", tour: "nav-pinjam" },
    { to: "/jelajah-perpus", label: "Jelajah Perpus", tour: "nav-jelajah" },
    { to: "/jual-buku", label: "Jual Buku", tour: "nav-jual" },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-[hsl(var(--glass-border)/0.2)]">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-lg gradient-violet flex items-center justify-center glow-violet transition-shadow">
            <BookOpen className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-heading font-bold gradient-text">Leksika</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              data-tour={link.tour}
              className={`px-4 py-2 rounded-lg text-sm font-body font-medium transition-all duration-200 ${
                isActive(link.to)
                  ? "text-primary-foreground gradient-violet glow-violet"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={() => window.dispatchEvent(new Event("leksika:open-wizard"))}
            data-tour="help-btn"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title="Panduan Leksika"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          <NotifBell />
          {user ? (
            <div className="flex items-center gap-3 bg-secondary/50 pl-2 pr-4 py-1.5 rounded-full border border-border/50">
              <div className="w-8 h-8 rounded-full gradient-violet flex items-center justify-center text-white glow-violet">
                <User className="w-4 h-4" />
              </div>
              <span className="text-sm font-body font-medium">
                {user.full_name || "Pembaca"}
              </span>
              <button
                onClick={handleLogout}
                className="text-muted-foreground hover:text-destructive transition-colors ml-1"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-body font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="px-5 py-2 rounded-lg text-sm font-body font-semibold gradient-violet text-primary-foreground glow-violet hover:opacity-90 transition-opacity"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-foreground hover:bg-secondary transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass border-t border-[hsl(var(--glass-border)/0.2)] overflow-hidden"
          >
            <div className="container mx-auto px-4 py-4 flex flex-col gap-2">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  data-tour={link.tour}
                  onClick={() => setMobileOpen(false)}
                  className={`px-4 py-3 rounded-lg text-sm font-body font-medium transition-all ${
                    isActive(link.to)
                      ? "gradient-violet text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-semibold text-muted-foreground">Notifikasi</span>
                <NotifBell />
              </div>

              <button
                onClick={() => {
                  window.dispatchEvent(new Event("leksika:open-wizard"));
                  setMobileOpen(false);
                }}
                className="px-4 py-3 rounded-lg text-sm font-body font-medium text-muted-foreground hover:text-foreground hover:bg-secondary text-left flex items-center gap-2"
              >
                <HelpCircle className="w-4 h-4" /> Panduan Aplikasi
              </button>

              {user ? (
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileOpen(false);
                  }}
                  className="px-4 py-3 rounded-lg text-sm font-body font-semibold bg-destructive/10 text-destructive text-center mt-2 flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-3 rounded-lg text-sm font-body font-medium text-muted-foreground hover:text-foreground hover:bg-secondary text-center mt-2"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-3 rounded-lg text-sm font-body font-semibold gradient-violet text-primary-foreground text-center"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
