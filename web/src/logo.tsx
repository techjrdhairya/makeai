import { MakeLogo } from './MakeLogo';
// Chat bubble with an AI sparkle cut out of it (white shapes in the 512x512 tile)
export const glyph = (
  <>
    <defs>
      <mask id="mkai-star"><rect width="512" height="512" fill="#fff" /><path d="M224 208l13 37 37 13-37 13-13 37-13-37-37-13 37-13z" fill="#000" /></mask>
    </defs>
    <g mask="url(#mkai-star)" fill="#fff" stroke="#fff" strokeWidth="12" strokeLinejoin="round">
      <rect x="102" y="182" width="244" height="152" rx="44" />
      <path d="M152 326h84l-76 70z" />
    </g>
  </>
);
export const Logo = ({ className }: { className?: string }) => <MakeLogo product="AI" glyph={glyph} showText className={className} />;
