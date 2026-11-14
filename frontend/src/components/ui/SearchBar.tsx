import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  icon?: React.ReactNode;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
  icon,
}: SearchBarProps) {
  return (
    <div className={`relative group ${className}`}>
      {icon ? (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center text-ink-3">
          {icon}
        </span>
      ) : (
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-3 pointer-events-none" />
      )}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-10 pl-9 pr-8 bg-surface border border-line text-ink rounded-ctl text-sm placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all shadow-sm"
        placeholder={placeholder}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3 hover:text-ink transition-colors"
          type="button"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
