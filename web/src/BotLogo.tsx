import { useRef, useState } from 'react';
import { Bot, BookOpen, Briefcase, Building2, Code2, Coffee, GraduationCap, Headphones, Heart, Home, Leaf, Music, Plane, ShoppingBag, Sparkles, Stethoscope, Utensils, X, Upload, type LucideIcon } from 'lucide-react';

/** A chatbot's logo is stored as one short string: "" (first letter), "icon:<name>:<colour number>" or a small image as a data URL. */
export const ICONS: Record<string, LucideIcon> = { bot: Bot, school: GraduationCap, book: BookOpen, heart: Heart, shop: ShoppingBag, food: Utensils, coffee: Coffee, work: Briefcase, health: Stethoscope, travel: Plane, music: Music, home: Home, code: Code2, spark: Sparkles, audio: Headphones, company: Building2, nature: Leaf };
export const COLORS: [string, string][] = [['#4f46e5', '#db2777'], ['#2563eb', '#06b6d4'], ['#059669', '#84cc16'], ['#ea580c', '#f59e0b'], ['#dc2626', '#f472b6'], ['#7c3aed', '#3b82f6'], ['#0f172a', '#475569'], ['#0d9488', '#22c55e']];

const parse = (logo?: string) => { const m = /^icon:([a-z0-9-]+):(\d+)$/.exec(logo || ''); return m && ICONS[m[1]] ? { name: m[1], color: Math.min(Number(m[2]), COLORS.length - 1) } : null; };
const bg = (i: number) => `linear-gradient(135deg, ${COLORS[i][0]}, ${COLORS[i][1]})`;

export function BotAvatar({ logo, name, className = 'h-10 w-10' }: { logo?: string; name: string; className?: string }) {
  if (logo?.startsWith('data:image/')) return <img src={logo} alt="" className={`${className} rounded-full object-cover shrink-0 bg-slate-100`} />;
  const ic = parse(logo), Icon = ic && ICONS[ic.name];
  return (
    <span className={`${className} rounded-full grid place-items-center text-white font-extrabold shrink-0 ${ic ? '' : 'make-gradient'}`} style={ic ? { background: bg(ic.color) } : undefined}>
      {Icon ? <Icon className="h-1/2 w-1/2" /> : (name.trim()[0] || '?').toUpperCase()}
    </span>
  );
}

/** Browser tab icon for a chatbot: its own picture, or its colours with the first letter. */
export function faviconFor(logo: string | undefined, name: string): { href: string; type: string } {
  if (logo?.startsWith('data:image/')) return { href: logo, type: logo.slice(5, logo.indexOf(';')) };
  const ic = parse(logo), [a, b] = COLORS[ic ? ic.color : 0], letter = (name.trim()[0] || '?').toUpperCase().replace(/[<>&"']/g, '•');
  return { type: 'image/svg+xml', href: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="32" y="45" font-size="34" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">${letter}</text></svg>`) };
}

/** Shrinks a picked picture to a small square (centre-cropped) so it can be saved with the chatbot. */
async function shrink(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Use a PNG, JPG or WebP picture.');
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height), sx = (bmp.width - side) / 2, sy = (bmp.height - side) / 2;
  for (const size of [256, 192, 128]) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d')!;
    for (const [type, q] of [['image/webp', 0.85], ['image/jpeg', 0.85]] as const) {
      g.clearRect(0, 0, size, size);
      if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); }
      g.drawImage(bmp, sx, sy, side, side, 0, 0, size, size);
      const blob = await new Promise<Blob | null>(r => c.toBlob(r, type, q));
      if (blob && blob.type === type && blob.size <= 80_000) return await new Promise<string>((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = () => no(new Error('Could not read the picture')); fr.readAsDataURL(blob); });
    }
  }
  throw new Error('Could not make that picture small enough. Try another.');
}

export function LogoPicker({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  const cur = parse(value), [err, setErr] = useState(''), [busy, setBusy] = useState(false), pick = useRef<HTMLInputElement>(null);
  const color = cur?.color ?? 0;
  return (
    <div className="block text-sm font-semibold">Logo <span className="font-normal text-slate-500">(optional)</span>
      <div className="mt-1.5 flex items-center gap-3">
        <BotAvatar logo={value} name={name || '?'} className="h-14 w-14 text-xl" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="make-btn make-btn-secondary" disabled={busy} onClick={() => pick.current?.click()}><Upload className="h-4 w-4" />{busy ? 'Preparing…' : 'Upload image'}</button>
          {value && <button type="button" className="make-btn make-btn-ghost" onClick={() => { setErr(''); onChange(''); }}><X className="h-4 w-4" />Remove</button>}
        </div>
        <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async e => {
          const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
          setErr(''); setBusy(true); try { onChange(await shrink(f)); } catch (x: any) { setErr(x.message); } setBusy(false);
        }} />
      </div>
      <p className="text-xs font-normal text-slate-500 mt-2">Or pick an icon:</p>
      <div className="mt-1.5 grid grid-cols-6 sm:grid-cols-9 gap-1.5">
        {Object.entries(ICONS).map(([k, Icon]) => (
          <button key={k} type="button" aria-label={k} aria-pressed={cur?.name === k} onClick={() => onChange(`icon:${k}:${color}`)}
            className={`h-10 rounded-xl grid place-items-center border ${cur?.name === k ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}><Icon className="h-5 w-5" /></button>
        ))}
      </div>
      {cur && <div className="mt-2 flex gap-2" aria-label="Icon colour">
        {COLORS.map((_, i) => <button key={i} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={color === i} onClick={() => onChange(`icon:${cur.name}:${i}`)}
          className={`h-7 w-7 rounded-full ${color === i ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900' : ''}`} style={{ background: bg(i) }} />)}
      </div>}
      {err && <p className="text-xs text-rose-600 mt-1.5" role="alert">{err}</p>}
    </div>
  );
}
