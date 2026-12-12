/* RevDev loader: fixed dual-key core (Groq openai/gpt-oss-120b) + overlays */
async function inflateBase64Gzip(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const ds = new DecompressionStream("gzip");
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  const buf = await new Response(stream).arrayBuffer();
  return new TextDecoder().decode(buf);
}

const parts = [];
for (let i = 0; i < 4; i++) {
  const res = await fetch("./dual_c" + i + ".txt?v=gm2");
  if (!res.ok) throw new Error("Missing dual_c" + i + ".txt (" + res.status + ")");
  parts.push((await res.text()).replace(/\s+/g, ""));
}
const source = await inflateBase64Gzip(parts.join(""));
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
