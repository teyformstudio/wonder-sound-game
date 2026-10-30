import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { platform } from "./platform";
async function boot() {
  await platform.initialize();
  const {default:App} = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
void boot();
