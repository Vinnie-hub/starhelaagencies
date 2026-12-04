/* ═══════════════════════════════════════════════════════
   STARHELA — "Join the team" application form
   Builds a clear message and opens WhatsApp or the visitor's email app.
   Nothing is sent to or stored on a server. Without JavaScript the form
   still submits the message box straight to WhatsApp.
   ═══════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var form = document.getElementById("joinForm");
  if (!form) return;

  var name = document.getElementById("jf-name");
  var track = document.getElementById("jf-track");
  var level = document.getElementById("jf-level");
  var link = document.getElementById("jf-link");
  var message = document.getElementById("jf-message");
  var mail = document.getElementById("jf-mail");
  var error = document.getElementById("jf-error");
  var email = form.getAttribute("data-email");
  var waBase = form.getAttribute("action");

  message.removeAttribute("name");
  var hidden = document.createElement("input");
  hidden.type = "hidden";
  hidden.name = "text";
  form.appendChild(hidden);

  // /join?track=Web%20development pre-selects an area
  try {
    var wanted = new URLSearchParams(window.location.search).get("track");
    if (wanted) track.value = wanted;
  } catch (e) {}

  function compose() {
    var lines = ["Hello Starhela Agencies, I would like to join the team."];
    if (name.value.trim()) lines.push("My name is " + name.value.trim() + ".");
    if (track.value) lines.push("I am interested in: " + track.value + ".");
    lines.push("My experience: " + level.value + ".");
    if (link.value.trim()) lines.push("My portfolio or profile: " + link.value.trim());
    if (message.value.trim()) lines.push("", message.value.trim());
    return lines.join("\n");
  }

  function valid() {
    var ok = !!(track.value || message.value.trim());
    error.hidden = ok;
    error.textContent = ok ? "" : "Please choose an area or tell us a little about yourself.";
    return ok;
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
    mail.setAttribute(
      "href",
      "mailto:" + email + "?subject=" + encodeURIComponent("Application to join Starhela") + "&body=" + encodeURIComponent(compose()),
    );
  });
})();
