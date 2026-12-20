import { Link } from "react-router-dom";
import { useUser } from "../auth";
import { SignInButton, useTitle } from "../ui";

const features = [
  ["✨", "Describe and generate", "Say what you need and Gemini drafts the bot's name, instructions and greeting."],
  ["📚", "Your own knowledge", "Add text, Markdown, CSV or PDF content for the bot to answer from."],
  ["💬", "Live chat", "Replies stream as they are written, with formatting and saved history."],
  ["🧩", "Templates", "Start from a tutor, support agent, writer and more."],
  ["🔗", "Share", "Make a bot public and send its link, or list it on Explore."],
  ["📦", "Backup", "Duplicate bots, and export or import them as files."],
];
const steps = [
  ["1. Sign in", "Continue with your Google account."],
  ["2. Add your Gemini key", "Create a key in Google AI Studio and paste it in Settings."],
  ["3. Describe your bot", "Or pick a template, then adjust anything you like."],
  ["4. Chat and share", "Test it, then make it public if you want others to use it."],
];
const Cards = ({ items }: { items: string[][] }) => (
  <div className="grid">{items.map((i) => <article className="card" key={i[i.length - 2]}>{i.length === 3 && <span className="emoji">{i[0]}</span>}<h3>{i[i.length - 2]}</h3><p>{i[i.length - 1]}</p></article>)}</div>
);

export function Home() {
  useTitle("");
  const user = useUser();
  return <>
    <section className="hero center">
      <h1>Describe it. Make your own AI bot.</h1>
      <p>Create bots for study, business, writing and more, powered by your Gemini key.</p>
      <div className="row">
        {user ? <Link className="btn" to="/create">Create a bot</Link> : <SignInButton />}
        <Link className="btn ghost" to="/templates">Browse templates</Link>
      </div>
    </section>
    <h2>What you can do</h2><Cards items={features} />
    <h2>How it works</h2><Cards items={steps} />
  </>;
}
export function Features() { useTitle("Features"); return <><h1>Features</h1><Cards items={features} /></>; }
export function HowItWorks() { useTitle("How it works"); return <><h1>How it works</h1><Cards items={steps} /><Link className="btn" to="/create">Start now</Link></>; }
export function About() {
  useTitle("About");
  return <div className="narrow"><h1>About MakeAI</h1><p>MakeAI turns a plain description into a working chatbot. You bring a Gemini API key, so your usage counts against your own Google project.</p><p>It joins <a href="https://makeqr.web.app">MakeQR</a> and <a href="https://maketransfer.web.app">MakeTransfer</a>.</p></div>;
}
const faqs = [
  ["Do I need a Gemini API key?", "Yes. Create one in Google AI Studio. A free tier is available, with limits set by Google."],
  ["Does my Google AI Pro subscription work here?", "No. This site uses API keys, which are separate from the Gemini app subscription."],
  ["Where is my key kept?", "Only in this browser. It is sent directly to Google when you chat. You will need to add it again on another device."],
  ["Who can see my bots?", "Only you, unless you mark a bot public. Public bots, including their instructions and knowledge, can be read by any signed-in user."],
  ["Which files can I add?", "TXT, Markdown, CSV and text-based PDFs up to 10 MB. Scanned PDFs are not supported."],
];
export function Faq() { useTitle("FAQ"); return <div className="narrow"><h1>Questions</h1>{faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>; }
export function Privacy() {
  useTitle("Privacy");
  return <div className="narrow"><h1>Privacy</h1>
    <h3>What is stored</h3><p>Google sign-in gives Firebase your name, email and photo. Your bots and chat history are stored in Firebase Firestore. Your Gemini key and theme choice stay in your browser.</p>
    <h3>What goes to Google Gemini</h3><p>Messages, bot instructions and knowledge are sent to Google with your key. On the free tier Google may use this content to improve its products, so do not add sensitive information.</p>
    <h3>Deleting data</h3><p>Use Settings to delete your bots and their chats. Chats with other people's public bots can be cleared from each chat.</p></div>;
}
export function Terms() {
  useTitle("Terms");
  return <div className="narrow"><h1>Terms of use</h1><ul>
    <li>You must be 18 or older, as Google requires for Gemini API use.</li>
    <li>Follow Google's Gemini API terms and prohibited use policy.</li>
    <li>Do not publish bots that are unlawful, harmful or impersonate others.</li>
    <li>You are responsible for your API key and any charges on it.</li>
    <li>AI answers can be wrong. Check anything important.</li>
    <li>The service is provided as is, without warranty.</li></ul></div>;
}
export function NotFound() { useTitle("Not found"); return <div className="center hero"><h1>404</h1><p>That page doesn't exist.</p><Link className="btn" to="/">Go home</Link></div>; }
