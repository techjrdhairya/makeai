import { useEffect } from 'react';
import { BookOpen, Link2, MessageSquareText, Pencil, ShieldCheck, Smartphone } from 'lucide-react';
import { ThemeToggle } from './theme';
import { Logo } from './logo';
import { Builder } from './Builder';
import { Chat } from './Chat';
import { Dashboard } from './Dashboard';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuth } from './auth';
import { signInGoogle, signOutUser } from './firebase';
import { startKeepAlive } from './api';
import { Link, useLocation } from './router';

function Header() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-5xl mx-auto px-4 h-14 sm:h-16 flex items-center gap-2 sm:gap-3">
        <Link to="/" className="shrink-0"><Logo className="h-8 w-8" /></Link>
        <nav className="flex-1 flex justify-end sm:justify-start sm:ml-4 gap-1">
          <Link to="/#create" className="make-btn make-btn-ghost hidden sm:inline-flex">Create</Link>
          <Link to="/dashboard" className="make-btn make-btn-ghost">My chatbots</Link>
        </nav>
        <ThemeToggle />
        {user ? (
          <button className="make-btn make-btn-secondary" onClick={() => signOutUser()} title={user.email ?? ''}>Sign out</button>
        ) : (
          <button className="make-btn make-btn-primary" onClick={() => signInGoogle().catch(() => {})}>Sign in</button>
        )}
      </div>
    </header>
  );
}

const steps = [
  { Icon: Pencil, t: 'Name it', d: 'Give your chatbot a name and pick its link.' },
  { Icon: BookOpen, t: 'Add your content', d: 'Paste your FAQs, product info or notes. That is all it knows.' },
  { Icon: Link2, t: 'Publish', d: 'Share the link. Anyone can chat with it, no account needed.' },
];
const features = [
  { Icon: ShieldCheck, t: 'Answers only from your content', d: 'If it is not in your text, the chatbot says it does not know.' },
  { Icon: Link2, t: 'Your own link', d: 'Every chatbot lives at its own short address, like makeai.com/good.' },
  { Icon: Smartphone, t: 'Works on any device', d: 'A clean chat page that fits phones, tablets and desktops.' },
  { Icon: Pencil, t: 'Edit any time', d: 'Sign in to update the content or delete a chatbot whenever you like.' },
  { Icon: MessageSquareText, t: 'No sign-up to start', d: 'Create your first chatbot right now. Sign in later to keep it safe.' },
  { Icon: BookOpen, t: 'Light and dark', d: 'Matches your device theme, like every Make product.' },
];

function Home() {
  useEffect(() => { document.title = 'MakeAI · Make a chatbot from your content'; if (location.hash === '#create') setTimeout(() => document.getElementById('create')?.scrollIntoView(), 50); }, []);
  return (
    <>
      <section className="make-gradient-soft">
        <div className="max-w-5xl mx-auto px-4 pt-14 pb-16 text-center">
          <span className="make-chip">New · Make your own AI chatbot</span>
          <h1 className="mt-4 text-4xl sm:text-6xl font-extrabold tracking-tight">Turn your content into a <span className="make-gradient-text">chatbot</span></h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto">Name it, paste what it should know, and publish it to its own link in under a minute.</p>
          <a href="#create" className="make-btn make-btn-gradient mt-7 h-12 px-6 text-base" onClick={e => { e.preventDefault(); document.getElementById('create')?.scrollIntoView({ behavior: 'smooth' }); }}>Create your chatbot</a>
        </div>
      </section>
      <section className="max-w-5xl mx-auto px-4 py-14">
        <h2 className="text-2xl font-extrabold tracking-tight text-center">How it works</h2>
        <div className="grid sm:grid-cols-3 gap-4 mt-8">
          {steps.map(({ Icon, t, d }, i) => (
            <div key={t} className="make-card p-5">
              <div className="h-10 w-10 rounded-xl make-gradient text-white grid place-items-center"><Icon className="h-5 w-5" /></div>
              <h3 className="font-bold mt-3">{i + 1}. {t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="create" className="max-w-2xl mx-auto px-4 pb-14 scroll-mt-20">
        <h2 className="text-2xl font-extrabold tracking-tight text-center mb-6">Create your chatbot</h2>
        <Builder />
      </section>
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <h2 className="text-2xl font-extrabold tracking-tight text-center">Why MakeAI</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
          {features.map(({ Icon, t, d }) => (
            <div key={t} className="make-card p-5">
              <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />
              <h3 className="font-bold mt-2">{t}</h3><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 mt-auto">
      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
        <Logo className="h-7 w-7" />
        <p>Part of the Make family · <a className="hover:text-indigo-600" href="https://maketransfer.web.app">MakeTransfer</a></p>
        <p>© {new Date().getFullYear()} Make</p>
      </div>
    </footer>
  );
}

export default function App() {
  const loc = useLocation();
  const path = decodeURIComponent(loc.split(/[?#]/)[0].replace(/^\/+|\/+$/g, ''));
  useEffect(() => startKeepAlive(), []);
  const isChat = path !== '' && path !== 'dashboard';
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <ErrorBoundary key={path}>
          {path === '' ? <Home /> : path === 'dashboard' ? <Dashboard /> : <Chat slug={path} />}
        </ErrorBoundary>
      </main>
      {!isChat && <Footer />}
    </div>
  );
}
