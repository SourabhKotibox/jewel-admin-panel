import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

export default function MegaMenu({ menu }) {
  if (!menu.columns) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="absolute left-1/2 top-full -translate-x-1/2 bg-ivory border-t border-champagne/20 shadow-xl z-50 w-max max-w-2xl"
      >
        <div className="flex gap-4 py-4 px-4">
          <div className="flex gap-4">
            {menu.columns.map((col) => (
              <div key={col.heading} className="min-w-[80px]">
                <h4 className="text-noir font-display text-xs font-semibold mb-1.5 pb-1 border-b border-champagne/30">
                  {col.heading}
                </h4>
                <ul className="space-y-1">
                  {col.items.map((item) => (
                    <li key={item}>
                      <Link
                        to={"/shop"}
                        className="text-[11px] text-noir/70 hover:text-champagne-dark transition-colors link-underline whitespace-nowrap"
                      >
                        {item}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
