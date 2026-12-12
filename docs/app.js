/* RevDev loader: load known-good core (upload works) + overlays. Cache-bust v=restore4 */
async function loadCore() {
  const urls = [
    "./app.core.js?v=restore3",
    "https://cdn.jsdelivr.net/gh/Angelos-Brain/RevDev@c151cf08a68250e6b1477b6f2c339246181b48f4/docs/app.js",
    "https://raw.githubusercontent.com/Angelos-Brain/RevDev/c151cf08a68250e6b1477b6f2c339246181b48f4/docs/app.js"
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const text = await res.text();
      if (text.length > 10000 && (text.includes("pdfjs") || text.includes("pdfjsLib"))) {
        console.info("RevDev: loaded core from", url, "len=" + text.length);
        return text;
      }
    } catch (e) {
      console.warn("RevDev: core load failed", url, e);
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
await import("./ocr.js?v=ocr13");
await import("./per-question-grade.js?v=pq6");
await import("./generate-ready-guard.js?v=gr4");
await import("./exam-integrity.js?v=ei3");
await import("./groq-model-fix.js?v=gm2");
await import("./count-slider-fix.js?v=cs1");
