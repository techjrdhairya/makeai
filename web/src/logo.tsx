import { MakeLogo } from './MakeLogo';
export const glyph = (
  <g stroke="#fff" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d="M148 180h176a28 28 0 0 1 28 28v94a28 28 0 0 1-28 28H236l-60 52v-52h-28a28 28 0 0 1-28-28v-94a28 28 0 0 1 28-28z" />
    <path d="M200 255h.01M256 255h.01M312 255h.01" />
  </g>
);
export const Logo = ({ className }: { className?: string }) => <MakeLogo product="AI" glyph={glyph} showText className={className} />;
