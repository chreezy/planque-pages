// Confirme un jeton reçu par e-mail (RPC confirmer_jeton). Le jeton est dans le fragment (#) : il n'est jamais envoyé au serveur web,
// et un simple chargement de la page (antivirus, aperçu) ne confirme rien : il faut appuyer sur le bouton.
(function () {
  "use strict";
  var cfg = window.PLANQUE_CONFIG || {};
  var jeton = "";
  // Un lien abîmé (« % » isolé) ne doit pas arrêter le script : le message « lien invalide » doit s'afficher.
  try { jeton = decodeURIComponent((window.location.hash || "").slice(1)); } catch (e) { jeton = ""; }
  var bouton = document.getElementById("confirmer");
  var zone = document.getElementById("resultat");
  function afficher(etat, message) { zone.hidden = false; zone.setAttribute("data-etat", etat); zone.textContent = message; }
  if (!/^[0-9a-f]{64}$/.test(jeton)) { bouton.disabled = true; afficher("erreur", "Lien incomplet ou invalide. Ouvre le lien reçu par e-mail en entier."); return; }
  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) { bouton.disabled = true; afficher("erreur", "La confirmation n'est pas encore activée."); return; }
  bouton.addEventListener("click", function () {
    bouton.disabled = true;
    fetch(cfg.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/rpc/confirmer_jeton", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY },
      body: JSON.stringify({ p_jeton: jeton })
    }).then(function (rep) {
      if (!rep.ok) { throw new Error("lien expiré ou invalide"); }
      return rep.json();
    }).then(function (r) {
      afficher("ok", r.type === "suppression" ? "C'est confirmé : ton compte est supprimé." : "C'est confirmé : ta demande de retrait est enregistrée.");
    }).catch(function (e) {
      afficher("erreur", "La confirmation a échoué (" + e.message + ").");
      bouton.disabled = false;
    });
  });
})();
