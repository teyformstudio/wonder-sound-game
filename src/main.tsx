import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { platform } from "./platform";
async function boot() {
  await platform.initialize();
  if (platform.requiresSDK && !platform.sdkReady) {
    const host = document.getElementById("root")!;
    const box = document.createElement("div");
    box.className = "boot";
    const message = document.createElement("p");
    message.textContent = "Could not connect to CrazyGames. Please retry.";
    const retry = document.createElement("button");
    retry.textContent = "Retry";
    retry.onclick = () => location.reload();
    box.append(message, retry);
    host.replaceChildren(box);
    return;
  }
  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
void boot();
