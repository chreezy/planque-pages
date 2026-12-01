// Remplit les champs de config (data-config) et envoie les formulaires à Supabase (REST, clé anon, insertion seule).
(function () {
  "use strict";
  var cfg = window.PLANQUE_CONFIG || {};

  document.querySelectorAll("[data-config]").forEach(function (el) {
    var v = cfg[el.getAttribute("data-config")];
    if (v) {
      if (el.tagName === "A") { el.setAttribute("href", "mailto:" + v); }
      el.textContent = v;
      el.classList.remove("a-renseigner");
    }
  });

  function afficher(zone, etat, message) {
    zone.hidden = false;
    zone.setAttribute("data-etat", etat);
    zone.textContent = message;
  }

  document.querySelectorAll("form[data-table]").forEach(function (form) {
    var zone = form.querySelector(".statut");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
        afficher(zone, "erreur", "Ce formulaire n'est pas encore activé. Écris-nous à l'adresse de contact ci-dessus.");
        return;
      }
      var corps = {};
      Array.prototype.forEach.call(form.elements, function (champ) {
        if (!champ.name || champ.type === "checkbox" || champ.type === "submit") { return; }
        var valeur = champ.value.trim();
        if (valeur !== "") { corps[champ.name] = valeur; }
      });
      var bouton = form.querySelector("button[type=submit]");
      bouton.disabled = true;
      fetch(cfg.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/" + form.getAttribute("data-table"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: cfg.SUPABASE_ANON_KEY,
          Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(corps)
      }).then(function (rep) {
        if (!rep.ok) { throw new Error("HTTP " + rep.status); }
        form.reset();
        afficher(zone, "ok", form.getAttribute("data-succes"));
      }).catch(function (e) {
        afficher(zone, "erreur", "L'envoi a échoué (" + e.message + "). Réessaie plus tard ou écris-nous directement.");
      }).then(function () { bouton.disabled = false; });
    });
  });
})();
