import { categories } from "@/lib/mockData";
import { motion } from "framer-motion";

interface CategoryFilterProps {
  active: string;
  onChange: (id: string) => void;
}

const CategoryFilter = ({ active, onChange }: CategoryFilterProps) => {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-hidden pb-2">
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onChange(cat.id)}
          className="relative px-4 py-2 rounded-full text-sm font-body font-medium whitespace-nowrap transition-colors"
        >
          {active === cat.id && (
            <motion.div
              layoutId="activeCategory"
              className="absolute inset-0 gradient-violet rounded-full glow-violet"
              transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
            />
          )}
          <span
            className={`relative z-10 ${
              active === cat.id ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat.label}
          </span>
        </button>
      ))}
    </div>
  );
};

export default CategoryFilter;
