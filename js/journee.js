"use strict";
/* Aujourd'hui : une phrase qui résume, ce qui attend sa décision, ce qu'il faut faire, les prochains chantiers. Tout le reste se déplie. */
const bloc = (titre, contenu, o = {}) => h("section", { className: "bloc " + (o.classe || "") }, titre ? h("div", { className: "bloc-titre" }, h("h2", {}, titre), o.a ? h("button", { type: "button", onclick: o.a[1] }, o.a[0]) : o.n ? h("span", { className: "compte" }, String(o.n)) : null) : null, contenu);
const tete1 = (titre, sur, droite) => h("header", { className: "tete-page" }, h("div", {}, sur ? h("p", { className: "sur" }, sur) : null, h("h1", {}, titre)), droite);
function cartePanne(i, alerte) { const [quoi, geste] = i.message.split(/\. À faire :? ?/); return h("button", { type: "button", className: "carte panne" + (alerte ? " alerte" : ""), onclick: () => aller("agents/" + i.agent + "/activite") }, icone("alerte"), h("span", {}, h("b", {}, complet(i.agent)), h("span", {}, maj(quoi.replace(/\.$/, "")) + "."), geste ? h("span", { className: "geste" }, "À faire : " + geste) : null)) }

/* Glisser à droite : fait. À gauche, comme dans Mail : un peu, « Demain » et « Supprimer » apparaissent ; jusqu'au bout, la tâche est supprimée. */
const TIROIR = 176; let tiroir = null, enGeste = false, aRedessiner = false;
const refermer = sauf => { if (tiroir && tiroir.li !== sauf) tiroir.fermer() };
function glisser(li, droite, gauche) {
  const g = li.querySelector(".glisse"), t = li.querySelector(".tiroir"); let x0 = null, y0 = 0, t0 = 0, x = 0, repos = 0, prise = false, arme = 0, lache = -1e9;
  const poser = v => { x = v; g.style.transform = v ? `translateX(${v}px)` : ""; t.style.width = Math.max(TIROIR, -v) + "px"; li.dataset.sens = v > 0 ? "d" : "g" };
  const moi = { li,
    fermer() { if (tiroir === moi) tiroir = null; repos = 0; t.inert = true; poser(0); setTimeout(() => { if (!repos && !prise) li.classList.remove("bouge") }, 340) },
    partir(f) { if (tiroir === moi) tiroir = null; if (calme.matches) return f(); li.dataset.sens = "g"; li.classList.add("bouge", "arme"); li.style.height = li.offsetHeight + "px"; t.style.width = "100%"; g.style.transform = "translateX(-104%)"; setTimeout(() => { li.classList.add("partie"); li.style.height = "0px" }, 170); setTimeout(f, 400) } };
  const ouvrir = () => { refermer(li); tiroir = moi; repos = -TIROIR; t.inert = false; poser(repos) };
  g.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" || !e.isPrimary) return; refermer(li); x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; prise = false });
  g.addEventListener("pointermove", e => { if (x0 == null) return; const dx = e.clientX - x0, L = g.offsetWidth;
    if (!prise) { if (Math.abs(e.clientY - y0) > 10) { x0 = null; return } if (Math.abs(dx) < 12) return; prise = enGeste = true; g.setPointerCapture(e.pointerId); li.classList.add("bouge", "tenue") }
    poser(repos ? Math.min(0, repos + dx) : dx); const a = x > L * .32 ? 1 : x < -L * .58 ? -1 : 0; if (a !== arme) { arme = a; li.classList.toggle("arme", !!a); choc("choix") } });
  const fin = (e, annule) => { if (x0 == null) return; const v = x - repos, vif = Math.abs(v) / Math.max(1, e.timeStamp - t0) > .5; x0 = null; if (!prise) return; prise = enGeste = false; lache = e.timeStamp; li.classList.remove("tenue"); const a = annule ? 0 : arme; arme = 0;
    if (a > 0) { g.style.transform = "translateX(110%)"; setTimeout(droite, 180); setTimeout(() => { g.style.transform = ""; li.classList.remove("bouge", "arme") }, 700) } else if (a < 0) gauche(); else { li.classList.remove("arme"); if (!annule && (x < -TIROIR * .45 || vif && v < -24)) ouvrir(); else moi.fermer() }
    if (aRedessiner) { aRedessiner = false; setTimeout(prevenir, 450) } };
  g.addEventListener("pointerup", e => fin(e)); g.addEventListener("pointercancel", e => fin(e, true));
  /* Le doigt qui vient de glisser ne doit pas aussi ouvrir la fiche ; tiroir ouvert, toucher la ligne le referme. */
  g.addEventListener("click", e => { const reste = e.timeStamp - lache < 350; if (!reste && !repos) return; e.stopPropagation(); e.preventDefault(); if (!reste) moi.fermer() }, true);
  return moi }

function resume() {
  const v = aVerifier().length, n = ouverts().length, r = Object.keys(AGENTS).filter(nonLu), m = []; if (v) m.push(accord(v, "message") + " à vérifier"); if (avecControle() && C) m.push(n ? accord(n, "client") + " à suivre" : v ? null : "Tout est fait"); if (r.length) m.push(r.length > 1 ? r.length + " agents t'ont répondu" : nomDe(r[0]) + " t'a répondu");
  return maj(m.filter(Boolean).join(", ") || "Rien d'urgent") + "." }
/* Les prochains chantiers, tels que Basile (planning) les lit dans l'agenda. */
const jourChantier = d => { const n = -jours(d); return n === 0 ? "Auj." : n === 1 ? "Demain" : new Date(d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }) };
function blocChantiers() { const l = (E.activite?.planning || []).filter(x => x.le && jours(x.le) <= 0);
  return E.agents.planning?.actif ? bloc("Prochains chantiers", h("ul", { className: "liste carte agenda" }, l.length ? l.slice(0, 5).map(x => h("li", {}, h("time", {}, jourChantier(x.le)), h("span", {}, h("b", {}, x.titre || "Sans titre"), x.texte ? h("span", { className: "sous" }, maj(x.texte)) : null))) : h("li", { className: "calme" }, "Aucun chantier à venir dans l'agenda.")), l.length > 5 ? { a: ["Tout voir", () => aller("agents/planning/activite")] } : {}) : null }
const blocReponses = () => { const l = Object.keys(AGENTS).filter(nonLu); return l.length ? bloc("Ils t'ont répondu", h("ul", { className: "liste carte" }, l.map(a => h("li", {}, h("button", { type: "button", className: "ligne-client", onclick: () => aller("agents/" + a) }, tete(a), h("span", {}, h("b", {}, nomDe(a)), h("span", { className: "sous" }, AGENTS[a].fait)), h("i", { className: "point" }), icone("droite", "fleche")))))) : null };
function vueJournee() {
  const a = ouverts(), voir = 6;
  return h("div", { className: "vue journee" }, tete1("Aujourd'hui", maj(jourDit(new Date())), h("button", { type: "button", className: "moi-meme", "aria-label": "Réglages", onclick: ouvrirReglages }, "M")), h("p", { className: "resume" }, resume()),
    h("div", { className: "colonnes" }, h("div", {}, pannes().map(i => cartePanne(i)), alertes().map(i => cartePanne(i, true)), blocVerifier(),
      avecControle() ? C ? bloc("À faire", [retardDonnees(), h("ul", { className: "liste carte" }, a.length ? a.slice(0, voir).map(ligneTache) : h("li", { className: "calme" }, "Aucun client à suivre pour l'instant."), a.length > voir ? h("li", {}, bouton(voirAutres(a.length - voir), () => aller("clients"), { classe: "ligne" })) : null)]) : bloc("À faire", h("p", { className: "pense" }, erreurC ? "Liste non chargée, nouvel essai dans un instant" : "Je regarde tes clients")) : aVerifier().length ? null : h("div", { className: "carte calme" }, h("p", {}, "Rien à faire pour l'instant.")), blocRegles(true)),
      h("div", {}, blocReponses(), blocChantiers())),
    h("p", { className: "pied" }, [E.lecture ? "Mode lecture, aucun SMS n'est envoyé" : null, ...(C?.sources || []).filter(s => s.jusqua).slice(0, 1).map(s => s.nom.charAt(0).toLowerCase() + s.nom.slice(1) + " lus " + quand(s.jusqua)), pannes().length ? null : "aucune panne vue"].filter(Boolean).join(" · "))) }

function ouvrirReglages() {
  const sortir = bouton(window.DEMO ? "Maquette, exemples fictifs" : "Déconnecter tous mes appareils", async e => { const b = e.currentTarget, s = b.querySelector("span"); if (!b.dataset.sur) { b.dataset.sur = 1; s.textContent = "Toucher encore pour confirmer"; return } try { await api("sortir"); oublier() } catch { delete b.dataset.sur; s.textContent = "Pas déconnecté, réessaie" } }, { classe: "ligne rouge", eteint: !!window.DEMO });
  feuille(h("div", { className: "defile reglages" }, h("h2", {}, "Réglages"), h("div", { className: "liste carte" }, [["SMS aux clients", E.lecture ? "aucun envoi" : "envoi ouvert"], ["Tes messages aux agents", E.reponses_le ? "lus " + quand(E.reponses_le) : "pas encore lus"], ...(C?.sources || []).map(s => [s.nom, s.jusqua ? "lus " + quand(s.jusqua) : "jamais lus"])].map(([a, b]) => h("div", { className: "ligne" }, h("span", {}, a), h("span", { className: "valeur" }, b)))), avecControle() && C ? h("div", { className: "liste carte" }, h("button", { type: "button", className: "ligne", onclick: ouvrirSurveillance }, h("span", {}, "Ce qui est surveillé", h("small", {}, "Appels manqués, devis, signatures")), icone("droite", "fleche"))) : null, h("div", { className: "liste carte" }, sortir)), { nom: "Réglages" }) }
