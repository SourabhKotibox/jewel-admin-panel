const fs = require('fs');
let code = fs.readFileSync('src/components/layout/Navbar.jsx', 'utf8');

const standaloneMegaMenuRegex = /\{\/\* Mega menu \*\/\}\s*<AnimatePresence>\s*\{activeMenu &&[\s\S]*?<\/AnimatePresence>/;
code = code.replace(standaloneMegaMenuRegex, '');

const navLinkDivRegex = /className="h-full flex items-center"\s*onMouseEnter=\{\(\) => setActiveMenu\(menu\.label\)\}\s*>\s*<Link[\s\S]*?<\/Link>/;

const replacementDiv = `className="h-full flex items-center relative"
                    onMouseEnter={() => setActiveMenu(menu.label)}
                  >
                    <Link
                      to={"/shop"}
                      className={\`text-sm uppercase tracking-wide transition-colors whitespace-nowrap \${
                        activeMenu === menu.label ? "text-champagne-dark" : "text-noir"
                      } hover:text-champagne-dark\`}
                    >
                      {menu.label}
                    </Link>
                    <AnimatePresence>
                      {activeMenu === menu.label && navMenu.find((m) => m.label === activeMenu)?.columns && (
                        <MegaMenu menu={navMenu.find((m) => m.label === activeMenu)} />
                      )}
                    </AnimatePresence>`;

code = code.replace(navLinkDivRegex, replacementDiv);

fs.writeFileSync('src/components/layout/Navbar.jsx', code);
console.log('done');
