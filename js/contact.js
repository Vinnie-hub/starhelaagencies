/* ═══════════════════════════════════════════════════════
   STARHELA — service request form
   Builds a clear message from the form and opens WhatsApp or the
   visitor's email app. Nothing is sent to or stored on a server.
   Without JavaScript the form still works: it submits the message
   box straight to WhatsApp (see the markup from scripts/blocks.js).
   ═══════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var form = document.getElementById("requestForm");
  if (!form) return;

  var name = document.getElementById("rf-name");
  var service = document.getElementById("rf-service");
  var budget = document.getElementById("rf-budget");
  var message = document.getElementById("rf-message");
  var mail = document.getElementById("rf-mail");
  var error = document.getElementById("rf-error");
  var email = form.getAttribute("data-email");
  var waBase = form.getAttribute("action");

  // the textarea is named "text" for the no-JS fallback; JS sends a hidden field instead
  message.removeAttribute("name");
  var hidden = document.createElement("input");
  hidden.type = "hidden";
  hidden.name = "text";
  form.appendChild(hidden);

  // /contact?service=creative pre-selects the first offer of that division
  try {
    var wanted = new URLSearchParams(window.location.search).get("service");
    if (wanted) {
      var group = form.querySelector('optgroup[data-slug="' + wanted.replace(/[^a-z-]/gi, "") + '"]');
      if (group && group.firstElementChild) service.value = group.firstElementChild.value;
    }
  } catch (e) {}

  function compose() {
    var lines = ["Hello Starhela Agencies,"];
    if (name.value.trim()) lines.push("My name is " + name.value.trim() + ".");
    if (service.value) lines.push("I am interested in: " + service.value + ".");
    if (budget.selectedIndex > 0) lines.push("My budget: " + budget.value + ".");
    if (message.value.trim()) lines.push("", message.value.trim());
    return lines.join("\n");
  }

  function valid() {
    var ok = !!(service.value || message.value.trim());
    error.hidden = ok;
    error.textContent = ok ? "" : "Please choose a service or tell me a little about your project.";
    return ok;
  }

  function subject() {
    return "Service request" + (service.value ? ": " + service.value : "");
  }

  function mailHref() {
    return (
      "mailto:" + email + "?subject=" + encodeURIComponent(subject()) + "&body=" + encodeURIComponent(compose())
    );
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!valid()) return;
    window.open(waBase + "?text=" + encodeURIComponent(compose()), "_blank", "noopener");
  });

  mail.addEventListener("click", function (e) {
    if (!valid()) {
      e.preventDefault();
      return;
    }
    mail.setAttribute("href", mailHref());
  });
})();
