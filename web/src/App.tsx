import { ComponentType, useEffect } from 'react';
import { Home as HomeIcon, LayoutGrid, MessagesSquare, PlusCircle } from 'lucide-react';
import { ThemeToggle } from './theme';
import { Logo } from './logo';
import { Chat } from './Chat';
import { Dashboard } from './Dashboard';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuth } from './auth';
import { signOutUser } from './firebase';
import { startKeepAlive } from './api';
import { Link, useLocation } from './router';
import { About, CreatePage, Features, Help, Home, Privacy, SignIn, Templates, Terms } from './pages';

const ROUTES: Record<string, ComponentType> = { '': Home, create: CreatePage, templates: Templates, features: Features, help: Help, about: About, privacy: Privacy, terms: Terms, signin: SignIn, dashboard: Dashboard };
const NAV = [['/create', 'Create'], ['/templates', 'Templates'], ['/features', 'Features'], ['/help', 'Help']];

function Header({ path }: { path: string }) {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-5xl xl:max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center gap-2 sm:gap-3">
        <Link to="/" className="shrink-0"><Logo className="h-8 w-8" /></Link>
        <nav className="flex-1 hidden md:flex gap-1 ml-4">
          {NAV.map(([to, label]) => <Link key={to} to={to} className={`make-btn make-btn-ghost ${path === to.slice(1) ? '!bg-indigo-50 !text-indigo-700 dark:!bg-indigo-500/15 dark:!text-indigo-300' : ''}`}>{label}</Link>)}
        </nav>
        <div className="flex-1 md:hidden" />
        <Link to="/dashboard" className="make-btn make-btn-ghost hidden md:inline-flex">My chatbots</Link>
        <ThemeToggle />
        {user ? <div className="flex items-center gap-2">{user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" title={user.email ?? ''} /> : <span className="h-8 w-8 rounded-full make-gradient text-white grid place-items-center text-sm font-bold">{(user.displayName || user.email || '?').slice(0, 1).toUpperCase()}</span>}<button className="make-btn make-btn-secondary hidden md:inline-flex" onClick={() => signOutUser()}>Sign out</button></div>
              : <Link to="/signin" className="make-btn make-btn-primary">Sign in</Link>}
      </div>
    </header>
  );
}

function MobileNav({ path }: { path: string }) {
  const items = [['/', 'Home', HomeIcon], ['/create', 'Create', PlusCircle], ['/templates', 'Templates', LayoutGrid], ['/dashboard', 'My chatbots', MessagesSquare]] as const;
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-4" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      {items.map(([to, label, Icon]) => { const active = to === '/' ? path === '' : path === to.slice(1);
        return <Link key={to} to={to} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500'}`}><Icon className="h-5 w-5" />{label}</Link>; })}
    </nav>
  );
}

function Footer() {
  const col = (title: string, links: [string, string][]) => (
    <div><h4 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h4><ul className="mt-3 space-y-2 text-sm text-slate-500">
      {links.map(([to, l]) => <li key={to}>{to.startsWith('http') ? <a className="hover:text-indigo-600" href={to}>{l}</a> : <Link to={to} className="hover:text-indigo-600">{l}</Link>}</li>)}</ul></div>);
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 mt-auto pb-16 md:pb-0">
      <div className="max-w-5xl xl:max-w-6xl mx-auto px-4 py-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
        <div className="col-span-2 sm:col-span-1"><Logo className="h-8 w-8" /><p className="text-sm text-slate-500 mt-3">Make a chatbot from your own content.</p></div>
        {col('Product', [['/create', 'Create'], ['/templates', 'Templates'], ['/features', 'Features'], ['/dashboard', 'My chatbots']])}
        {col('Support', [['/help', 'Help'], ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms']])}
        {col('Make family', [['https://maketransfer.web.app', 'MakeTransfer']])}
      </div>
      <p className="text-center text-xs text-slate-500 pb-6">© {new Date().getFullYear()} Make · Part of the Make family</p>
    </footer>
  );
}

export default function App() {
  const loc = useLocation(); const [p, q] = loc.split('?');
  const path = decodeURIComponent(p.replace(/^\/+|\/+$/g, ''));
  const embed = new URLSearchParams(q || '').get('embed') === '1';
  useEffect(() => startKeepAlive(), []);
  const Page = ROUTES[path]; const isChat = path !== '' && !Page;
  if (isChat) return <ErrorBoundary key={path}><Chat slug={path} embed={embed} /></ErrorBoundary>;   // published chatbots are standalone: no site header or footer
  return (
    <div className="min-h-screen flex flex-col">
      <Header path={path} />
      <main className={`flex-1 ${isChat ? '' : 'pb-16 md:pb-0'}`}>
        <ErrorBoundary key={path}>{Page ? <Page /> : <Chat slug={path} />}</ErrorBoundary>
      </main>
      {!isChat && <Footer />}
      {!isChat && <MobileNav path={path} />}
    </div>
  );
}
