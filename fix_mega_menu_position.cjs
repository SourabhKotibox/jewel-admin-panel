const fs = require('fs');
let code = fs.readFileSync('src/components/Layout.jsx', 'utf8');

// 1. Remove the standalone AnimatePresence block at the bottom of the header
const standaloneMegaMenuRegex = /<AnimatePresence>\s*\{\s*activeMenu && \(\s*<MegaMenu[\s\S]*?\/>\s*\)\s*\}\s*<\/AnimatePresence>/;
code = code.replace(standaloneMegaMenuRegex, '');

// 2. Insert MegaMenu inside the nav link div
const navLinkDivRegex = /className="h-full flex items-center"\s*onMouseEnter=\{\(\) => setActiveMenu\(m\.label\)\}\s*>\s*<Link[\s\S]*?<\/Link>/;

const replacementDiv = `className="h-full flex items-center relative"
                  onMouseEnter={() => setActiveMenu(m.label)}
                >
                  <Link
                    to={shopPath(m.slug || m.label)}
                    className={\`text-sm uppercase tracking-wide transition-colors \${
                      activeMenu === m.label ? "text-champagne-dark" : "text-noir"
                    } hover:text-champagne-dark\`}
                  >
                    {m.label}
                  </Link>
                  <AnimatePresence>
                    {activeMenu === m.label && (
                      <MegaMenu
                        menu={m}
                        discoverLabel={layout.megaDiscoverLabel}
                        collectionSuffix={layout.megaCollectionSuffix}
                        onClose={() => setActiveMenu(null)}
                      />
                    )}
                  </AnimatePresence>`;

code = code.replace(navLinkDivRegex, replacementDiv);

fs.writeFileSync('src/components/Layout.jsx', code);
console.log('done');
