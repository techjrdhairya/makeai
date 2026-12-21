import { useEffect, useState } from 'react';
import { BookOpen, Code2, Link2, MessageSquareText, Pencil, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import { Builder } from './Builder';
import { Link, go } from './router';
import { useAuth } from './auth';
import { signInGoogle } from './firebase';
import { api, API } from './api';
import { templates } from './templates';

export const useTitle = (t: string) => useEffect(() => { document.title = t ? `${t} · MakeAI` : 'MakeAI · Make a chatbot from your content'; }, [t]);
const Page = ({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) => {
  useTitle(title);
  return (<div className="max-w-3xl mx-auto px-4 py-10"><h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
    {lead && <p className="mt-2 text-lg text-slate-600 dark:text-slate-300">{lead}</p>}<div className="mt-6 space-y-4">{children}</div></div>);
};
const P = ({ children }: { children: React.ReactNode }) => <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{children}</p>;
const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-xl font-bold pt-2">{children}</h2>;

const steps = [
  { Icon: Pencil, t: 'Name it', d: 'Give your chatbot a name and pick its link.' },
  { Icon: BookOpen, t: 'Add your content', d: 'Paste your FAQs, product info or notes. That is all it knows.' },
  { Icon: Link2, t: 'Publish', d: 'Share the link. Anyone can chat with it, no account needed.' },
];
export const features = [
  { Icon: ShieldCheck, t: 'Answers only from your content', d: 'If it is not in your text, the chatbot says it does not know instead of guessing.' },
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
    <section className="make-gradient-soft"><div className="max-w-5xl mx-auto px-4 pt-14 pb-16 text-center">
      <span className="make-chip">Make your own AI chatbot</span>
      <h1 className="mt-4 text-4xl sm:text-6xl font-extrabold tracking-tight">Turn your content into a <span className="make-gradient-text">chatbot</span></h1>
      <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto">Name it, paste what it should know, and publish it to its own link in under a minute.</p>
      <div className="mt-7 flex gap-3 justify-center flex-wrap">
        <Link to="/create" className="make-btn make-btn-gradient h-12 px-6 text-base">Create your chatbot</Link>
        <Link to="/templates" className="make-btn make-btn-secondary h-12 px-6 text-base">Browse templates</Link>
      </div></div></section>
    <section className="max-w-5xl mx-auto px-4 py-14">
      <h2 className="text-2xl font-extrabold tracking-tight text-center">How it works</h2>
      <div className="grid sm:grid-cols-3 gap-4 mt-8">{steps.map(({ Icon, t, d }, i) => (
        <div key={t} className="make-card p-5"><div className="h-10 w-10 rounded-xl make-gradient text-white grid place-items-center"><Icon className="h-5 w-5" /></div>
          <h3 className="font-bold mt-3">{i + 1}. {t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p></div>))}</div>
    </section>
    <section className="max-w-5xl mx-auto px-4 pb-14">
      <div className="flex items-end justify-between"><h2 className="text-2xl font-extrabold tracking-tight">Start from a template</h2><Link to="/templates" className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">See all</Link></div>
      <div className="grid sm:grid-cols-3 gap-4 mt-6">{templates.slice(0, 3).map(t => (
        <button key={t.id} onClick={() => pickTemplate(t)} className="make-card p-5 text-left hover:border-indigo-400 transition-colors">
          <div className="text-2xl">{t.emoji}</div><h3 className="font-bold mt-2">{t.title}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.blurb}</p></button>))}</div>
    </section>
    <section className="max-w-5xl mx-auto px-4 pb-14">
      <h2 className="text-2xl font-extrabold tracking-tight text-center">Why MakeAI</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">{features.slice(0, 6).map(({ Icon, t, d }) => (
        <div key={t} className="make-card p-5"><Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-300" /><h3 className="font-bold mt-2">{t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p></div>))}</div>
    </section>
    <section className="max-w-5xl mx-auto px-4 pb-16"><div className="make-gradient rounded-2xl text-white text-center p-8 sm:p-12">
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Ready to make yours?</h2><p className="mt-2 opacity-90">It takes less than a minute, and you do not need an account.</p>
      <Link to="/create" className="make-btn bg-white text-indigo-700 hover:bg-slate-100 mt-6 h-12 px-6 text-base">Create your chatbot</Link></div></section>
  </>);
}

export function CreatePage() {
  useTitle('Create a chatbot');
  const [initial] = useState(() => { try { const t = sessionStorage.getItem('makeai_tpl'); sessionStorage.removeItem('makeai_tpl'); return t ? JSON.parse(t) : undefined; } catch { return undefined; } });
  return (<div className="max-w-2xl mx-auto px-4 py-10"><h1 className="text-3xl font-extrabold tracking-tight">Create a chatbot</h1>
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
  ['How long can the content be?', 'Up to 20,000 characters, which is roughly 3,000 words. Keep it focused: shorter, clearer content gives better answers.'],
  ['What happens if the answer is not in my content?', 'The chatbot says it does not know and suggests contacting you. It is told to answer only from what you wrote.'],
  ['Which links are available?', 'Use 3 to 40 letters, numbers or dashes. A few words such as create, dashboard, help and api are reserved for the site itself.'],
  ['How do I put it on my website?', 'Open My chatbots and tap the embed icon. Paste the copied code into your page.'],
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
  <H>Chat messages</H><P>Visitors’ messages are sent to Google’s Gemini API to produce an answer. MakeAI does not save the text of conversations.</P>
  <H>Your content is visible through the chatbot</H><P>Anyone with the link can chat with it, so do not paste secrets or personal data you do not want revealed.</P>
  <H>Deleting</H><P>Sign in and delete a chatbot from My chatbots. Its content is removed from our database.</P></Page>);

export const Terms = () => (<Page title="Terms" lead="Plain-language summary. Have this reviewed before you rely on it.">
  <P>You are responsible for the content you add and for what your chatbot says. Do not publish anything illegal, harmful, misleading or that you have no right to share.</P>
  <P>Chatbots can make mistakes. Do not use them for medical, legal or financial decisions.</P>
  <P>We may remove chatbots that break these rules, and the service is provided as is, without guarantees.</P></Page>);

export function SignIn() {
  useTitle('Sign in'); const { user } = useAuth(); const [err, setErr] = useState('');
  useEffect(() => { if (user) go('/dashboard'); }, [user]);
  return (<div className="make-card max-w-md mx-auto mt-14 p-8 text-center"><h1 className="text-2xl font-extrabold">Sign in to MakeAI</h1>
    <p className="text-sm text-slate-500 mt-2">Edit and delete your chatbots from any device. Chatbots you made on this device are added automatically.</p>
    <button className="make-btn make-btn-gradient w-full mt-6" onClick={() => signInGoogle().catch(e => setErr(e.code === 'auth/unauthorized-domain' ? 'Add this website to Firebase > Authentication > Authorized domains.' : e.message))}>Continue with Google</button>
    <Link to="/create" className="make-btn make-btn-ghost w-full mt-2">Continue as guest</Link>{err && <p className="text-sm text-rose-600 mt-3">{err}</p>}</div>);
}
