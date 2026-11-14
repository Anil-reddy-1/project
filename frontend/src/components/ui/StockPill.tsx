import { Check, AlertCircle, XCircle } from 'lucide-react';

interface StockPillProps {
  stock: number;
  lowThreshold?: number;
}

/** In stock / Only N left / Out of stock — text + icon, never colour alone. */
export function StockPill({ stock, lowThreshold = 20 }: StockPillProps) {
  if (!Number.isFinite(stock)) return null;
  const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold';
  if (stock <= 0) {
    return (
      <span className={`${base} bg-[#F6E1DC] text-[#8F2F22]`}>
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Out of stock
      </span>
    );
  }
  if (stock <= lowThreshold) {
    return (
      <span className={`${base} bg-[#FBEFD5] text-[#7A4E0C]`}>
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Only {stock} left
      </span>
    );
  }
  return (
    <span className={`${base} bg-[#E3F1EA] text-[#1B5A3F]`}>
      <Check className="h-3.5 w-3.5" aria-hidden="true" />
      In stock
    </span>
  );
}
