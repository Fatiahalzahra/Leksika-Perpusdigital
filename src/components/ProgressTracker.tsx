import { motion } from "framer-motion";

interface ProgressTrackerProps {
  pagesRead: number;
  targetPages: number; // <--- Tambahkan baris ini agar error hilang
}

const ProgressTracker = ({ pagesRead, targetPages }: ProgressTrackerProps) => {
  // Hitung persentase (maksimal 100%)
  const percentage = Math.min(Math.round((pagesRead / targetPages) * 100), 100);
  
  // Hitung sisa halaman
  const remaining = Math.max(targetPages - pagesRead, 0);

  return (
    <div className="glass-card p-6 relative overflow-hidden">
      <div className="relative z-10">
        <h3 className="text-lg font-bold text-foreground mb-4">Progres Membaca</h3>
        
        {/* Lingkaran Progres */}
        <div className="flex justify-center mb-6">
          <div className="relative w-32 h-32">
            <svg className="w-full h-full" viewBox="0 0 100 100">
              {/* Lingkaran Background */}
              <circle
                className="text-white/10 stroke-current"
                strokeWidth="8"
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
              ></circle>
              {/* Lingkaran Progres Aktif */}
              <motion.circle
                className="text-primary stroke-current"
                strokeWidth="8"
                strokeLinecap="round"
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                initial={{ strokeDasharray: "0 251" }}
                animate={{ strokeDasharray: `${(percentage * 251) / 100} 251` }}
                transition={{ duration: 1, ease: "easeOut" }}
              ></motion.circle>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-foreground">{percentage}%</span>
              <span className="text-[10px] text-muted-foreground uppercase">Progres</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Sudah dibaca:</span>
            <span className="font-bold text-foreground">{pagesRead} hlm</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Sisa halaman:</span>
            <span className="font-bold text-primary">{remaining} hlm</span>
          </div>
        </div>
      </div>
      
      {/* Background Decor */}
      <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-primary/10 rounded-full blur-2xl" />
    </div>
  );
};

export default ProgressTracker;