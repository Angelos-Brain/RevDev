/* Groq model fix v2: rewrite deprecated Llama IDs to openai/gpt-oss-120b */
(function installGroqModelFix() {
  "use strict";
  var OLD = ["llama-3.3-70b-versatile","llama-3.1-8b-instant","llama3-70b-8192","llama3-8b-8192"];
  var NEW = "openai/gpt-oss-120b";
  function rewrite(body) {
    if (typeof body !== "string" || !body) return body;
    var out = body;
    for (var i = 0; i < OLD.length; i++) {
      if (out.indexOf(OLD[i]) !== -1) out = out.split(OLD[i]).join(NEW);
    }
    return out;
  }
  var originalFetch = window.fetch;
  if (typeof originalFetch !== "function") return;
  window.fetch = function (input, init) {
    try {
      var url = typeof input === "string" ? input : (input && input.url) || "";
      if (url.indexOf("api.groq.com") !== -1) {
        init = init ? Object.assign({}, init) : {};
        if (typeof init.body === "string") {
          var next = rewrite(init.body);
          if (next !== init.body) {
            init.body = next;
            console.info("[RevDev] Groq model rewritten →", NEW);
          }
        }
      }
    } catch (e) {}
    return originalFetch.call(this, input, init);
  };
  console.info("RevDev: groq-model-fix v2 armed →", NEW);
})();
