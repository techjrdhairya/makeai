import { useEffect, useState } from 'react';
import { BookOpen, Check, Code2, Link2, MessageSquareText, Pencil, ShieldCheck, Smartphone, Sun, Upload } from 'lucide-react';
import { MakeLogo } from './MakeLogo';
import { glyph } from './logo';
import { Builder } from './Builder';
import { Link, go } from './router';
import { useAuth } from './auth';
import { GoogleButton } from './GoogleButton';
import { api, API } from './api';
import { templates } from './templates';

export const useTitle = (t: string) => useEffect(() => { document.title = t ? `${t} · MakeAI` : 'MakeAI · Make a chatbot from your content'; }, [t]);
const Page = ({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) => {
  useTitle(title);
  return (<div className="max-w-3xl mx-auto px-4 py-6 sm:py-10"><h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
    {lead && <p className="mt-2 text-lg text-slate-600 dark:text-slate-300">{lead}</p>}<div className="mt-6 space-y-4">{children}</div></div>);
};
const P = ({ children }: { children: React.ReactNode }) => <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{children}</p>;
const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-xl font-bold pt-2">{children}</h2>;

const steps = [
  { Icon: Pencil, t: 'Name it', d: 'Give your chatbot a name and pick its link.' },
  { Icon: BookOpen, t: 'Add your content', d: 'Paste text or upload files. That is all it knows.' },
  { Icon: Link2, t: 'Publish', d: 'Share the link. Anyone can chat with it, no account needed.' },
];
export const features = [
  { Icon: ShieldCheck, t: 'Answers only from your content', d: 'If it is not in your text, the chatbot says it does not know instead of guessing.' },
  { Icon: Upload, t: 'Learns from your files', d: 'Upload PDFs, Word files, text, images or a ZIP, up to 250 MB each. The AI reads them and adds the text for you to review.' },
  { Icon: Link2, t: 'Your own link', d: 'Every chatbot lives at its own short address, like makeai.com/good.' },
  { Icon: Code2, t: 'Embed on your website', d: 'Copy a one-line embed code from My chatbots and paste it into any page.' },
  { Icon: Smartphone, t: 'Works on any device', d: 'A clean chat page that fits phones, tablets and desktops.' },
  { Icon: Pencil, t: 'Edit any time', d: 'Sign in to update the content or delete a chatbot whenever you like.' },
  { Icon: MessageSquareText, t: 'No sign-up to start', d: 'Create your first chatbot right now. Sign in later to keep it safe.' },
  { Icon: Sun, t: 'Light and dark', d: 'Matches your device theme, like every Make product.' },
];

export function pickTemplate(t: typeof templates[number]) { try { sessionStorage.setItem('makeai_tpl', JSON.stringify({ name: t.name, greeting: t.greeting, content: t.content })); } catch {} go('/create'); }

export function Home() {
  useTitle('');
  return (<>
    <section className="make-gradient-soft"><div className="max-w-5xl xl:max-w-6xl mx-auto px-4 pt-9 pb-11 sm:pt-14 sm:pb-16 text-center">
      <span className="make-chip">Make your own AI chatbot</span>
      <h1 className="mt-4 text-3xl sm:text-6xl font-extrabold tracking-tight">Turn your content into a <span className="make-gradient-text">chatbot</span></h1>
      <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto">Name it, paste what it should know, and publish it to its own link in under a minute.</p>
      <div className="mt-7 flex gap-3 justify-center flex-wrap">
        <Link to="/create" className="make-btn make-btn-gradient h-11 sm:h-12 px-5 sm:px-6 text-sm sm:text-base">Create your chatbot</Link>
        <Link to="/templates" className="make-btn make-btn-secondary h-11 sm:h-12 px-5 sm:px-6 text-sm sm:text-base">Browse templates</Link>
      </div></div></section>
    <section className="max-w-5xl xl:max-w-6xl mx-auto px-4 py-9 sm:py-14">
      <h2 className="text-2xl font-extrabold tracking-tight text-center">How it works</h2>
      <div className="grid sm:grid-cols-3 gap-4 mt-8">{steps.map(({ Icon, t, d }, i) => (
        <div key={t} className="make-card p-5"><div className="h-10 w-10 rounded-xl make-gradient text-white grid place-items-center"><Icon className="h-5 w-5" /></div>
          <h3 className="font-bold mt-3">{i + 1}. {t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p></div>))}</div>
    </section>
    <section className="max-w-5xl xl:max-w-6xl mx-auto px-4 pb-9 sm:pb-14">
      <div className="flex items-end justify-between"><h2 className="text-2xl font-extrabold tracking-tight">Start from a template</h2><Link to="/templates" className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">See all</Link></div>
      <div className="grid sm:grid-cols-3 gap-4 mt-6">{templates.slice(0, 3).map(t => (
        <button key={t.id} onClick={() => pickTemplate(t)} className="make-card p-5 text-left hover:border-indigo-400 transition-colors">
          <div className="text-2xl">{t.emoji}</div><h3 className="font-bold mt-2">{t.title}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.blurb}</p></button>))}</div>
    </section>
    <section className="max-w-5xl xl:max-w-6xl mx-auto px-4 pb-9 sm:pb-14">
      <h2 className="text-2xl font-extrabold tracking-tight text-center">Why MakeAI</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">{features.slice(0, 6).map(({ Icon, t, d }) => (
        <div key={t} className="make-card p-5"><Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-300" /><h3 className="font-bold mt-2">{t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p></div>))}</div>
    </section>
    <section className="max-w-5xl xl:max-w-6xl mx-auto px-4 pb-10 sm:pb-16"><div className="make-gradient rounded-2xl text-white text-center p-6 sm:p-12">
      <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight">Ready to make yours?</h2><p className="mt-2 opacity-90">It takes less than a minute, and you do not need an account.</p>
      <Link to="/create" className="make-btn bg-white text-indigo-700 hover:bg-slate-100 mt-6 h-11 sm:h-12 px-5 sm:px-6 text-sm sm:text-base">Create your chatbot</Link></div></section>
  </>);
}

export function CreatePage() {
  useTitle('Create a chatbot');
  const [initial] = useState(() => { try { const t = sessionStorage.getItem('makeai_tpl'); sessionStorage.removeItem('makeai_tpl'); return t ? JSON.parse(t) : undefined; } catch { return undefined; } });
  return (<div className="max-w-2xl mx-auto px-4 py-6 sm:py-10"><h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Create a chatbot</h1>
    <p className="mt-1 text-slate-600 dark:text-slate-300">{initial ? 'Template loaded. Replace the [brackets] with your details.' : 'Name it, paste what it should know, and publish.'}</p>
    <div className="mt-6"><Builder initial={initial} /></div></div>);
}

export function Templates() {
  return (<Page title="Templates" lead="Start from an example, then change it to fit you.">
    <div className="grid sm:grid-cols-2 gap-4">{templates.map(t => (
      <div key={t.id} className="make-card p-5 flex flex-col"><div className="text-3xl">{t.emoji}</div><h3 className="font-bold mt-2">{t.title}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex-1">{t.blurb}</p>
        <button className="make-btn make-btn-primary mt-4 self-start" onClick={() => pickTemplate(t)}>Use this template</button></div>))}</div></Page>);
}

export function Features() {
  return (<Page title="Features" lead="Everything you need to put a helpful chatbot online.">
    <div className="grid sm:grid-cols-2 gap-4">{features.map(({ Icon, t, d }) => (
      <div key={t} className="make-card p-5"><Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-300" /><h3 className="font-bold mt-2">{t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p></div>))}</div>
    <Link to="/create" className="make-btn make-btn-gradient">Create your chatbot</Link></Page>);
}

const faqs: [string, string][] = [
  ['Do I need an account?', 'No. You can create and publish a chatbot as a guest. Sign in with Google to edit or delete it from any device. Chatbots made on this browser move into your account when you sign in.'],
  ['How long can the content be?', 'The text box takes up to 200,000 characters. Files are separate: upload PDF, Word, text, image or ZIP files (up to 250 MB each) and the AI reads them for you, up to 5,000,000 characters of file text per chatbot (millions of words). Clearer content gives better answers.'],
  ['What happens if the answer is not in my content?', 'The chatbot says it does not know and suggests contacting you. It is told to answer only from what you wrote.'],
  ['Which links are available?', 'Use 3 to 40 letters, numbers or dashes. A few words such as create, dashboard, help and api are reserved for the site itself.'],
  ['How do I put it on my website?', 'Open My chatbots and tap the embed icon. Paste the copied code into your page.'],
  ['Why did my big scan not upload?', 'Normal PDFs, Word and text files up to 250 MB work. Scanned PDFs and photos are read by AI and must be under 14 MB each, so split a big scan into parts.'],
  ['The first message is slow.', 'The free server sleeps when nobody uses it and can take up to a minute to wake. After that it is fast.'],
];
export function Help() {
  const [s, set] = useState('');
  async function run() {
    set('Checking…');
    try { await api('/api/health'); const d = await api('/api/diag'); set(`Server is reachable. Database: ${d.firestore}. Gemini key: ${d.gemini ? 'set' : 'MISSING'}. Model: ${d.model}.`); }
    catch (e: any) { set(`Problem: ${e.message} (API address: ${API || 'same site'})`); }
  }
  return (<Page title="Help" lead="Answers to common questions.">
    {faqs.map(([q, a]) => (<details key={q} className="make-card p-4"><summary className="font-semibold cursor-pointer">{q}</summary><div className="mt-2"><P>{a}</P></div></details>))}
    <H>Check the connection</H><P>If chats fail, this shows whether the server, database and AI key are working.</P>
    <button className="make-btn make-btn-secondary" onClick={run}>Run check</button>{s && <p className="text-sm font-mono break-words">{s}</p>}</Page>);
}

export const About = () => (<Page title="About MakeAI" lead="A small, friendly tool from the Make family.">
  <P>MakeAI lets anyone turn their own content into a chatbot with its own link. No code and no setup: name it, paste your text, publish.</P>
  <P>It is part of Make, a family of simple, fast tools that share one look and one way of working. MakeTransfer shares files and folders with instant links, and MakeAI does the same for knowledge.</P>
  <Link to="/create" className="make-btn make-btn-gradient">Create your chatbot</Link></Page>);

export const Privacy = () => (<Page title="Privacy" lead="Plain-language summary. Have this reviewed before you rely on it.">
  <H>What we store</H><P>For each chatbot: its name, link, greeting and the content you paste, plus a chat counter. If you sign in with Google we keep your account ID so we can show your chatbots.</P>
  <H>Gemini API keys</H><P>Each chatbot owner adds their own Gemini API key. It is stored encrypted, never shown again, and used only to answer that chatbot’s visitors and read its files, so the usage counts on the owner’s Google quota.</P>
  <H>Chat messages</H><P>Visitors’ messages are sent to Google’s Gemini API to produce an answer. Guests’ conversations are not saved. If you sign in on a chatbot, we save your last 10 chats with it so you can return to them; you can delete them from the chat menu. Files you attach in a chat are saved to your own Google Drive; we keep only the file name and Drive ID, and send the file’s text to Gemini to answer you. Files uploaded while creating a chatbot are opened in your browser. Only scanned PDFs and photos are sent to Gemini to read their text. Those files are not stored; only the text you keep in the box is saved.</P>
  <H>Your content is visible through the chatbot</H><P>Anyone with the link can chat with it, so do not paste secrets or personal data you do not want revealed.</P>
  <H>Deleting</H><P>Sign in and delete a chatbot from My chatbots. Its content is removed from our database.</P></Page>);

export const Terms = () => (<Page title="Terms" lead="Plain-language summary. Have this reviewed before you rely on it.">
  <P>You are responsible for the content you add and for what your chatbot says. Do not publish anything illegal, harmful, misleading or that you have no right to share.</P>
  <P>Chatbots can make mistakes. Do not use them for medical, legal or financial decisions.</P>
  <P>We may remove chatbots that break these rules, and the service is provided as is, without guarantees.</P></Page>);

export function SignIn() {
  useTitle('Welcome'); const { user } = useAuth();
  useEffect(() => { if (user) go('/dashboard'); }, [user]);
  return (<div className="max-w-sm mx-auto px-4 py-8 text-center">
    <div className="flex justify-center"><MakeLogo product="AI" glyph={glyph} className="h-16 w-16" /></div>
    <h1 className="mt-5 text-3xl font-extrabold tracking-tight">Make your first <span className="make-gradient-text">chatbot</span></h1>
    <p className="mt-2 text-slate-600 dark:text-slate-300">No account needed. Add your content, publish and share the link in a minute.</p>
    <Link to="/create" className="make-btn make-btn-gradient w-full h-12 text-base mt-6">Start creating</Link>
    <ul className="mt-6 text-left text-sm space-y-2.5 text-slate-600 dark:text-slate-300">
      {['Free to try, nothing to install', 'Upload PDFs, Word files or paste text', 'Get your own link to share'].map(t => <li key={t} className="flex gap-2"><Check className="h-4 w-4 mt-0.5 text-emerald-600 shrink-0" />{t}</li>)}
    </ul>
    <div className="flex items-center gap-3 my-6 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />Already have chatbots?<span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /></div>
    <GoogleButton label="Sign in with Google" />
    <p className="text-xs text-slate-500 mt-3">Signing in lets you edit your chatbots from any device.</p></div>);
}

