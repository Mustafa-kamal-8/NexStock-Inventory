import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export const AsyncSelect = ({ endpoint, placeholder, name }: any) => {
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const [options, setOptions] = useState<any[]>([]);
    const [selected, setSelected] = useState<any>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: any) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const handler = setTimeout(async () => {
            if (!search.trim()) { setOptions([]); return; }
            try {
                const res = await fetch(`http://localhost:8000/api/${endpoint}?search=${encodeURIComponent(search)}`);
                const json = await res.json();
                if (json.success) setOptions(json.data.slice(0, 10)); // Max 10 results for performant DOM
            } catch (e) { }
        }, 300);
        return () => clearTimeout(handler);
    }, [search, endpoint]);

    return (
        <div className="relative" ref={wrapperRef}>
            {selected ? (
                <div className="flex items-center justify-between w-full px-3 py-2 border border-green-300 bg-green-50 rounded-lg text-sm">
                    <span className="font-medium text-green-800 truncate">{selected.name} {selected.sku ? `(${selected.sku})` : ''}</span>
                    <button type="button" onClick={() => { setSelected(null); setSearch(''); }} className="text-green-600 hover:text-green-800"><X className="h-4 w-4" /></button>
                    <input type="hidden" name={name} value={selected.id} />
                </div>
            ) : (
                <>
                    <input
                        type="text"
                        required
                        placeholder={placeholder}
                        value={search}
                        onChange={e => { setSearch(e.target.value); setOpen(true); }}
                        onFocus={() => { if (search) setOpen(true); }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    {open && options.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                            {options.map(opt => (
                                <div
                                    key={opt.id}
                                    className="px-4 py-2 hover:bg-indigo-50 cursor-pointer border-b border-gray-50 last:border-0"
                                    onClick={() => { setSelected(opt); setOpen(false); }}
                                >
                                    <div className="text-sm font-medium text-gray-900">{opt.name}</div>
                                    {opt.sku && <div className="text-xs text-gray-500">{opt.sku || opt.location}</div>}
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
