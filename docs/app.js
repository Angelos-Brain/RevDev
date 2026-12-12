/* RevDev loader: restore working core (upload + dual-key) + overlays
 * dual_c was truncated on main (50/0/0/0). Prefer local app.core.js
 * (known-good from c151cf08), fall back to dual_c inflate, then CDN.
 */
async function inflateBase64Gzip(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const ds = new DecompressionStream("gzip");
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  const buf = await new Response(stream).arrayBuffer();
  return new TextDecoder().decode(buf);
}

async function loadCoreFromDualC() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const res = await fetch("./dual_c" + i + ".txt?v=restore1");
    if (!res.ok) throw new Error("Missing dual_c" + i + ".txt (" + res.status + ")");
    parts.push((await res.text()).replace(/\s+/g, ""));
  }
  const joined = parts.join("");
  if (joined.length < 1000) {
    throw new Error("dual_c payload truncated (" + joined.length + " chars)");
  }
  return inflateBase64Gzip(joined);
}

async function loadCore() {
  // 1) Local unpacked core (fastest, no CDN)
  try {
    const res = await fetch("./app.core.js?v=restore1");
    if (res.ok) {
      const text = await res.text();
      if (text.length > 10000 && text.includes("pdfjs")) {
        console.info("RevDev: loaded local app.core.js");
        return text;
      }
    }
  } catch (e) {
    console.warn("RevDev: local app.core.js skip", e);
  }

  // 2) Restored dual_c chunks
  try {
    const source = await loadCoreFromDualC();
    console.info("RevDev: loaded dual_c payload");
    return source;
  } catch (e) {
    console.warn("RevDev: dual_c failed", e);
  }

  // 3) Known-good commit on jsDelivr / raw
  const urls = [
    "https://cdn.jsdelivr.net/gh/Angelos-Brain/RevDev@c151cf08a68250e6b1477b6f2c339246181b48f4/docs/app.js",
    "https://raw.githubusercontent.com/Angelos-Brain/RevDev/c151cf08a68250e6b1477b6f2c339246181b48f4/docs/app.js"
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const text = await res.text();
      if (text.length > 10000 && text.includes("pdfjs")) {
        console.info("RevDev: loaded core from", url);
        return text;
      }
    } catch (e) {
      console.warn("RevDev: CDN core failed", url, e);
    }
  }
  throw new Error("Could not load RevDev core engine (upload will not work)");
}

const source = await loadCore();
const blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
await import(blobUrl);

await import("./hard-quality.js?v=hq18");
await import("./exam-timer.js?v=t15");
await import("./review-fix.js?v=rf8");
await import("./answer-key-fix.js?v=ak5");
await import("./force-full-grade.js?v=fg2");
await import("./session-persist.js?v=sp13");
await import("./ocr.js?v=ocr12");
await import("./per-question-grade.js?v=pq6");
await import("./generate-ready-guard.js?v=gr2");
await import("./exam-integrity.js?v=ei3");
await import("./groq-model-fix.js?v=gm2");
