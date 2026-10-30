import { useRef, useLayoutEffect } from "react";
export function HarmonyLine({ text }: { text: string }) {
  const box = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const host = box.current,
      content = line.current;
    if (!host || !content) return;
    const fit = () => {
      content.style.fontSize = "";
      const available = host.clientWidth;
      const natural = content.scrollWidth;
      const base = parseFloat(getComputedStyle(content).fontSize);
      if (available > 0 && natural > available)
        content.style.fontSize = `${Math.floor(((base * available) / natural) * 4) / 4}px`;
    };
    let width = -1;
    const observer = new ResizeObserver(([entry]) => {
      if (Math.abs(entry.contentRect.width - width) < 0.25) return;
      width = entry.contentRect.width;
      fit();
    });
    observer.observe(host);
    fit();
    let alive = true;
    void document.fonts.ready.then(() => {
      if (alive) fit();
    });
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [text]);
  return (
    <strong ref={box} className="chord-sequence">
      <span ref={line} className="harmony-line">
        {text}
      </span>
    </strong>
  );
}
