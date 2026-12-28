import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./i18n";

// Prerendered markup is for crawlers and readers without JavaScript. The app
// replaces it as a whole, so the intro, theme and reveals start from a clean page.
const root = document.getElementById("root");
document.head.querySelectorAll("[data-prerendered]").forEach((tag) => tag.remove());
root.replaceChildren();
delete document.documentElement.dataset.booting;

ReactDOM.createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
