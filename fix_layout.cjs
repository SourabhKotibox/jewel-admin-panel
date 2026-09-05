const fs = require('fs');
let code = fs.readFileSync('src/components/Layout.jsx', 'utf8');

const startIndex = code.indexOf('function MegaMenu({ menu, discoverLabel, collectionSuffix, onClose }) {');
const endIndex = code.indexOf('function MobileMenu({ open, onClose, menu }) {', startIndex);

if (startIndex !== -1 && endIndex !== -1) {
  const newMegaMenu = `function MegaMenu({ menu, discoverLabel, collectionSuffix, onClose }) {
  if (!menu?.columns) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="absolute left-1/2 top-full -translate-x-1/2 w-max max-w-4xl bg-ivory border-t border-champagne/20 shadow-xl z-50 rounded-b-md"
    >
      <div className="flex gap-10 py-6 px-8">
        {menu.columns.map((col) => (
          <div key={col.heading} className="min-w-[120px]">
            <h4 className="text-noir font-display text-sm font-semibold mb-3 pb-1.5 border-b border-champagne/30">
              {col.heading}
            </h4>
            <ul className="space-y-2">
              {(col.items || []).map((item) => (
                <li key={item}>
                  <Link
                    to={shopPath(item)}
                    onClick={onClose}
                    className="text-xs text-noir/70 hover:text-champagne-dark transition-colors link-underline whitespace-nowrap"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

`;

  code = code.substring(0, startIndex) + newMegaMenu + code.substring(endIndex);
  fs.writeFileSync('src/components/Layout.jsx', code);
  console.log('Successfully replaced MegaMenu');
} else {
  console.log('Could not find boundaries');
}
