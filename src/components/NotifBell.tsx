import { useEffect, useState } from "react";
import { Bell, AlertTriangle, Clock } from "lucide-react";
import { api, getCurrentUser, subscribeAuth, type AppNotification, type User } from "@/lib/api";

const NotifBell = () => {
  const [user, setUser] = useState<User | null>(getCurrentUser());
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => subscribeAuth(() => setUser(getCurrentUser())), []);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    let alive = true;
    const load = () =>
      api
        .getNotifications()
        .then((n) => {
          if (alive) setItems(n);
        })
        .catch(() => {});
    load();
    const t = window.setInterval(load, 60000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [user]);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        data-tour="notif-bell"
        className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        title="Notifikasi"
      >
        <Bell className="w-5 h-5" />
        {items.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {items.length}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 max-w-[85vw] z-50 rounded-2xl bg-[#18122b] border border-white/10 shadow-xl p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-violet-300">Notifikasi</p>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada notifikasi.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {items.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 text-sm ${
                      n.level === "overdue"
                        ? "border-red-500/30 bg-red-500/10 text-red-200"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-100"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {n.level === "overdue" ? (
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                      )}
                      <p>{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default NotifBell;
