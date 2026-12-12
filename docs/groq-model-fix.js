/* ============================================================
   Groq model fix (Dec 2026): llama-3.3-70b-versatile is
   enterprise-only. Rewrite free-tier calls to openai/gpt-oss-120b.
   ============================================================ */
(function installGroqModelFix() {
  "use strict";

  var OLD_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "llama3-70b-8192",
    "llama3-8b-8192"
  ];
  var NEW_MODEL = "openai/gpt-oss-120b";

  function rewriteBody(body) {
    if (typeof body !== "string" || !body) return body;
    var out = body;
    for (var i = 0; i < OLD_MODELS.length; i++) {
      if (out.indexOf(OLD_MODELS[i]) !== -1) {
        out = out.split(OLD_MODELS[i]).join(NEW_MODEL);
      }
    }
    return out;
  }

  function urlOf(input) {
    if (typeof input === "string") return input;
    try {
      if (input && typeof input.url === "string") return input.url;
    } catch (e) {}
    return "";
  }

  var originalFetch = window.fetch;
  if (typeof originalFetch !== "function") {
    console.warn("[RevDev] groq-model-fix: fetch missing");
    return;
  }

  window.fetch = function (input, init) {
    try {
      var url = urlOf(input);
      if (url.indexOf("api.groq.com") !== -1) {
        init = init ? Object.assign({}, init) : {};
        if (typeof init.body === "string") {
          var next = rewriteBody(init.body);
          if (next !== init.body) {
            init.body = next;
            console.info("[RevDev] Groq model rewritten →", NEW_MODEL);
          }
        }
      }
    } catch (e) {
      console.warn("[RevDev] groq-model-fix rewrite failed", e);
    }
    return originalFetch.call(this, input, init);
  };

  try {
    var cfg = window.__REVDEV_CONFIG;
    if (cfg && !Object.isFrozen(cfg) && cfg.GROQ_MODEL) {
      cfg.GROQ_MODEL = NEW_MODEL;
    }
  } catch (e) {}

  console.info("RevDev: groq-model-fix armed — free model", NEW_MODEL);
})();
