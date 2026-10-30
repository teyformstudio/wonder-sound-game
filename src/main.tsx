import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { platform } from "./platform";
function startupError(message: string) {
  const host = document.getElementById("root")!;
  const box = document.createElement("div");
  box.className = "boot";
  const text = document.createElement("p");
  text.textContent = message;
  const retry = document.createElement("button");
  retry.textContent = "Retry";
  retry.onclick = () => location.reload();
  box.append(text, retry);
  host.replaceChildren(box);
}
async function boot() {
  try {
    await platform.initialize();
    if (platform.requiresSDK && !platform.sdkReady) {
      startupError("Could not connect to CrazyGames. Please retry.");
      return;
    }
    const { default: App } = await import("./App");
    const {preloadDrumBytes} = await import("./drum-sampler");
    await preloadDrumBytes();
    createRoot(document.getElementById("root")!).render(
      <StrictMode><App /></StrictMode>,
    );
  } catch (error) {
    console.error("Wonder Sound startup failed", error);
    startupError("Could not load Wonder Sound. Check your connection and retry.");
  }
}
void boot();
