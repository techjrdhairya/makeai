import React from 'react';

/**
 * Make brand logo — use this in EVERY Make site so tile, gradient and wordmark never drift.
 *
 *   <MakeLogo product="QR"       glyph={<QrGlyph />} showText />   → "MakeQR"
 *   <MakeLogo product="Transfer" glyph={<DocGlyph />} showText />  → "MakeTransfer"
 *   <MakeLogo showText />                                          → "Make" (parent brand)
 *
 * `glyph` = white SVG children drawn in a 512×512 box (see logos/product-icon-template.svg).
 * Omit it to get the parent "M" mark.
 */
interface MakeLogoProps {
  product?: string;            // "QR", "Transfer", ...  (omit for parent brand)
  glyph?: React.ReactNode;     // white shapes, 512×512 coordinate space
  spark?: boolean;             // small amber spark, top-right (default true)
  showText?: boolean;
  className?: string;          // size of the tile, e.g. "h-9 w-9"
}

export const MakeLogo: React.FC<MakeLogoProps> = ({
  product = '', glyph, spark = true, showText = false, className = 'h-9 w-9',
}) => {
  const id = React.useId().replace(/:/g, '');
  const name = `Make${product}`;
  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      <svg viewBox="0 0 512 512" fill="none" className={className} role="img" aria-label={name}>
        <defs>
          <linearGradient id={`mg-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4f46e5" />
            <stop offset=".55" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#db2777" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="120" fill={`url(#mg-${id})`} />
        {glyph ?? (
          <path d="M136 372V150l120 132 120-132v222" stroke="#fff" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {spark && <path d="M388 92l15 35 35 15-35 15-15 35-15-35-35-15 35-15z" fill="#fbbf24" />}
      </svg>
      {showText && (
        <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{name}</span>
      )}
    </span>
  );
};

export default MakeLogo;
