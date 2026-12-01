import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  label: string;
  value: string;
  options: SelectOption[];
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function SearchableSelect({
  label,
  value,
  options,
  placeholder,
  searchPlaceholder,
  emptyText = 'No verified matches found',
  disabled,
  onChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(() => options.find((o) => o.value === value), [options, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
        {label}
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        className="group btn-hover flex w-full items-center justify-between gap-2 rounded-lg border border-[#D4DDD6] bg-white px-3.5 py-2.5 text-left text-sm font-medium text-[#1A201C] shadow-xs hover:border-[#1E6B43] hover:bg-[#FAFDFB] focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/15 disabled:cursor-not-allowed disabled:bg-[#F1F4F1] disabled:text-[#88968D] dark:hover:border-white dark:hover:bg-neutral-900"
      >
        <span className="truncate">
          {selected ? selected.label : <span className="text-[#7D8C82]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5F6E64] transition-transform duration-200 group-hover:text-[#1E6B43] ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full min-w-[240px] rounded-xl border border-[#D4DDD6] bg-white p-1.5 shadow-xl">
          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#7D8C82]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder || `Search ${label.toLowerCase()}...`}
              className="w-full rounded-lg border border-[#E2E8E3] bg-[#F8FAF8] py-1.5 pl-8 pr-3 text-xs text-[#1A201C] placeholder:text-[#88968D] focus:border-[#1E6B43] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#7D8C82]">{emptyText}</div>
            ) : (
              filtered.map((opt) => {
                const isActive = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-150 ${
                      isActive
                        ? 'bg-[#EAF4EE] font-semibold text-[#113825] dark:bg-white dark:!text-black'
                        : 'text-[#1A201C] hover:translate-x-0.5 hover:bg-[#EFF6F1] dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="truncate text-[10px] text-[#6B7A70]">{opt.sublabel}</div>
                      )}
                    </div>
                    {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
