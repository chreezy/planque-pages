// Choisit un nouveau mot de passe après l'e-mail « mot de passe oublié » (GoTrue). Le lien de l'e-mail passe par Supabase,
// qui redirige ici avec le jeton de récupération dans le fragment (#) : il n'est jamais envoyé au serveur web, et il est
// retiré de la barre d'adresse dès sa lecture. Rien n'est changé tant que le formulaire n'est pas envoyé.
(function () {
  "use strict";
  var cfg = window.PLANQUE_CONFIG || {};
  var fragment = new URLSearchParams((window.location.hash || "").slice(1));
  var requete = new URLSearchParams(window.location.search || "");
  var jeton = fragment.get("type") === "recovery" ? fragment.get("access_token") : null;
  var refus = fragment.get("error") || fragment.get("error_code") || requete.get("error") || requete.get("error_code");
  if (window.location.hash || window.location.search) { window.history.replaceState(null, "", window.location.pathname); }

  var formulaire = document.getElementById("formulaire");
  var bouton = document.getElementById("enregistrer");
  var zone = document.getElementById("resultat");
  function afficher(etat, message) { zone.hidden = false; zone.setAttribute("data-etat", etat); zone.textContent = message; }
  function abandonner(message) { formulaire.hidden = true; afficher("erreur", message); }
  var PERIME = "Ce lien n'est plus valable (expiré ou déjà utilisé). Redemande un e-mail avec « Mot de passe oublié » dans l'application.";

  if (refus) { abandonner(PERIME); return; }
  if (!jeton) { abandonner("Lien incomplet. Ouvre le lien reçu par e-mail, ou redemande-en un dans l'application."); return; }
  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) { abandonner("Le changement de mot de passe n'est pas encore activé."); return; }

  var base = cfg.SUPABASE_URL.replace(/\/+$/, "") + "/auth/v1/";
  function entetes() { return { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + jeton }; }

  function motif(statut, code) {
    if (code === "same_password") { return "Choisis un mot de passe différent de l'ancien."; }
    if (code === "weak_password") { return "Mot de passe trop faible : allonge-le ou évite les suites trop courantes."; }
    if (statut === 401 || statut === 403) { return PERIME; }
    if (statut === 429) { return "Trop d'essais : patiente un moment puis réessaie."; }
    return "L'enregistrement a échoué (HTTP " + statut + "). Réessaie plus tard.";
  }

  formulaire.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var mdp = document.getElementById("mdp").value;
    if (mdp.length < 6) { afficher("erreur", "6 caractères au minimum."); return; }
    if (mdp !== document.getElementById("mdp2").value) { afficher("erreur", "Les deux saisies sont différentes."); return; }
    bouton.disabled = true;
    fetch(base + "user", { method: "PUT", headers: entetes(), body: JSON.stringify({ password: mdp }) }).then(function (rep) {
      if (rep.ok) {
        formulaire.reset();
        formulaire.hidden = true;
        afficher("ok", "C'est fait. Reconnecte-toi dans l'application avec ton nouveau mot de passe.");
        // La session ouverte par le lien ne sert plus : on la ferme (sans conséquence si l'appel échoue).
        fetch(base + "logout?scope=local", { method: "POST", headers: entetes() }).catch(function () {});
        return null;
      }
      return rep.json().catch(function () { return {}; }).then(function (corps) {
        afficher("erreur", motif(rep.status, corps.error_code));
        bouton.disabled = false;
      });
    }).catch(function () {
      afficher("erreur", "Pas de connexion : réessaie plus tard.");
      bouton.disabled = false;
    });
  });
})();
