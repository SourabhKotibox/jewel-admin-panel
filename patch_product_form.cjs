const fs = require('fs');
let code = fs.readFileSync('src/admin/pages/ProductForm.jsx', 'utf8');

if (!code.includes('MultiSelectDropdown')) {
  // Insert MultiSelectDropdown before export default function ProductForm
  const componentStr = `function MultiSelectDropdown({ options, selectedIds, onToggle, placeholder }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selectedLabels = selectedIds.map(id => {
    const opt = options.find(o => String(o.id) === String(id));
    return opt ? (opt.label || opt.name) : null;
  }).filter(Boolean);

  return (
    <div className="relative" ref={ref}>
      <div
        className={\`w-full bg-ivory border px-4 py-2.5 text-sm outline-none cursor-pointer flex justify-between items-center transition-colors rounded-sm \${open ? "border-champagne ring-1 ring-champagne/30" : "border-champagne/25 hover:border-champagne/60"}\`}
        onClick={() => setOpen(!open)}
      >
        <div className="truncate pr-4 text-noir/80 flex gap-1.5 flex-wrap">
          {selectedLabels.length > 0 ? (
            selectedLabels.map((lbl, idx) => (
              <span key={idx} className="bg-champagne/10 text-champagne-dark border border-champagne/20 px-2 py-0.5 rounded-sm text-xs font-medium">
                {lbl}
              </span>
            ))
          ) : (
            <span className="text-noir/35">{placeholder}</span>
          )}
        </div>
        <ChevronDown size={16} className={\`text-noir/40 transition-transform shrink-0 \${open ? "rotate-180" : ""}\`} />
      </div>
      
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-champagne/30 shadow-xl max-h-60 overflow-y-auto rounded-sm">
          {options.map(opt => {
            const checked = selectedIds.includes(String(opt.id));
            return (
              <label key={opt.id} className={\`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors \${checked ? 'bg-champagne/5' : 'hover:bg-stone-50'}\`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(opt)}
                  className="accent-champagne w-4 h-4 cursor-pointer"
                />
                <span className={\`text-sm \${checked ? 'text-champagne-dark font-medium' : 'text-noir/80'}\`}>{opt.label || opt.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

`;

  const insertIndex = code.indexOf('export default function ProductForm');
  code = code.substring(0, insertIndex) + componentStr + code.substring(insertIndex);
  
  // also need to import React if useRef is used this way. Actually we can just import useRef.
  code = code.replace(/import \{ useEffect, useMemo, useState \} from "react";/, 'import React, { useEffect, useMemo, useState, useRef } from "react";');
}

// Now replace the categories render
const startMarker = '<label className={labelClass}>Categories *</label>';
const endMarker = '</div>\n              {selectedCategory && (';

const startIndex = code.indexOf(startMarker);
const endIndex = code.indexOf(endMarker, startIndex);

if (startIndex !== -1 && endIndex !== -1) {
  const newCatHtml = `<label className={labelClass}>Categories *</label>
              <div className="mt-1">
                <MultiSelectDropdown 
                  options={meta.categories} 
                  selectedIds={form.categoryIds} 
                  placeholder="Select categories..."
                  onToggle={(c) => onCategoryToggle(c.id, c.name || c.label, c.jewelryType, c.variantAttribute)}
                />
              </div>
              {selectedCategory && (`;
              
  code = code.substring(0, startIndex) + newCatHtml + code.substring(endIndex + endMarker.length);
  fs.writeFileSync('src/admin/pages/ProductForm.jsx', code);
  console.log('Successfully updated categories UI in ProductForm.jsx');
} else {
  console.log('Could not find categories section');
}
