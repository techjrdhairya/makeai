import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { initFirebase } from "./firebase";
import "./theme.css";
import "./styles.css";

try { document.documentElement.dataset.theme = localStorage.getItem("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); } catch { /* storage blocked */ }

const root = createRoot(document.getElementById("root")!);
initFirebase()
  .then(() => root.render(<BrowserRouter><App /></BrowserRouter>))
  .catch((e: Error) => root.render(<p className="wrap error">{e.message}</p>));
