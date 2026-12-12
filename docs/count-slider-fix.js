/* Wire How many items slider <-> number input (core may not bind them). */
(function () {
  "use strict";
  function qs(id) {
    return document.getElementById(id);
  }
  function clamp(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) n = 20;
    if (n < 1) n = 1;
    if (n > 100) n = 100;
    return n;
  }
  function install() {
    if (window.__revdevCountSliderFixed) return;
    var slider = qs("item-count-slider");
    var input = qs("item-count");
    if (!slider || !input) return;
    window.__revdevCountSliderFixed = true;

    function fromSlider() {
      var v = clamp(slider.value);
      slider.value = String(v);
      input.value = String(v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function fromInput() {
      var v = clamp(input.value);
      input.value = String(v);
      slider.value = String(v);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      slider.dispatchEvent(new Event("change", { bubbles: true }));
    }

    slider.addEventListener("input", fromSlider);
    slider.addEventListener("change", fromSlider);
    input.addEventListener("input", fromInput);
    input.addEventListener("change", fromInput);

    // initial sync
    fromInput();
    console.info("RevDev: count slider wired");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(install, 200);
      setTimeout(install, 1200);
    });
  } else {
    setTimeout(install, 200);
    setTimeout(install, 1200);
  }
})();
