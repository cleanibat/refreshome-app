"use strict";
/* Contrôle commercial : la liste du matin et le bilan du soir, dans l'onglet d'Inès. Règles et données : docs/CONTROLE_COMMERCIAL.md.
   Rien ici n'envoie de message ni ne modifie Pipedrive. Utilise h, api, quand et nombre, définis dans app.js. */
const Controle = (() => {
  let D = null, erreur = "", vueIci = "suivre", ouvert = null, geste = "", info = "", defaire = null, glisse = null, enGeste = false, occupe = false, charge = 0, enCours = false; const histo = {};
  const REGLES = { appel: "Appel manqué", devis: "Devis sans relance", suite: "Sans prochaine action", signe: "Signé sans date" };
  const DELAIS = { appel: [["appel_delai_min", "minutes de travail pour répondre"]], devis: [["devis_jours", "jours ouvrés avant la 1re relance"], ["devis_jours_2", "jours avant la 2e"], ["devis_jours_3", "jours avant la 3e"]], suite: [["suite_jours", "jours de silence"]], signe: [["signe_jours", "jours ouvrés après la signature"]] };
  const FAUX = ["Pas un client", "Déjà fait, par un autre moyen", "Information fausse", "Client à ne pas relancer"];
  const FIN = { traitee: "Déclaré fait", resolue: "Réglé", fausse: "Fausse alerte", caduque: "Retiré" }, GESTE = { traiter: "marqué traité", reporter: "reporté", attribuer: "attribué", fausse: "fausse alerte", rouvrir: "rouvert" };
  const euros = n => n == null ? "montant inconnu" : nombre(Math.round(n)) + " €", jour = d => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  const pluriel = (n, un, des) => n + " " + (n > 1 ? des : un), tel = t => /^\+33\d{9}$/.test(t) ? ("0" + t.slice(3)).replace(/(\d{2})(?=\d)/g, "$1 ") : t;
  const redessiner = () => { if (enGeste) return; if (ici === "setting" && onglet === "controle") { const c = $("corps"), y = c.scrollTop; c.replaceChildren(vue()); c.scrollTop = y } };
  async function charger() { if (enCours) return; enCours = true; try { D = await api("controle"); erreur = ""; charge = Date.now() } catch (e) { if (e.message !== "sortie") erreur = "Liste non chargée, nouvel essai dans un instant." } enCours = false; redessiner() }
  async function agir(x, g, c = {}, dit = "") {
    if (occupe) return; occupe = true; redessiner();
    try { const r = await api("controle-agir", { id: x.id, geste: g, ...c }); info = r.ok ? dit : "Pas enregistré : le dossier a changé entre-temps."; if (r.ok) { delete histo[x.id]; defaire = g === "traiter" || g === "fausse" ? x.id : null; glisse = null; if (g !== "attribuer") ouvert = null; geste = "" } }
    catch { info = "Pas enregistré, réessaie." }
    occupe = false; await charger(); rafraichir() }

  const bouton = (t, f, c = "sombre", p = {}) => h("button", { type: "button", className: c, disabled: occupe, onclick: f, ...p }, t);
  function saisie(x) {
    if (geste === "reporter") {
      const min = new Date(D.aujourdhui + "T12:00:00"); min.setDate(min.getDate() + 1); const iso = d => d.toLocaleDateString("sv-SE"), plus = n => { const d = new Date(D.aujourdhui + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d) };
      const d = h("input", { type: "date", min: iso(min), value: x.reporte_au || plus(3), required: true, "aria-label": "Date du report" }), t = h("input", { type: "text", maxLength: 500, value: x.prochaine_action || "", placeholder: "Prochaine action, par exemple : rappeler après 17 h", "aria-label": "Prochaine action", autocomplete: "off" });
      return h("form", { onsubmit: e => { e.preventDefault(); if (d.value) agir(x, "reporter", { date: d.value, texte: t.value }, "Reporté au " + jour(d.value) + ".") } }, d, t, h("button", { className: "clair", disabled: occupe }, "Reporter")) }
    if (geste === "fausse") { const t = h("input", { type: "text", maxLength: 500, placeholder: "Autre raison, avec tes mots", "aria-label": "Autre raison", autocomplete: "off" }), va = m => agir(x, "fausse", { texte: m }, m === FAUX[0] ? "Retenu : ce numéro ne fera plus d'alerte." : "Retenu, l'alerte ne reviendra pas.");
      return h("div", {}, h("div", { className: "puces" }, FAUX.filter(m => m !== FAUX[0] || x.telephone).map(m => bouton(m, () => va(m), ""))), h("form", { onsubmit: e => { e.preventDefault(); if (t.value.trim()) va(t.value.trim()) } }, t, h("button", { className: "clair", disabled: occupe }, "Enregistrer"))) }
    if (geste === "attribuer") return h("div", { className: "puces" }, D.personnes.map(p => bouton(p, () => agir(x, "attribuer", { texte: p }, "Attribué : " + p + "."), "", { "aria-pressed": String(x.attribue_a === p) })), x.attribue_a ? bouton("Personne", () => agir(x, "attribuer", {}, "Plus attribué."), "") : null);
    if (geste === "historique") { const H = histo[x.id]; if (!H) { api("controle-historique", { id: x.id }).then(r => { histo[x.id] = r; redessiner() }).catch(() => { histo[x.id] = { echanges: [], journal: [], rate: true }; redessiner() }); return h("p", { className: "pense" }, "Lecture de l'historique…") }
      if (H.rate) { delete histo[x.id]; return h("p", { className: "rate", role: "alert" }, "Historique non chargé. Ferme et rouvre pour réessayer.") }
      const ligne = (le, t, d) => h("li", {}, h("time", {}, quand(le)), h("span", {}, t, d ? h("small", {}, d) : null));
      return h("div", { className: "historique" }, h("b", {}, "Échanges trouvés"), H.echanges.length ? h("ul", {}, H.echanges.map(e => ligne(e.le, e.quoi + (e.duree_s ? ", " + (e.duree_s < 90 ? e.duree_s + " s" : Math.round(e.duree_s / 60) + " min") : ""), e.texte))) : h("p", {}, "Aucun. WhatsApp et les e-mails ne sont pas lus."), h("b", {}, "Suivi de l'alerte"), h("ul", {}, H.journal.map(j => ligne(j.le, (j.par === "système" ? "" : j.par + " : ") + (GESTE[j.action] || j.action), j.detail)))) }
    return null }
  /* Glisser à gauche découvre deux gestes ; rien n'est décidé sans toucher l'un des deux. Au clavier et à la souris, les mêmes gestes sont dans le dossier ouvert. */
  function tirer(z, x) {
    const L = 184, b = z.firstChild, poser = d => { b.style.transform = d ? "translateX(" + -d + "px)" : "" }; let x0 = 0, y0 = 0, d = 0, sens = "", base = 0;
    const T = h("div", { className: "tirette" + (glisse === x.id ? " vu" : "") }, h("button", { type: "button", tabIndex: -1, onclick: () => { glisse = null; ouvert = x.id; geste = "fausse"; info = ""; redessiner() } }, "Fausse alerte"), h("button", { type: "button", tabIndex: -1, disabled: occupe, onclick: () => agir(x, "traiter", {}, "Marqué traité.") }, "Traité")); T.setAttribute("aria-hidden", "true"); z.append(T);
    if (glisse === x.id) poser(L);
    b.addEventListener("touchstart", e => { if (e.touches.length > 1) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; sens = ""; base = glisse === x.id ? L : 0; d = base; T.style.height = b.offsetHeight + "px" }, { passive: true });
    b.addEventListener("touchmove", e => { const dx = x0 - e.touches[0].clientX, dy = Math.abs(e.touches[0].clientY - y0); if (!sens && (Math.abs(dx) > 8 || dy > 8)) sens = Math.abs(dx) > dy ? "x" : "y"; if (sens !== "x") return; enGeste = true; z.classList.add("tire"); d = Math.max(0, Math.min(L + 16, base + dx)); poser(d) }, { passive: true });
    const lache = () => { if (sens !== "x") return; enGeste = false; z.classList.remove("tire"); const o = d > L / 2; glisse = o ? x.id : glisse === x.id ? null : glisse; poser(o ? L : 0); T.classList.toggle("vu", o); if (o) document.querySelectorAll(".tirette.vu").forEach(t => { if (t !== T) { t.classList.remove("vu"); t.parentNode.firstChild.style.transform = "" } }) };
    b.addEventListener("touchend", lache); b.addEventListener("touchcancel", lache);
    b.addEventListener("click", e => { if (sens === "x" || glisse === x.id) { e.stopImmediatePropagation(); if (sens !== "x") { glisse = null; poser(0); T.classList.remove("vu") } sens = "" } }, true); return z }
  function dossier(x) {
    const o = ouvert === x.id, basculer = g => () => { geste = geste === g ? "" : g; info = ""; redessiner() };
    const z = h("article", { className: "dossier" + (o ? " ouvert" : "") }, h("button", { type: "button", className: "tete-dossier", "aria-expanded": String(o), onclick: () => { ouvert = o ? null : x.id; geste = ""; info = ""; redessiner() } },
      h("i", { className: "etat " + (x.liste === "cloturer" || x.a_verifier ? "" : x.regle === "appel" ? "mal" : "attente"), title: x.a_verifier ? "À vérifier" : REGLES[x.regle] }),
      h("span", {}, h("b", {}, x.nom || tel(x.telephone) || "Client inconnu"), h("span", {}, x.raison), x.a_verifier ? h("span", { className: "doute" }, "À vérifier : " + x.a_verifier) : null, x.statut === "reportee" ? h("span", { className: "doute" }, "Reporté au " + jour(x.reporte_au)) : null, x.prochaine_action ? h("span", {}, "Prévu : " + x.prochaine_action) : null),
      h("span", { className: "droite" }, h("b", {}, x.montant == null ? "" : euros(x.montant)), h("span", {}, x.action), x.attribue_a ? h("span", {}, x.attribue_a) : null)));
    if (o) z.append(h("div", { className: "suivi" }, h("p", {}, REGLES[x.regle] + ". " + (x.dernier_le ? "Dernier échange : " + x.dernier_quoi.toLowerCase() + ", " + quand(x.dernier_le) + "." : "Aucun échange trouvé.") + (x.montant == null ? " Montant inconnu." : "")),
      h("div", { className: "liens" }, x.telephone ? h("a", { href: "tel:" + x.telephone }, "Appeler le " + tel(x.telephone)) : null, x.deal_id && /^https:\/\//.test(D.pipedrive || "") ? h("a", { href: D.pipedrive + encodeURIComponent(x.deal_id), target: "_blank", rel: "noopener noreferrer" }, "Ouvrir dans Pipedrive") : null),
      h("div", { className: "puces gestes" }, bouton("Traité", () => agir(x, "traiter", {}, "Marqué traité. Il sera confirmé dès qu'un appel ou un SMS est retrouvé."), "clair"), ...[["reporter", "Reporter"], ["attribuer", "Attribuer"], ["historique", "Historique"], ["fausse", "Fausse alerte"]].map(([g, t]) => bouton(t, basculer(g), "", { "aria-pressed": String(geste === g) }))),
      geste ? h("div", { className: "question" }, saisie(x)) : null));
    return x.statut === "ouverte" && !o ? tirer(z, x) : z }

  function bilan(b, titre) {
    const L = [["Détecté", b.detecte], ["Déclaré fait", b.declare, b.declare ? "dont " + b.declare_confirme + " confirmé" + (b.declare_confirme > 1 ? "s" : "") + " par un appel ou un SMS" : ""], ["Réglé sans clic", b.confirme, "appel, SMS ou date retrouvés"], ["Reporté", b.reporte], ["Fausses alertes", b.fausse], ["Restant", b.restant, b.restant_a_verifier ? "dont " + b.restant_a_verifier + " à vérifier" : ""], ["Montant restant", b.montant_restant == null ? "inconnu" : euros(b.montant_restant), b.montants_inconnus ? pluriel(b.montants_inconnus, "client sans montant connu", "clients sans montant connu") : ""]];
    return h("section", { className: "bilan" }, h("h2", {}, titre), h("dl", {}, L.map(([t, n, d]) => h("div", {}, h("dt", {}, t), h("dd", {}, String(n), d ? h("small", {}, d) : null)))),
      b.rouges.length ? h("div", { className: "rouges" }, h("b", {}, pluriel(b.rouges.length, "appel manqué non réglé", "appels manqués non réglés")), b.rouges.map(r => h("p", {}, (r.nom || "Client inconnu") + " : " + r.raison))) : h("p", { className: "vide" }, "Aucun appel manqué en attente.")) }
  function reglages() {
    const regler = async (cle, valeur, e) => { e.target.disabled = true; try { const r = await api("controle-regler", { cle, valeur }); info = r.ok ? "Réglage enregistré, pris en compte au prochain passage." : "Valeur refusée, rien n'a changé." } catch { info = "Pas enregistré, réessaie." } await charger(); rafraichir() };
    return h("div", { className: "reglages" }, Object.entries(REGLES).map(([k, t]) => h("fieldset", {}, h("label", {}, h("input", { type: "checkbox", checked: D.reglages["regle_" + k] === true, onchange: e => regler("regle_" + k, e.target.checked, e) }), h("b", {}, t)),
      DELAIS[k].map(([c, d]) => h("label", {}, h("input", { type: "number", inputMode: "numeric", value: D.reglages[c], onchange: e => { const n = Number(e.target.value); if (Number.isInteger(n) && e.target.value !== "") regler(c, n, e) } }), d))))) }

  function vue() {
    if (!D || Date.now() - charge > 6e4 && !ouvert && vueIci !== "reglages") setTimeout(charger, D ? 0 : erreur ? 5000 : 0);
    if (!D) return h("p", { className: "vide", role: "status" }, erreur || "Chargement de la liste…");
    const P = D.alertes.filter(x => x.liste === "priorite" && x.statut === "ouverte"), R = D.alertes.filter(x => x.statut === "reportee"), K = D.alertes.filter(x => x.liste === "cloturer" && x.statut === "ouverte");
    const V = { suivre: "À traiter " + P.length, reportes: R.length ? "Reportés " + R.length : "", cloturer: K.length ? "À clôturer " + K.length : "", regles: "Réglés", bilan: "Bilan", reglages: "Réglages" }; if (!V[vueIci]) vueIci = "suivre";
    const retard = D.sources.filter(s => !s.ok), bloquees = Object.keys(REGLES).filter(k => D.reglages["regle_" + k] && retard.some(s => s.regles.includes(k)));
    const liste = (l, vide) => l.length ? l.map(dossier) : h("p", { className: "vide" }, vide);
    return h("div", { className: "controle entre" }, h("div", { className: "puces vues", role: "group", "aria-label": "Contrôle commercial" }, Object.entries(V).filter(([, t]) => t).map(([k, t]) => bouton(t, () => { vueIci = k; ouvert = null; geste = ""; info = ""; redessiner() }, "", { "aria-pressed": String(vueIci === k) }))),
      h("p", { className: "info", role: "status" }, info || erreur, info && defaire ? bouton("Annuler", () => { const id = defaire; defaire = null; agir({ id }, "rouvrir", {}, "Dossier rouvert.") }, "") : null),
      bloquees.length ? h("p", { className: "retard" }, "Données en retard (" + retard.map(s => s.nom.toLowerCase() + (s.jusqua ? ", lu " + quand(s.jusqua) : ", jamais lu")).join(" ; ") + "). En pause : " + bloquees.map(k => REGLES[k].toLowerCase()).join(", ") + ".") : null,
      D.etapes_inconnues.length ? h("p", { className: "retard" }, "Étapes introuvables dans Pipedrive, sans doute renommées : " + D.etapes_inconnues.join(", ") + ".") : null,
      vueIci === "suivre" ? liste(P, bloquees.length ? "Rien à montrer tant que les données sont en retard." : "Rien à traiter pour l'instant.") : vueIci === "reportes" ? liste(R, "Aucun dossier reporté.") : vueIci === "cloturer" ? liste(K, "Rien à clôturer.") : vueIci === "reglages" ? reglages()
        : vueIci === "bilan" ? h("div", {}, bilan(D.bilan, "Aujourd'hui, en cours"), D.bilans.map(b => bilan(b, "Bilan du " + jour(b.jour))))
          : D.closes.length ? D.closes.map(x => h("article", { className: "acte" }, h("div", {}, h("b", {}, x.nom || "Client inconnu"), h("time", {}, quand(x.clos_le))), h("p", {}, x.raison), h("p", {}, FIN[x.statut] + (x.clos_par ? " par " + x.clos_par : "") + (x.motif ? " : " + x.motif : "") + (x.preuve ? ". " + x.preuve : x.statut === "traitee" ? ", pas encore confirmé par un appel ou un SMS" : "") + "."), x.statut === "traitee" || x.statut === "fausse" ? bouton("Rouvrir", () => agir(x, "rouvrir", {}, "Dossier rouvert."), "discret") : null)) : h("p", { className: "vide" }, "Rien de réglé depuis 7 jours.")) }
  return { vue } })();
