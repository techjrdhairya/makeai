import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, logout, useUser } from "./auth";
import { SignInButton } from "./ui";
import { Home, Features, HowItWorks, About, Faq, Privacy, Terms, NotFound } from "./pages/Info";
import { Templates, Explore, Dashboard } from "./pages/Bots";
import { Builder } from "./pages/Builder";
import { Chat } from "./pages/Chat";
import { Settings } from "./pages/Settings";

function Header() {
  const user = useUser();
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; setTheme(next);
    try { localStorage.setItem("theme", next); } catch { /* storage blocked */ }
  };
  return (
    <header className="top"><div className="wrap">
      <Link to="/" className="logo">Make<span>AI</span></Link>
      <nav>
        <NavLink to="/templates">Templates</NavLink>
        <NavLink to="/explore">Explore</NavLink>
        {user ? <><NavLink to="/dashboard">My bots</NavLink><NavLink to="/create">Create</NavLink><NavLink to="/settings">Settings</NavLink></>
          : <><NavLink to="/features">Features</NavLink><NavLink to="/how-it-works">How it works</NavLink></>}
        <button className="btn ghost" onClick={flip} aria-label="Toggle dark mode">{theme === "dark" ? "☀️" : "🌙"}</button>
        {user ? <button className="btn ghost" onClick={logout}>Log out</button> : user === null && <SignInButton label="Sign in" />}
      </nav>
    </div></header>
  );
}

export function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <AuthProvider>
      <Header />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/create" element={<Builder />} />
          <Route path="/edit/:id" element={<Builder />} />
          <Route path="/bot/:id" element={<Chat />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/about" element={<About />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer><div className="wrap row">
        <span>MakeAI · also try <a href="https://makeqr.web.app">MakeQR</a> and <a href="https://maketransfer.web.app">MakeTransfer</a></span>
        <span className="row"><Link to="/features">Features</Link><Link to="/about">About</Link><Link to="/faq">FAQ</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></span>
      </div></footer>
    </AuthProvider>
  );
}
