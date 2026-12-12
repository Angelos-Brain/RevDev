/* ============================================================
   Exam integrity: single committed item array, one shuffle,
   DOM↔item sync by question text, audit helper.
   F1 mode guard · F2 idempotent WeakSet · stale-snapshot clear
   ============================================================ */
(function installExamIntegrity() {
  "use strict";

  var committedSet = typeof WeakSet !== "undefined" ? new WeakSet() : null;
  var committedFallback = [];

  function markCommitted(arr) {
    if (!arr) return;
    if (committedSet) committedSet.add(arr);
    else if (committedFallback.indexOf(arr) === -1) committedFallback.push(arr);
  }
  function isCommitted(arr) {
    if (!arr) return false;
    if (committedSet) return committedSet.has(arr);
    return committedFallback.indexOf(arr) !== -1;
  }
  function resetCommittedTracking() {
    committedSet = typeof WeakSet !== "undefined" ? new WeakSet() : null;
    committedFallback = [];
  }

  function norm(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function isExamMode(items) {
    var job = window.__revdevJob;
    if (job && job.mode === "exam") return true;
    if (job && job.mode && job.mode !== "exam") return false;
    if (!Array.isArray(items) || !items.length) return false;
    var examTypes = { multiple_choice: 1, true_false: 1, identification: 1, short_answer: 1 };
    for (var i = 0; i < items.length; i++) {
      var t = String((items[i] && items[i].type) || "").toLowerCase().replace(/\s+/g, "_");
      if (examTypes[t]) return true;
    }
    return false;
  }

  function shuffleOnce(q) {
    if (!q || !Array.isArray(q.options) || q.options.length < 2) return;
    var type = String(q.type || "").toLowerCase().replace(/\s+/g, "_");
    if (type !== "multiple_choice" && type !== "true_false") return;
    var ans = Array.isArray(q.answers) ? String(q.answers[0] != null ? q.answers[0] : "") : String(q.answers || "");
    var ansN = norm(ans);
    if (ansN) {
      for (var i = 0; i < q.options.length; i++) {
        if (norm(q.options[i]) === ansN) {
          q.answers = [String(q.options[i])];
          ans = String(q.options[i]);
          ansN = norm(ans);
          break;
        }
      }
    }
    var opts = q.options.slice();
    for (var a = opts.length - 1; a > 0; a--) {
      var b = Math.floor(Math.random() * (a + 1));
      var tmp = opts[a]; opts[a] = opts[b]; opts[b] = tmp;
    }
    q.options = opts;
    if (ansN) {
      for (var j = 0; j < q.options.length; j++) {
        if (norm(q.options[j]) === ansN) { q.answers = [String(q.options[j])]; break; }
      }
    }
  }

  function commitExam(items) {
    if (!Array.isArray(items) || !items.length) return items;
    if (!isExamMode(items)) {
      console.info("[RevDev] commitExam skipped — not exam mode");
      return items;
    }
    if (isCommitted(items)) {
      console.info("[RevDev] commitExam noop — already committed", items.length);
      return items;
    }
    items.forEach(shuffleOnce);
    window.__revdevFinalExamItems = items;
    window.__revdevPristineExamItems = items;
    window.__revdevTimerExamItems = items;
    if (window.__revdevJob) window.__revdevJob.collected = items;
    if (window.__revdevLastResult) window.__revdevLastResult.items = items;
    else window.__revdevLastResult = { items: items };
    window.__revdevExamReady = true;
    markCommitted(items);
    var countEl = document.getElementById("exam-count");
    if (countEl) countEl.textContent = items.length + " questions";
    if (typeof window.__revdevRenderExamClean === "function") {
      try { window.__revdevRenderExamClean(items); } catch (e) { console.warn("[RevDev] commitExam render", e); }
    }
    console.info("[RevDev] commitExam:", items.length, "items (shared array)");
    return items;
  }
  window.__revdevCommitExam = commitExam;

  function clearTimerSnapshot() { window.__revdevTimerExamItems = null; }
  window.__revdevClearTimerSnapshot = clearTimerSnapshot;

  function syncFromDom() {
    var form = document.getElementById("exam-form");
    if (!form) return;
    var items =
      (Array.isArray(window.__revdevFinalExamItems) && window.__revdevFinalExamItems) ||
      (Array.isArray(window.__revdevPristineExamItems) && window.__revdevPristineExamItems) ||
      (window.__revdevJob && Array.isArray(window.__revdevJob.collected) && window.__revdevJob.collected) ||
      [];
    if (!items.length) { console.warn("[RevDev] syncFromDom: no committed items"); return; }
    form.querySelectorAll(".exam-question").forEach(function (fs) {
      var qEl = fs.querySelector(".question-text");
      var qText = qEl ? norm(qEl.textContent) : "";
      if (!qText) { fs.classList.add("is-no-key"); return; }
      var matched = null;
      for (var i = 0; i < items.length; i++) {
        if (norm(items[i].question) === qText) { matched = items[i]; break; }
      }
      if (!matched) { fs.classList.add("is-no-key"); return; }
      var radios = fs.querySelectorAll('input[type="radio"]');
      if (radios.length) {
        var domOpts = [];
        radios.forEach(function (r) { domOpts.push(String(r.value || "")); });
        matched.options = domOpts;
        var ans = Array.isArray(matched.answers) ? String(matched.answers[0] != null ? matched.answers[0] : "") : String(matched.answers || "");
        var ansN = norm(ans);
        for (var k = 0; k < domOpts.length; k++) {
          if (norm(domOpts[k]) === ansN) { matched.answers = [domOpts[k]]; break; }
        }
      }
    });
  }
  window.__revdevSyncFromDom = syncFromDom;

  document.addEventListener("click", function (e) {
    var t = e.target; if (!t) return;
    var btn = t.id ? t : t.closest && t.closest("button");
    var id = btn && btn.id;
    if (id === "submit-exam" || id === "exam-timer-next" || id === "retake-exam") {
      if (id === "retake-exam") clearTimerSnapshot();
      else syncFromDom();
    }
  }, true);

  var genBtn = document.getElementById("generate-button");
  if (genBtn) {
    genBtn.addEventListener("click", function () {
      clearTimerSnapshot();
      resetCommittedTracking();
    }, true);
  }

  var statusEl = document.getElementById("generation-status");
  if (statusEl) {
    new MutationObserver(function () {
      var t = statusEl.textContent || "";
      if (/generat|batch|chunk|start/i.test(t) && !/Done\./i.test(t)) {
        clearTimerSnapshot();
        resetCommittedTracking();
      }
    }).observe(statusEl, { childList: true, characterData: true, subtree: true });
  }

  function wrapRender() {
    if (typeof window.__revdevRenderExamClean !== "function") return false;
    if (window.__revdevRenderExamClean.__integrityWrapped) return true;
    var orig = window.__revdevRenderExamClean;
    window.__revdevRenderExamClean = function () {
      clearTimerSnapshot();
      return orig.apply(this, arguments);
    };
    window.__revdevRenderExamClean.__integrityWrapped = true;
    return true;
  }
  var rw = 0;
  (function waitRender() { if (wrapRender()) return; rw++; if (rw < 60) setTimeout(waitRender, 250); })();

  window.__revdevAuditExam = function () {
    var form = document.getElementById("exam-form");
    var items = (Array.isArray(window.__revdevFinalExamItems) && window.__revdevFinalExamItems) || [];
    var issues = 0;
    console.group("[RevDev] Exam integrity audit (" + items.length + " items)");
    if (!form) { console.warn("No exam-form"); console.groupEnd(); return { total: items.length, issues: items.length || 1 }; }
    var fieldsets = form.querySelectorAll(".exam-question");
    var n = Math.max(fieldsets.length, items.length);
    for (var i = 0; i < n; i++) {
      var fs = fieldsets[i], item = items[i], problems = [];
      if (!fs) problems.push("missing fieldset");
      else if (!item) problems.push("missing item");
      else {
        var domQ = fs.querySelector(".question-text");
        if (norm(domQ && domQ.textContent) !== norm(item.question)) problems.push("Q-text mismatch");
        var radios = fs.querySelectorAll('input[type="radio"]');
        var domOpts = []; radios.forEach(function (r) { domOpts.push(String(r.value || "")); });
        if (Array.isArray(item.options) && item.options.length) {
          if (domOpts.length !== item.options.length) problems.push("option count mismatch");
          else for (var o = 0; o < domOpts.length; o++) {
            if (norm(domOpts[o]) !== norm(item.options[o])) { problems.push("option[" + o + "] mismatch"); break; }
          }
        }
        var ans = Array.isArray(item.answers) ? String(item.answers[0] != null ? item.answers[0] : "") : String(item.answers || "");
        var ansHits = 0;
        if (Array.isArray(item.options)) item.options.forEach(function (opt) { if (norm(opt) === norm(ans)) ansHits++; });
        if (ansHits !== 1) problems.push("answers[0] matches " + ansHits + " options");
      }
      if (problems.length) { issues++; console.warn("#" + (i + 1), problems.join("; ")); }
      else console.log("#" + (i + 1), "OK");
    }
    console.log("Issues:", issues, "/", n);
    console.groupEnd();
    return { total: n, issues: issues };
  };

  console.info("RevDev: exam-integrity armed — F1 mode + F2 idempotent, syncFromDom, __revdevAuditExam()");
})();
