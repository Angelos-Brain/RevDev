/* Force free OCR panel visible after load */
(function () {
  function show() {
    var p = document.getElementById("ocr-panel");
    if (p) {
      p.hidden = false;
      p.removeAttribute("hidden");
      p.style.display = "block";
      return true;
    }
    return false;
  }
  function tick() {
    if (!show() && window.__revdevRunOcr == null) {
      /* panel not created yet */
    }
    show();
  }
  setTimeout(tick, 300);
  setTimeout(tick, 1000);
  setTimeout(tick, 2500);
  setTimeout(tick, 5000);
  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(tick, 200);
  });
})();
