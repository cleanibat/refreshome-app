"use strict";
/* Le cadre : trois rubriques, une barre pour demander, et le retour. L'adresse dit où l'on est, pour que « retour » marche partout.
   Repris de la plateforme d'Aymeric (controleur-agents, hub/js/app.js, 26/12/2026). */
const RUBRIQUES = [["", "Aujourd'hui", "jour"], ["clients", "Clients", "clients"], ["agents", "Agents", "agents"]], rubriques = () => RUBRIQUES.filter(r => r[0] !== "clients" || avecControle());
let ici = [], avant = null, places = {}, pileVue = "", aRevoir = false;
const lire = () => { let l = decodeURIComponent(location.hash.slice(1)).split("/").filter(Boolean); if (AGENTS[l[0]]) l = l[1] === "controle" ? ["clients"] : ["agents", l[0], ...(l[1] === "choix" ? ["verifier"] : l.slice(1))]; /* anciennes adresses */ if (l[0] === "agents") { if (!AGENTS[l[1]]) return ["agents"]; if (l[2] && l[2] !== "activite" && !(l[2] === "verifier" && l[1] === "setting")) l.length = 2; return l.slice(0, 3) } return l[0] === "clients" ? l.slice(0, 2) : [] };
const aller = (v, remplacer_) => { if (decodeURIComponent(location.hash.slice(1)) === v) { $("page").scrollTo({ top: 0, behavior: calme.matches ? "auto" : "smooth" }); return } if (remplacer_) { history.replaceState(history.state, "", "#" + v); route() } else location.hash = v };
const vue = () => { const [r, x, o] = ici; if (!E) return h("div", { className: "vue" }, tete1("Aujourd'hui"), h("div", { className: "squelette", "aria-label": "Chargement" }, h("i"), h("i"), h("i"))); return r === "clients" && avecControle() ? x ? vueClient(x) : vueClients() : r === "agents" ? x ? vueAgent(x, o) : vueAgents() : vueJournee() };
const profond = () => ici.length > 1, parent = () => ici[2] === "activite" ? "agents/" + ici[1] : ici[2] ? "" : ici[0], parle = () => ici[0] === "agents" && !!ici[1] && !ici[2], verifie = () => ici[2] === "verifier";
const ecrit = () => { const e = document.activeElement; return !!e && /^(TEXTAREA|INPUT)$/.test(e.tagName) && e.type !== "checkbox" && e.type !== "date" };
function dessiner(force) {
  if (enGeste) { aRedessiner = true; return } const P = $("page"), y = P.scrollTop, meme = avant === ici.join("/"); if (parle() && meme) { barres(); return }
  /* La pile a pu changer pendant qu'il la regarde (tranchée sur Telegram, client qui réécrit). On ne touche à rien s'il est en train d'écrire. */
  if (verifie() && meme && !force) { if (signePile() === pileVue) { aRevoir = false; barres(); return } if (P.querySelector("[data-pris]:not(.part)") || document.querySelector("dialog[open]") || P.contains(document.activeElement) && ecrit()) { aRevoir = true; barres(); return } }
  aRevoir = false; if (verifie()) pileVue = signePile();
  const deplies = [...P.querySelectorAll("details[open]>summary")].map(x => x.textContent), f = document.activeElement, cle = f?.closest?.("#page") && f.type === "search" ? f.selectionStart : null; remplacer(P, vue());
  if (meme) { P.querySelectorAll("details>summary").forEach(x => { if (deplies.includes(x.textContent)) x.closest("details").open = true }); P.scrollTop = force ? 0 : y; if (cle != null) { const i = P.querySelector("input[type=search]"); i?.focus(); i?.setSelectionRange(cle, cle) } } barres() }
function route() {
  const v = lire(), nouveau = v.join("/"), arriere = avant != null && avant.startsWith(nouveau) && avant !== nouveau, plus = v.length > (avant ? avant.split("/").length : 0); if (avant != null) places[avant] = $("page").scrollTop; document.body.classList.remove("reduit"); if (ici[0] === "agents" && ici[1] && nouveau !== ici.join("/")) D[ici[1]]?.fermer(); ici = v; finDictee(); if (!verifie()) { devant = ""; passes = [] } document.body.classList.toggle("parle", parle()); document.body.classList.toggle("profond", profond()); document.body.classList.toggle("verifie", verifie());
  const pose = () => { avant = null; dessiner(); avant = nouveau; $("page").scrollTop = parle() ? $("page").scrollHeight : arriere || !plus ? places[nouveau] || 0 : 0 }; if (document.startViewTransition && !calme.matches && avant != null && !large.matches && (arriere || plus) && !event?.hasUAVisualTransition) { const R = document.documentElement; R.dataset.sens = arriere ? "arriere" : "avant"; R.classList.add("change-page"); const V = document.startViewTransition(pose); V.ready.catch(() => { }); V.finished.catch(() => { }).finally(() => R.classList.remove("change-page")) } else pose() }

/* Les deux barres : en bas sur téléphone, à gauche sur ordinateur. */
function barres() {
  const n = aVerifier().length, r0 = ici[0] || "", x = ici[0] === "clients" && ici[1] ? (C?.alertes || []).find(y => String(y.id) === ici[1]) : null, nom = verifie() ? "À vérifier" : x ? nomClient(x) : ici[1] && AGENTS[ici[1]] ? nomDe(ici[1]) : RUBRIQUES.find(y => y[0] === r0)[1];
  document.title = (n ? `(${n}) ` : "") + nom; n && navigator.setAppBadge ? navigator.setAppBadge(n).catch(() => { }) : navigator.clearAppBadge?.().catch(() => { });
  const lien = ([k, t, i]) => h("a", { href: "#" + k, "aria-current": r0 === k ? "page" : null, onclick: e => { if (r0 === k && !profond()) { e.preventDefault(); aller(k) } } }, icone(i), h("span", {}, t), k === "" && n ? h("span", { className: "compte", "aria-label": n + " à vérifier" }, String(n)) : k === "agents" && Object.keys(AGENTS).some(nonLu) ? h("i", { className: "point", "aria-label": "Une réponse" }) : null), R = rubriques();
  document.documentElement.style.setProperty("--rubriques", R.length); $("onglets").replaceChildren(...R.map(lien)); $("cote-liens").replaceChildren(...R.map(lien));
  $("cote-agents").replaceChildren(...Object.keys(AGENTS).map(a => h("a", { href: "#agents/" + a, "aria-current": ici[1] === a ? "page" : null }, h("span", { className: "portrait" }, tete(a, "mini"), h("i", { className: "etat " + etatDe(a)[0] })), h("span", {}, nomDe(a), h("small", {}, maj(AGENTS[a].role)), ["attente", "mal"].includes(etatDe(a)[0]) ? h("small", { className: etatDe(a)[0] }, etatDe(a)[1]) : null), nonLu(a) ? h("i", { className: "point" }) : null)));
  $("retour").replaceChildren(icone("gauche"), h("span", {}, parent() === "clients" ? "Clients" : parent() === "agents" ? "Agents" : parent() ? "Discussion" : "Aujourd'hui")); $("nav-titre").textContent = nom; const c = $("composeur"); if (parle() && c.dataset.a !== ici[1]) { c.dataset.a = ici[1]; const t = c.querySelector("textarea"); t.value = ""; t.placeholder = "Écrire à " + nomDe(ici[1]); t.dispatchEvent(new Event("input")) } }

/* L'entrée : identifiant et mot de passe, puis un jeton. */
function entree() {
  document.body.className = "entree"; const f = $("connexion"); f.hidden = false;
  f.onsubmit = async e => { e.preventDefault(); const b = $("entrer"), t = $("entree-avis"), id = $("identifiant").value.trim(), m = $("mdp").value; if (!id || !m) { t.textContent = "Écris ton identifiant et ton mot de passe."; return }
    b.disabled = true; t.textContent = ""; J = null; try { const r = await appel("entrer", { identifiant: id, mot_de_passe: m }); if (r.ok) { jeton.garder((await r.json()).jeton); location.reload(); return } t.textContent = r.status === 429 ? "Trop d'essais. Réessaie dans 15 minutes." : r.status === 401 ? "Identifiant ou mot de passe incorrect." : "Le service ne répond pas. Réessaie dans un instant." } catch { t.textContent = "Pas de connexion. Réessaie." } b.disabled = false } }

function depart() {
  const c = $("composeur"), t = c.querySelector("textarea"), taille = () => { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 150) + "px"; c.classList.toggle("ecrit", !!t.value.trim()) };
  t.oninput = taille; t.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !tactile) { e.preventDefault(); c.requestSubmit() } }; c.onsubmit = async e => { e.preventDefault(); const x = t.value; if (!x.trim()) return; t.value = ""; taille(); if (await D[ici[1]]?.envoyer(x) === false) { t.value = [t.value, x].filter(Boolean).join("\n"); taille() } };
  c.querySelector(".mic").hidden = !micPossible; c.querySelector(".mic").onclick = () => demander({ agent: ici[1], titre: nomDe(ici[1]), parler: true });
  $("demande-ecrire").onclick = () => demander(); $("demande-parler").onclick = () => demander({ parler: true }); $("demande-parler").hidden = !micPossible; $("retour").onclick = () => aller(parent()); mettre($("fiche-agent"), icone("info")); $("fiche-agent").onclick = () => aller("agents/" + ici[1] + "/activite"); $("cote-reglages").onclick = () => { if (E) ouvrirReglages() }; $("cote-demande").onclick = () => demander();
  addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (E && !document.querySelector("dialog")) demander() } });
  /* En descendant, la barre « Demander » s'efface et rend la place ; elle revient dès qu'on remonte. */
  let y0 = 0; $("page").addEventListener("scroll", () => { const y = $("page").scrollTop, fond = $("page").scrollHeight - $("page").clientHeight - y; document.body.classList.toggle("defile-haut", y > 44); if (Math.abs(y - y0) < 12) return; document.body.classList.toggle("reduit", y > y0 && y > 90 && fond > 4); y0 = y }, { passive: true });
  /* Clavier ouvert : toute l'appli se range dans la partie visible, au-dessus de lui. Sa hauteur est retenue : la fois suivante, la place est faite avant qu'il arrive.
     On part de la vraie hauteur de la page : ajoutée à l'écran d'accueil, iOS en annonce une plus courte de la barre de l'heure. */
  const V = window.visualViewport, R = document.documentElement, sens = () => "clavier-" + (innerWidth > innerHeight ? "l" : "p"); let sans = innerHeight;
  const pleine = () => parseFloat(R.style.getPropertyValue("--h")) || (sans = ecrit() ? Math.max(sans, innerHeight) : innerHeight), dansPage = () => { const e = document.activeElement; if ($("page").contains(e)) e.scrollIntoView({ block: "center" }) };
  const ranger = (haut, H) => { const neuf = !document.body.classList.contains("clavier"); R.style.setProperty("--vt", haut + "px"); R.style.setProperty("--vh", H + "px"); document.body.classList.add("clavier"); if (parle()) $("page").scrollTop = $("page").scrollHeight; else if (neuf) dansPage() };
  const clavier = () => { const H = pleine(), k = H - V.height; if (ecrit() && k > 150 && V.scale < 1.1) { if (V.offsetTop > 1) scrollTo(0, 0); ranger(V.offsetTop, V.height); garde.ecrire(sens(), Math.round(k)) } else document.body.classList.remove("clavier") };
  if (V && tactile) { V.addEventListener("resize", clavier); V.addEventListener("scroll", clavier);
    addEventListener("focusin", () => { if (!ecrit()) return; const k = garde.lire(sens(), 0); if (k > 150 && k < pleine() * .7) ranger(0, pleine() - k); setTimeout(clavier, 700); setTimeout(() => { if (ecrit()) montrerChamp(document.activeElement) }, 450) });
    addEventListener("focusout", () => setTimeout(() => { if (!ecrit()) document.body.classList.remove("clavier") }, 30)) }
  /* Ajoutée à l'écran d'accueil : iOS annonce une page trop courte de la hauteur de la barre d'état. */
  if (navigator.standalone) { R.classList.add("appli"); const f = () => { const l = matchMedia("(orientation:landscape)").matches; R.style.setProperty("--h", (l ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height)) + "px") }; f(); addEventListener("resize", f) }
  addEventListener("hashchange", route); let R0 = ""; change(() => { const r = String(avecControle()); if (r !== R0) { R0 = r; avant = null; route() } else dessiner() }); route();
  const passer = () => rafraichir().catch(e => { if (e.message !== "sortie" && !E) $("page").replaceChildren(h("div", { className: "vue" }, tete1("Aujourd'hui"), h("div", { className: "carte calme" }, h("p", {}, "Pas de connexion. Nouvel essai dans un instant.")))) }); passer();
  setInterval(() => { if (!document.hidden) passer() }, 20000); document.addEventListener("visibilitychange", () => { if (!document.hidden) passer() }) }

/* Une autre page ne peut pas afficher celle-ci dans un cadre pour faire cliquer Marius à son insu. */
if (window.top !== window.self && !window.DEMO) document.body.replaceChildren();
else if (!J && !window.DEMO) entree();
else depart();
