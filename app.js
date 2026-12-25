"use strict";
/* Reprise de la plateforme d'Aymeric (controleur-agents, dossier hub/, 23/12/2026) pour les 4 agents de Marius.
   Prénom, métier, couleur, but et questions de départ : tout se change ici. Portraits : plateforme/portraits. */
const P = { setting: "Inès", comptable: "Jeanne", planning: "Basile", tracking: "Hugo" };
const M = { setting: "agent SMS", comptable: "comptable", planning: "planning", tracking: "rapport" };
const nom = a => P[a] || a, complet = a => P[a] ? P[a] + ", " + M[a] : a, maj = t => t.charAt(0).toUpperCase() + t.slice(1);
const TEINTE = { setting: "#4fbcff", comptable: "#f5c53b", planning: "#2fd0d6", tracking: "#a98bff" };
const tete = (a, c = "") => { const i = h("img", { className: "tete " + c, src: "portraits/" + a + ".webp", alt: "", width: 56, height: 56 }); i.style.setProperty("--teinte", TEINTE[a]); return i };
const A = {
  setting: ["Agent SMS", "Transformer chaque demande en appel avec toi.", ["Quelles demandes attendent une réponse ?", "Pourquoi m'as-tu passé la main la dernière fois ?"]],
  comptable: ["Comptable", "Que chaque dépense ait son justificatif.", ["Quels justificatifs manquent ?", "Qu'est-ce que je dois vérifier ?"]],
  planning: ["Planning", "Que chaque chantier ait sa fiche, à temps.", ["Quelles fiches as-tu créées cette semaine ?", "Que manque-t-il sur les prochains chantiers ?"]],
  tracking: ["Rapport", "Savoir ce qui rapporte et ce qui coûte.", ["Comment s'est passée la semaine ?", "D'où viennent les demandes signées ?"]]
};
const $ = i => document.getElementById(i);
let E = null, brut = "", ici = "", onglet = "parler", fil = [], filBrut = "", attente = 0, faits = {}, passes = [], survol = "";
const h = (t, p = {}, ...e) => { const n = document.createElement(t); for (const k in p) k in n && k !== "list" ? n[k] = p[k] : n.setAttribute(k, p[k]); n.append(...e.flat().filter(x => x != null && x !== false)); return n };
const quand = d => { if (!d) return "jamais"; const x = new Date(d), j = new Date().toDateString() === x.toDateString(); return x.toLocaleString("fr-FR", j ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
const nombre = n => Number(n || 0).toLocaleString("fr-FR"), age = d => d ? (Date.now() - new Date(d)) / 6e4 : 1e9;
/* Connexion : identifiant et mot de passe, puis un jeton. window.API vient de config.js. */
/* D'autres pages partagent l'adresse cleanibat.github.io : dans un navigateur, le jeton ne vit que dans l'onglet. Dans l'appli ajoutée à l'écran d'accueil
   de l'iPhone, dont la mémoire est séparée de Safari, il reste 30 jours. */
const coffre = () => navigator.standalone ? localStorage : sessionStorage;
const jeton = { lire: () => { try { return coffre().getItem("refreshome-jeton") } catch { return null } }, garder: j => { try { j ? coffre().setItem("refreshome-jeton", j) : coffre().removeItem("refreshome-jeton") } catch { } } };
let J = jeton.lire();
const appel = (a, c) => fetch(window.API + "/" + a, { method: "POST", headers: { "content-type": "application/json", ...(J ? { authorization: "Bearer " + J } : {}) }, body: JSON.stringify(c), credentials: "omit", referrerPolicy: "no-referrer" });
async function api(a, c = {}) { if (window.DEMO) return window.DEMO(a, c); if (!J) throw Error("sortie"); const r = await appel(a, c); if (r.status === 401) { jeton.garder(null); location.reload(); throw Error("sortie") } if (!r.ok) throw Error(r.status); return r.json() }
function entree() {
  document.body.className = "entree"; const f = $("connexion"); f.hidden = false; $("rail").remove(); $("scene").remove();
  f.onsubmit = async e => { e.preventDefault(); const b = $("entrer"), t = $("avis"), id = $("identifiant").value.trim(), m = $("mdp").value; if (!id || !m) { t.textContent = "Écris ton identifiant et ton mot de passe."; return }
    b.disabled = true; t.textContent = ""; J = null; try { const r = await appel("entrer", { identifiant: id, mot_de_passe: m }); if (r.ok) { jeton.garder((await r.json()).jeton); location.reload(); return } t.textContent = r.status === 429 ? "Trop d'essais. Réessaie dans 15 minutes." : r.status === 401 ? "Identifiant ou mot de passe incorrect." : "Le service ne répond pas. Réessaie dans un instant." } catch { t.textContent = "Pas de connexion. Réessaie." } b.disabled = false } }

/* Réponses pas encore ouvertes, mémorisées sur cet appareil. À la première visite, tout l'historique compte comme lu. */
let lus = null; try { lus = JSON.parse(localStorage.getItem("lus")) } catch { }
function lire(a) { const d = E?.reponses?.[a]?.derniere || 0, m = Math.max(d, a === ici ? fil.reduce((x, y) => Math.max(x, y.id), 0) : 0); if (lus && m > (lus[a] || 0)) { lus[a] = m; try { localStorage.setItem("lus", JSON.stringify(lus)) } catch { } } }
function initLus() { if (!lus) { lus = Object.fromEntries(Object.entries(E.reponses || {}).map(([a, r]) => [a, r.derniere || 0])); try { localStorage.setItem("lus", JSON.stringify(lus)) } catch { } } }
const nonLu = a => !!lus && (E?.reponses?.[a]?.derniere || 0) > (lus[a] || 0);
/* Ce que Marius tranche, dans le tête-à-tête de l'agent SMS seulement : d'abord les STOP ambigus, puis les SMS proposés. L'accueil n'en montre que le raccourci. */
const aVerifier = a => E && a === "setting" ? [...(E.stops || []).map(x => ({ ...x, stop: true, cle: "t" + x.id })), ...E.attente.map(x => ({ ...x, cle: "s" + x.id, reecrit: E.reecrits?.[x.id] || null }))].filter(x => !faits[x.cle]) : [];
function etat(a) {
  const g = E.agents[a] || {};
  if (E.incidents.some(i => i.agent === a)) return ["mal", "En panne"];
  if (!g.actif) return ["attente", "Pas encore allumé"];
  if (age(g.dernier_passage) > (g.muet_apres || 15)) return ["mal", "Muet depuis " + quand(g.dernier_passage)];
  if (a === "setting") return E.lecture ? ["ok", "N'envoie rien"] : ["ok", "Répond aux clients"];
  return ["ok", "Vu " + quand(g.dernier_passage)] }

/* La sphère : chaque agent occupe une zone. Blanc = en marche, ambre = attend, rouge = panne, gris = pas suivi. Elle respire plus fort quand un agent réfléchit. */
const Sphere = (() => {
  const N = 5200, noms = Object.keys(A), or = Math.PI * (3 - Math.sqrt(5)), fib = (i, n) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = or * i; return [Math.cos(t) * r, y, Math.sin(t) * r] };
  const germes = noms.map((_, i) => fib(i, noms.length)), P = Array.from({ length: N }, (_, i) => { const p = fib(i, N); let m = -2, z = 0; germes.forEach((g, k) => { const d = g[0] * p[0] + g[1] * p[1] + g[2] * p[2]; if (d > m) { m = d; z = k } }); return [...p, z, Math.random() * 6.28] });
  const c = h("canvas", { "aria-hidden": "true" }), x = c.getContext("2d"), calme = matchMedia("(prefers-reduced-motion:reduce)"), C = { ok: [245, 245, 244], attente: [255, 181, 71], mal: [255, 122, 110], bleu: [125, 200, 255], "": [120, 120, 128] }, force = noms.map(() => 0);
  let t = 0, avant = 0, rot = 0, image = 0;
  function dessin(ms) {
    image = 0; if (!c.isConnected || document.hidden) return; const dt = Math.min(50, ms - avant || 16); avant = ms; const actif = attente > 0; t += dt * (actif ? .0021 : .0008); rot += dt * (actif ? .00038 : .00014);
    const D = Math.min(devicePixelRatio || 1, 2), L = c.clientWidth, W = Math.round(L * D); if (!W) return relance(); if (c.width !== W) c.width = c.height = W; x.clearRect(0, 0, W, W);
    const vise = survol || ici, petit = L < 80, R = W * .34, cs = Math.cos(rot), sn = Math.sin(rot), pas = petit ? 9 : L < 300 ? 2 : 1; x.globalCompositeOperation = "lighter"; noms.forEach((n, k) => force[k] += ((vise === n ? 1 : 0) - force[k]) * .09);
    const etats = noms.map(n => E ? nonLu(n) ? C.bleu : C[etat(n)[0]] || C[""] : C[""]);
    for (let i = 0; i < N; i += pas) { const p = P[i], f = force[p[3]], onde = Math.sin(p[0] * 3.1 + t * 2.3) * Math.cos(p[1] * 2.7 - t * 1.7) + Math.sin(p[2] * 4.3 + t * 1.3) * .5, lum = Math.pow(Math.max(0, .5 + .36 * onde), 2.2), r = 1 + onde * (actif ? .15 : .1) + f * .13 + Math.sin(t * 5 + p[4]) * .008, X = (p[0] * cs + p[2] * sn) * r, Z = (p[2] * cs - p[0] * sn) * r, Y = p[1] * r, q = 1 / (1.9 - Z * .45) * 1.9, prof = (Z + 1.2) / 2.4;
      const a = Math.max(.03, Math.min(1, (.12 + lum * 1.25) * prof * (vise && !petit ? .3 + f * 1.1 : 1.15))), s = (petit ? 1.5 : .85 + lum * 1.25 + f * .5) * D * (.5 + prof * .8), k = etats[p[3]]; x.fillStyle = `rgba(${k[0]},${k[1]},${k[2]},${a.toFixed(2)})`; x.fillRect(W / 2 + X * R * q - s / 2, W / 2 + Y * R * q - s / 2, s, s) }
    if (!calme.matches) relance() }
  function relance() { if (!image) image = requestAnimationFrame(dessin) }
  return { c, va: relance } })();

const dit = () => { const x = new Date().getHours(); return x < 5 || x >= 18 ? "Bonsoir Marius" : "Bonjour Marius" };
function rail() {
  const L = $("liste"), f = document.activeElement?.dataset?.a;
  const b = (a, id, ...e) => { const k = h("button", { className: "agent", id, "data-a": a, "aria-current": String(ici === a), onclick: () => aller(a) }, ...e); if (A[a]) { k.onpointerenter = () => { survol = a; Sphere.va() }; k.onpointerleave = () => { survol = "" } } return k };
  L.replaceChildren(...Object.keys(A).map(a => { const [c, t] = etat(a), k = aVerifier(a).length; const r = nonLu(a), z = b(a, "a-" + a, h("span", { className: "portrait" }, tete(a), h("i", { className: "etat " + c, title: t })), h("span", {}, nom(a), h("small", {}, maj(M[a]))), r ? h("span", { className: "repondu" }, "Répondu") : k ? h("span", { className: "n", "aria-label": k + " SMS à vérifier" }, String(k)) : null); if (r) z.classList.add("neuf"); return z }));
  if (f) L.querySelector(`[data-a="${f}"]`)?.focus() }

/* Question posée sur un SMS proposé : la réponse arrive sur place, la décision attend. */
function questionner(x) {
  const sujet = "s:" + x.id, Q = ["Pourquoi ce message ?", "J'ai pas bien compris", "D'accord, mais…"];
  const f = h("div", { className: "echange", "aria-live": "polite" }), champ = h("input", { type: "text", maxLength: 1000, placeholder: "Une question, une nuance ?", "aria-label": "Ta question ou ta remarque sur ce choix", autocomplete: "off" }), b = h("button", { className: "sombre", type: "submit" }, "Envoyer"), puces = h("div", { className: "puces" }), form = h("form", {}, champ, b), z = h("div", { className: "question" }, f, puces, form);
  let vus = [], tourne = false, ici1 = null;
  const dessine = () => { const l = ici1 ? [...vus, ici1] : vus, attend = l.some(m => m.statut === "attente"); b.disabled = !!ici1; f.replaceChildren(...l.map(m => h("p", { className: m.auteur === "agent" ? "lui" : "moi" }, m.texte)), ...(attend ? [h("p", { className: "pense" }, ATTEND())] : [])); puces.replaceChildren(...(attend ? [] : Q).filter(q => !vus.some(m => m.texte === q)).map(q => h("button", { type: "button", onclick: () => { if (!q.endsWith("…")) return demander(q); champ.value = q.slice(0, -1) + " "; champ.focus(); champ.setSelectionRange(champ.value.length, champ.value.length) } }, q))) };
  const charge = async () => { const r = (await api("fil", { agent: "setting" })).filter(m => m.sujet === sujet), neuf = r.length > vus.length; vus = r; dessine(); if (lus && !document.hidden) { const m = r.filter(y => y.auteur === "agent").pop()?.id || 0; if (m > (lus.setting || 0) && m >= (E.reponses?.setting?.derniere || 0)) { lus.setting = m; try { localStorage.setItem("lus", JSON.stringify(lus)) } catch { } } } if (neuf) f.lastChild?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }) };
  const suivre = async () => { if (tourne) return; tourne = true; while (z.isConnected && vus.some(m => m.statut === "attente")) { await new Promise(r => setTimeout(r, 2500)); if (!document.hidden) await charge().catch(() => { }) } tourne = false };
  const demander = async t => { t = t.trim(); if (!t || /mais$/.test(t)) { champ.focus(); return } if (ici1) return; ici1 = { auteur: "Marius", texte: t, statut: "attente" }; champ.value = ""; form.querySelector(".rate")?.remove(); dessine(); try { await api("ecrire", { agent: "setting", texte: t, sujet }); ici1 = null; await charge().catch(() => { }); dessine(); suivre() } catch { ici1 = null; dessine(); champ.value = t; form.append(h("span", { className: "rate", role: "alert" }, "Pas envoyé, réessaie.")) } };
  form.onsubmit = e => { e.preventDefault(); demander(champ.value) };
  dessine(); setTimeout(() => charge().then(suivre).catch(() => { }), 0); return z }
/* Refus : ce qui ne va pas, avec les mots de Marius. Le brouillon reste si la page se ferme ou s'il change d'agent. */
const MOTIFS = ["Trop long", "Mauvais ton", "Information fausse", "Il ne fallait pas répondre"], cle = x => "refus-" + x.id;
const brouillon = x => { try { return JSON.parse(sessionStorage.getItem(cle(x))) } catch { return null } }, garder = (x, d) => { try { d ? sessionStorage.setItem(cle(x), JSON.stringify(d)) : sessionStorage.removeItem(cle(x)) } catch { } };
function refuser(x, d) {
  const change = d.texte != null && d.change, champ = h("input", { type: "text", maxLength: 1000, value: d.motif, placeholder: change ? "Par exemple : dis-lui plutôt jeudi" : "Avec tes mots", "aria-label": "Ce qui ne va pas, avec tes mots", autocomplete: "off", oninput: () => { d.motif = champ.value; garder(x, d) } });
  const texte = h("textarea", { rows: 5, maxLength: 1000, value: d.texte ?? x.texte, "aria-label": "Le SMS que tu aurais envoyé", oninput: () => { d.texte = texte.value; garder(x, d) } });
  const ouvrir = h("button", { type: "button", onclick: () => { d.texte = x.texte; garder(x, d); ouvrir.replaceWith(texte); texte.focus() } }, "Écrire le SMS que j'aurais envoyé");
  const micro = Voix && !window.DEMO ? h("button", { type: "button", className: "sombre" }, "Dicter") : window.DEMO ? h("button", { type: "button", className: "sombre", disabled: true, title: "Coupé dans la maquette" }, "Dicter") : null, rate = h("p", { className: "rate", role: "alert" }); if (micro && Voix && !window.DEMO) dictee(champ, micro, t => rate.textContent = t);
  if (change) return h("div", { className: "question refus entre" }, h("b", {}, "Qu'est-ce qu'il faut changer ?"), h("form", { onsubmit: e => e.preventDefault() }, champ, micro), rate, h("label", { className: "taversion" }, "Le SMS que tu aurais envoyé", texte));
  return h("div", { className: "question refus entre" }, h("b", {}, "Qu'est-ce qui ne va pas ?"),
    h("div", { className: "puces" }, MOTIFS.map(m => h("button", { type: "button", "aria-pressed": String(d.puces.includes(m)), onclick: e => { d.puces = d.puces.includes(m) ? d.puces.filter(y => y !== m) : [...d.puces, m]; e.currentTarget.setAttribute("aria-pressed", String(d.puces.includes(m))); garder(x, d) } }, m))),
    h("form", { onsubmit: e => e.preventDefault() }, champ, micro), rate, d.texte == null ? ouvrir : texte) }
const conversation = l => h("details", { open: true }, h("summary", {}, "La conversation"), h("div", { className: "echange" }, l.map(y => h("p", { className: y.de === "client" ? "client" : "moi" }, y.texte, h("time", {}, (y.de === "client" ? "Client, " : y.de === "agent" ? "Agent, " : "Toi, ") + quand(y.le))))));
const qui = x => h("p", { className: "genre" }, tete("setting", "mini"), h("b", {}, x.nom || "Client sans nom"), x.ville ? " · " + x.ville : "");
/* Le client dit « stop » et autre chose : lui seul sait. Tant que ce n'est pas tranché, l'agent ne lui écrit plus. */
function trancher(x, suite) {
  const z = h("article", { className: "choix long entre" }, qui(x)); if (x.echanges.length) z.append(conversation(x.echanges));
  z.append(h("div", { className: "stop" }, h("b", {}, "Stop, ou toujours intéressé ?"), h("p", {}, "« " + (x.texte || "Message illisible") + " »"), h("p", { className: "sous" }, nom("setting") + " ne lui écrit plus tant que tu n'as pas choisi." + (x.appel ? " Un appel est prévu, " + quand(x.appel) + "." : "")), /^\+?\d{8,15}$/.test(x.telephone || "") ? h("a", { href: "tel:" + x.telephone }, "Appeler le " + numero(x.telephone)) : null));
  const bas = h("div", { className: "actions" }), va = async ok => { if (bas.dataset.pris) return; bas.dataset.pris = 1; bas.querySelector(".rate")?.remove(); bas.querySelectorAll("button").forEach(b => b.disabled = true);
    try { const r = await api("decider", { type: "stop", id: x.id, ok }); faits[x.cle] = 1; dernier = r.ok === false ? "Déjà tranché ailleurs." : ok ? "Noté. Réponds-lui toi-même, " + nom("setting") + " reprendra à son prochain message." : nom("setting") + " ne lui écrira plus."; suite(); rafraichir() } catch { delete bas.dataset.pris; bas.querySelectorAll("button").forEach(b => b.disabled = false); bas.append(h("span", { className: "rate", role: "alert" }, "Pas enregistré, réessaie.")) } };
  /* Ne plus écrire ferme la demande : deux touches, comme la déconnexion. */
  const non = h("button", { className: "sombre", onclick: () => { if (non.dataset.sur) return va(false); non.dataset.sur = 1; non.textContent = "Toucher encore"; setTimeout(() => { delete non.dataset.sur; non.textContent = "Ne plus lui écrire" }, 5000) } }, "Ne plus lui écrire");
  bas.append(h("button", { className: "clair", onclick: () => va(true) }, "Toujours intéressé"), non); return [z, bas] }
const numero = t => /^\+33\d{9}$/.test(t) ? ("0" + t.slice(3)).replace(/(\d{2})(?=\d)/g, "$1 ") : t;
function choix(l, suite) {
  if (l[0].stop) return trancher(l[0], suite);
  const x = l[0], d = brouillon(x), z = h("article", { className: "choix long entre" }, qui(x));
  if (x.contexte && !x.echanges.length) z.append(h("p", {}, x.contexte));
  if (x.echanges.length) z.append(conversation(x.echanges));
  if (x.ta_reponse) z.append(h("p", {}, "Tu as déjà répondu toi-même : « " + x.ta_reponse + " »"));
  if (x.reecrit) z.append(h("p", { className: "reecrit", role: "status" }, h("b", {}, "Le client a réécrit depuis"), "« " + x.reecrit + " » Ce texte n'est peut-être plus bon."));
  z.append(h("div", { className: "propose" }, h("b", {}, nom("setting") + " propose de répondre"), h("p", {}, x.texte || "Aucun texte proposé.")));
  if (x.probleme) z.append(h("p", { className: "bloque" }, "Bloqué par ses propres règles : " + x.probleme));
  z.append(d ? refuser(x, d) : questionner(x));
  const bas = h("div", { className: "actions" });
  const va = async (ok, c = {}) => { if (bas.dataset.pris) return; finDictee(); bas.dataset.pris = 1; bas.querySelector(".rate")?.remove(); bas.querySelectorAll("button").forEach(b => b.disabled = true);
    try { const r = await api("decider", { type: "s", id: x.id, ok, ...c }); garder(x, null); faits[x.cle] = 1; dernier = r && r.ok === false ? "Ce SMS avait déjà été traité." : ok ? "Validé. Rien n'est envoyé au client." : c.texte ? "Ta version est enregistrée. Rien n'est envoyé au client." : "Refus enregistré, en attente d'analyse."; z.style.setProperty("--sens", ok ? "50px" : "-50px"); z.classList.add("part"); setTimeout(suite, 190); rafraichir() } catch { delete bas.dataset.pris; bas.querySelectorAll("button").forEach(b => b.disabled = false); bas.append(h("span", { className: "rate", role: "alert" }, "Pas enregistré, réessaie.")) } };
  if (d) bas.append(h("button", { className: "clair", onclick: () => { const t = (d.texte || "").trim(); va(false, { motif: [...d.puces, d.motif.trim()].filter(Boolean).join(". ") || null, texte: t && t !== x.texte ? t : null }) } }, d.change ? "Enregistrer" : "Enregistrer le refus"), h("button", { className: "sombre", onclick: () => { garder(x, null); suite() } }, "Retour"));
  else { const ouvrir = d => () => { garder(x, d); dernier = ""; suite() }; bas.append(h("button", { className: "clair", onclick: () => va(true) }, "Valider"), h("button", { className: "sombre", onclick: ouvrir({ puces: [], motif: "", texte: x.texte || "", change: true }) }, "Changer"), h("button", { className: "sombre", onclick: ouvrir({ puces: [], motif: "", texte: null }) }, "Refuser")) }
  return [z, bas] }
let dernier = ""; // ce qui vient d'être enregistré, dit une fois en haut de la pile
let devant = "", vuePile = ""; // devant : la ligne touchée à l'accueil passe en premier
const signer = l => JSON.stringify(l.map(x => [x.cle, x.reecrit]).sort());
function pile(a) {
  const rang = x => x.cle === devant ? -2 : passes.indexOf(x.cle), l = aVerifier(a).sort((x, y) => rang(x) - rang(y)); vuePile = signer(l);
  const suite = () => { finDictee(); rail(); haut(); corps(true); $("scene").focus({ preventScroll: true }) }, plus = () => { const k = l[0].cle; devant = ""; passes = passes.filter(y => y !== k); passes.push(k); dernier = ""; suite() };
  return h("div", { className: "pile" }, h("div", { className: "avance" }, h("span", { role: "status" }, dernier || (l[0]?.reecrit ? "Le client a réécrit depuis, lis au-dessus." : E.lecture ? "Mode lecture : rien n'est envoyé" : "")), h("span", { className: "reste" }, h("span", {}, l.length ? l.length + (l.length > 1 ? " restants" : " restant") : ""), l.length > 1 ? h("button", { onclick: plus }, "Plus tard") : null)), ...(l.length ? choix(l, suite) : [h("div", { className: "choix entre" }, h("h2", {}, "Tout est vérifié."), h("p", {}, "Les prochains SMS proposés arriveront ici."))])) }
/* Accueil : ce qui attend Marius, tout en haut. La décision se prend chez l'agent SMS. */
function prets() {
  const l = aVerifier("setting"), ligne = x => h("li", {}, h("button", { type: "button", onclick: () => { devant = x.cle; dernier = ""; aller("setting", "choix") } }, tete("setting", "mini"), h("span", {}, h("b", {}, x.nom || "Client sans nom"), h("span", { className: x.stop || x.reecrit ? "doute" : "" }, x.stop ? "Stop, ou toujours intéressé ? « " + (x.texte || "") + " »" : x.reecrit ? "A réécrit : « " + x.reecrit + " »" : x.contexte || x.echanges.filter(y => y.de === "client").pop()?.texte || x.texte || "")), h("i", { className: "fleche", "aria-hidden": "true" }, "›")));
  return l.length ? h("section", { className: "prets entre", "aria-label": "À vérifier" }, h("h3", {}, "À vérifier", h("span", {}, String(l.length))), h("ul", {}, l.slice(0, 3).map(ligne)), l.length > 3 ? h("button", { type: "button", className: "discret", onclick: () => { devant = ""; aller("setting", "choix") } }, "Voir les " + l.length) : null) : null }

const AVIS = { valide: "Validé", refuse: "Refusé", modifie: "Corrigé" };
function activite(a) {
  const f = E.chiffres[a] || [], act = E.activite[a] || [];
  return h("div", { className: "entre" }, alertes(a), E.incidents.filter(i => i.agent === a).map(i => h("p", { className: "panne" }, i.message)), f.length ? h("dl", { className: "faits" }, f.map(([n, l]) => h("div", {}, h("dt", {}, l), h("dd", {}, n == null ? "inconnu" : typeof n === "string" ? n : nombre(n))))) : null,
    a === "setting" ? [...E.avis.map(v => [v.le, h("article", { className: "acte" }, h("div", {}, h("b", {}, AVIS[v.decision]), h("time", {}, quand(v.le))), h("p", {}, v.propose || ""), v.motif ? h("p", {}, "Ce qui n'allait pas : " + v.motif) : null, v.decision === "modifie" ? h("p", {}, "Ta version : " + v.final) : null, v.decision === "valide" ? null : h("p", { className: "retenu" }, v.analyse_le ? "Ce que j'en retiens : " + (v.lecon || "rien à changer") : "Enregistré, en attente d'analyse"))]), ...(E.arrets || []).map(v => [v.le, h("article", { className: "acte" }, h("div", {}, h("b", {}, "Ne plus contacter : " + (v.nom || "client sans nom")), h("time", {}, quand(v.le))), h("p", {}, "Son message : « " + v.texte + " »"))])].sort((x, y) => new Date(y[0]) - new Date(x[0])).map(x => x[1]) : null,
    act.map(x => h("article", { className: "acte" }, h("div", {}, h("b", {}, x.titre || ""), h("time", {}, quand(x.le))), h("p", {}, x.texte || ""))), act.length || a === "setting" && (E.avis.length || E.arrets?.length) ? null : h("p", { className: "vide" }, "Rien à montrer pour l'instant.")) }

const sujetDe = s => { const x = E.attente.find(y => "s:" + y.id === s); return x ? "le SMS à " + (x.nom || "un client") : "un SMS déjà vérifié" };
const alertes = a => { const l = (E.alertes || []).filter(i => !a || i.agent === a); return l.length ? h("div", { className: "alertes", role: "alert" }, l.map(i => h("button", { onclick: () => aller(i.agent, "activite") }, h("b", {}, complet(i.agent)), " " + (a ? i.message : i.message.split(". À faire")[0].split(". Il manque")[0]) + "."))) : null };
const songe = () => document.querySelector("#qui .tete")?.classList.toggle("songe", attente > 0);
const vit = () => age(E?.reponses_le) < 4, ATTEND = () => vit() ? "Réponse en cours" : "Enregistré, en attente d'analyse. La réponse arrivera ici.";
function discussion(a) {
  const l = filAffiche(a);
  if (!l.length) return h("div", { className: "fil" }, h("div", { className: "debut entre" }, h("h2", {}, A[a][1]), A[a][2].map(q => h("button", { onclick: () => envoyer(q) }, q))));
  return h("div", { className: "fil", "aria-live": "polite" }, l.flatMap(m => [m.sujet && m.auteur !== "agent" ? h("p", { className: "apropos" }, "À propos de : " + sujetDe(m.sujet)) : null, h("div", { className: m.auteur === "agent" ? "lui" : "moi" }, m.texte, m.auteur === "agent" ? h("time", {}, (age(m.cree_le) > 180 ? "Réponse ancienne, repose la question. " : "") + "Vérifié " + (age(m.cree_le) < 2 ? "à l'instant" : (quand(m.cree_le).length < 6 ? "à " : "le ") + quand(m.cree_le))) : null), m.consigne ? garde(m) : null]).filter(Boolean), l.some(m => m.statut === "attente") ? h("p", { className: "pense" }, ATTEND()) : null) }
function garde(m) {
  const z = h("div", { className: "garde" }, h("b", {}, m.consigne_gardee === true ? "Consigne gardée" : m.consigne_gardee === false ? "Consigne oubliée" : "Garder cette consigne ?"), h("div", {}, m.consigne), m.consigne_gardee === false ? null : h("p", {}, "Gardée ici. Aymeric la vérifie avant qu'elle change le travail de l'agent."));
  if (m.consigne_gardee == null) { const f = ok => async e => { e.target.disabled = true; try { await api("decider", { type: "k", id: m.id, ok }); await chargerFil(true) } catch { e.target.disabled = false } }; z.append(h("div", { className: "actions" }, h("button", { className: "clair", onclick: f(true) }, "Garder"), h("button", { className: "sombre", onclick: f(false) }, "Oublier"))); z.lastChild.style.cssText = "position:static;background:none;padding-bottom:0" } return z }

function haut() {
  const a = A[ici], n = a ? aVerifier(ici).length : 0, O = $("onglets"), T = { parler: "Discussion", activite: "Activité", choix: ici === "setting" ? "À vérifier" + (n ? " " + n : "") : "", controle: ici === "setting" && E.controle?.actif ? "Contrôle" + (E.controle.ouvertes ? " " + E.controle.ouvertes : "") : "" }; const nl = Object.keys(A).filter(nonLu).length; document.title = (nl ? "(" + nl + ") " : "") + (a ? nom(ici) : "Mes agents");
  $("qui").replaceChildren(...(a ? [tete(ici, attente ? "songe" : ""), h("div", {}, h("h1", {}, nom(ici)), h("p", {}, maj(M[ici]) + ". " + etat(ici)[1]))] : [])); O.replaceChildren(...(a ? Object.entries(T).filter(([, t]) => t).map(([k, t]) => h("button", { "aria-pressed": String(onglet === k), onclick: () => aller(ici, k) }, t)) : [])); Sphere.va() }
function corps(neuf) {
  const C = $("corps"), bas = C.scrollHeight - C.scrollTop - C.clientHeight < 90, y = C.scrollTop, a = A[ici], parle = a && onglet === "parler"; $("form").hidden = !!a && !parle; $("texte").placeholder = a ? "Écris à " + nom(ici) : "Que veux-tu savoir ?";
  if (!ici) { const p = E.incidents, l = prets(); document.body.classList.toggle("attend", !!l); C.replaceChildren(...[l].filter(Boolean), h("div", { className: "hero" }, Sphere.c, h("h2", {}, dit()), h("p", { className: p.length ? "mal" : "", role: "status" }, p.length ? (p.length > 1 ? p.length + " pannes en cours." : "En panne : " + p[0].message) : "Aucune panne détectée."), alertes())); Sphere.va();
    $("pistes").replaceChildren(...(E.controle?.actif && E.controle.ouvertes ? [h("button", { onclick: () => aller("setting", "controle") }, E.controle.ouvertes > 1 ? "Voir les " + E.controle.ouvertes + " dossiers à suivre" : "Voir le dossier à suivre")] : []), ...Object.keys(A).filter(nonLu).map(a => h("button", { className: "neuf", onclick: () => aller(a) }, nom(a) + " t'a répondu")), ...[["setting", "Quelles demandes attendent une réponse ?"], ["comptable", "Quels justificatifs manquent ?"], ["tracking", "Comment s'est passée la semaine ?"]].map(([k, q]) => h("button", { onclick: () => envoyer(q, k) }, q))) }
  else C.replaceChildren(onglet === "choix" ? pile(ici) : onglet === "controle" ? Controle.vue() : onglet === "activite" ? activite(ici) : discussion(ici));
  songe(); C.scrollTop = parle || onglet === "choix" && a && neuf ? (neuf || bas ? C.scrollHeight : y) : neuf ? 0 : y } // SMS à vérifier : on arrive sur la proposition, la conversation est au-dessus

async function chargerFil(force) { const a = ici; if (!A[a]) { fil = []; attente = 0; return } const r = await api("fil", { agent: a }); if (a !== ici) return; const s = JSON.stringify(r); if (s !== filBrut || force) { filBrut = s; fil = r; attente = local || r.some(m => m.statut === "attente") ? 1 : 0; if (onglet === "parler") { corps(true); if (!document.hidden) { lire(a); rail(); haut() } } } }
let local = null; // message affiché tout de suite, le temps que le serveur l'enregistre
const filAffiche = a => local && local.agent === a ? [...fil, local] : fil;
async function envoyer(t, a = ici || $("cible").value) { finDictee(); if (local) return; t = t.trim(); if (!t) { $("erreur").textContent = "Écris d'abord un message."; $("texte").focus(); return }
  local = { id: 1e15, agent: a, auteur: "Marius", texte: t, statut: "attente", cree_le: new Date().toISOString() }; attente = 1; $("envoi").disabled = true; $("erreur").textContent = ""; $("texte").value = ""; taille(); $("pistes").replaceChildren();
  if (ici !== a || onglet !== "parler") aller(a); else corps(true); Sphere.va();
  try { await api("ecrire", { agent: a, texte: t }); ((E.reponses ||= {})[a] ||= { derniere: 0 }).attend = true; const r = ici === a ? await api("fil", { agent: a }).catch(() => null) : null; local = null; if (r && ici === a) { fil = r; filBrut = JSON.stringify(r); attente = r.some(m => m.statut === "attente") ? 1 : 0; if (onglet === "parler") corps(true) } }
  catch { local = null; attente = 0; if (ici === a || !ici) { corps(true); $("texte").value = t; taille() } $("erreur").textContent = "Message non envoyé. Réessaie." } $("envoi").disabled = false }
function taille() { const t = $("texte"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 180) + "px" }

function aller(a, o) { const v = a ? a + (o && o !== "parler" ? "/" + o : "") : ""; if (location.hash.slice(1) === v) fermer(); else location.hash = v }
function fermer() { document.body.classList.remove("ouvert"); $("menu").setAttribute("aria-expanded", "false") }
let avant = null;
function route() { let [a, o] = decodeURIComponent(location.hash.slice(1)).split("/"); if (!(a in A)) a = ""; onglet = o === "activite" || ["choix", "controle"].includes(o) && a === "setting" ? o : "parler"; ici = a; survol = ""; finDictee(); fermer(); document.body.classList.toggle("accueil", !a); if (!E) return;
  if (avant !== a) { avant = a; fil = []; filBrut = ""; attente = local && local.agent === a ? 1 : 0; passes = []; if (!devant) dernier = "" } if (onglet !== "choix") devant = ""; rail(); haut(); corps(true); if (A[a]) chargerFil(true).catch(() => { }); if (matchMedia("(hover:hover)").matches && !$("form").hidden) $("texte").focus({ preventScroll: true }); else $("scene").focus({ preventScroll: true }) }
/* La liste a pu changer pendant qu'il la regarde (tranché sur Telegram, client qui réécrit). On ne touche à rien s'il est en train d'écrire. */
function suivrePile() { if (ici !== "setting" || onglet !== "choix" || avant === null || signer(aVerifier(ici)) === vuePile) return; const c = $("corps"); if (c.querySelector(".actions[data-pris],.refus") || [...c.querySelectorAll("input,textarea")].some(x => x.value.trim() || x === document.activeElement)) return; corps() }
async function rafraichir() { try { const r = await api("etat"), s = JSON.stringify({ ...r, maintenant: 0, pouls: 0, reponses_le: 0, mac: 0 }), neuf = s !== brut; E = r; brut = s; initLus(); if (A[ici] && onglet === "parler" && !document.hidden && fil.some(m => m.id === r.reponses?.[ici]?.derniere)) lire(ici); if (neuf) { rail(); if (avant !== null) { haut(); if (onglet === "activite" || !ici) corps() } } suivrePile() } catch (e) { if (e.message !== "sortie") $("erreur").textContent = E ? "" : "Connexion perdue, nouvel essai…" } }

$("cible").replaceChildren(...Object.keys(A).map(a => h("option", { value: a }, complet(a)))); $("cible").onchange = e => { survol = e.target.value; Sphere.va() };
$("maison").onclick = () => aller(""); $("menu").onclick = () => { const o = document.body.classList.toggle("ouvert"); $("menu").setAttribute("aria-expanded", String(o)); if (o) $("maison").focus() };
$("form").onsubmit = e => { e.preventDefault(); envoyer($("texte").value) }; $("texte").oninput = () => { taille(); $("erreur").textContent = "" };
$("texte").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover:hover)").matches && !e.isComposing) { e.preventDefault(); envoyer(e.target.value) } };
$("sortir").onclick = async e => { const b = e.target; if (b.dataset.sur) { try { await api("sortir"); jeton.garder(null); location.reload() } catch { delete b.dataset.sur; b.textContent = "Pas déconnecté, réessaie" } } else { b.dataset.sur = 1; b.textContent = "Toucher encore pour confirmer"; setTimeout(() => { delete b.dataset.sur; b.textContent = "Déconnecter tous mes appareils" }, 5000) } };
addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("ouvert")) { fermer(); $("menu").focus() } });
/* Dictée : le navigateur coupe à la moindre pause. On relance l'écoute et on ne s'arrête qu'après un vrai silence. */
const Voix = window.SpeechRecognition || window.webkitSpeechRecognition, SILENCE = 6000; let finDictee = () => { };
function dictee(champ, m, dire, apres = () => { }) {
  let v = null, actif = false, garde = "", dit = "", dernier = 0, veille = 0, debut = 0;
  const joindre = (x, y) => [x.trim(), y.trim()].filter(Boolean).join(" ");
  const ecrire = () => { champ.value = joindre(garde, dit); champ.dispatchEvent(new Event("input")); apres() };
  const fin = () => { if (!actif) return; actif = false; clearInterval(veille); m.setAttribute("aria-pressed", "false"); m.textContent = "Dicter"; const x = v; v = null; try { x?.stop() } catch { } return x };
  const couper = () => { const x = actif ? fin() : null; if (x) x.perdu = true };
  const ecouter = () => { const x = v = new Voix(); x.lang = "fr-FR"; x.continuous = true; x.interimResults = true; dit = ""; debut = Date.now();
    x.onresult = e => { if (x.perdu || x !== v && actif) return; dernier = Date.now(); dit = [...e.results].map(r => r[0].transcript.trim()).filter(Boolean).join(" "); ecrire() };
    x.onerror = e => { if (e.error === "no-speech" || e.error === "aborted") return; dire(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Autorise le micro pour dicter." : "La dictée s'est interrompue. Réessaie."); fin() };
    x.onend = () => { if (!actif || x !== v) return; garde = joindre(garde, dit); dit = ""; if (Date.now() - dernier >= SILENCE) return fin(); setTimeout(() => { if (actif) try { ecouter() } catch { fin() } }, Date.now() - debut < 400 ? 500 : 60) };
    x.start() };
  m.setAttribute("aria-pressed", "false"); m.onclick = () => { if (actif) return fin(); finDictee(); finDictee = couper; dire(""); garde = champ.value; actif = true; dernier = Date.now(); m.setAttribute("aria-pressed", "true"); m.textContent = "Arrêter"; try { ecouter() } catch { return fin() } veille = setInterval(() => { if (Date.now() - dernier >= SILENCE) fin() }, 300) } }
if (Voix && !window.DEMO) { $("micro").hidden = false; dictee($("texte"), $("micro"), t => $("erreur").textContent = t, taille) }
/* Appli ajoutée à l'écran d'accueil : iOS annonce une page trop courte de la hauteur de la barre d'état, d'où un vide en bas. */
if (navigator.standalone) { document.documentElement.classList.add("appli"); const taillePage = () => { const l = matchMedia("(orientation:landscape)").matches, H = l ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); document.documentElement.style.setProperty("--h", H + "px") }; taillePage(); addEventListener("resize", taillePage) }
/* Clavier du téléphone : toute l'appli se range dans la partie visible, au-dessus de lui. Sa hauteur est retenue : la fois suivante, la place est faite avant qu'il arrive.
   Repris de la plateforme d'Aymeric (c6e83b8). On part de la vraie hauteur de la page : dans l'appli iPhone, iOS en annonce une plus courte. */
(() => {
  const V = window.visualViewport, R = document.documentElement; if (!V || !matchMedia("(pointer:coarse)").matches || !$("scene")) return;
  const ecrit = () => { const e = document.activeElement; return !!e && $("scene")?.contains(e) && (e.tagName === "TEXTAREA" || e.tagName === "INPUT" && !["checkbox", "date"].includes(e.type)) }, sens = () => "clavier-" + (innerWidth > innerHeight ? "l" : "p"); let sans = innerHeight;
  const lu = () => { try { return Number(localStorage.getItem(sens())) || 0 } catch { return 0 } }, pleine = () => parseFloat(R.style.getPropertyValue("--h")) || (sans = ecrit() ? Math.max(sans, innerHeight) : innerHeight);
  const ranger = (haut, H) => { const neuf = !document.body.classList.contains("clavier"); R.style.setProperty("--vt", haut + "px"); R.style.setProperty("--vh", H + "px"); document.body.classList.add("clavier"); if (A[ici] && onglet === "parler") $("corps").scrollTop = $("corps").scrollHeight; else if (neuf && $("corps").contains(document.activeElement)) document.activeElement.scrollIntoView({ block: "center" }) };
  const voir = () => { const H = pleine(), k = H - V.height; if (ecrit() && k > 150 && V.scale < 1.1) { if (V.offsetTop > 1) scrollTo(0, 0); ranger(V.offsetTop, V.height); try { localStorage.setItem(sens(), Math.round(k)) } catch { } } else document.body.classList.remove("clavier") };
  V.addEventListener("resize", voir); V.addEventListener("scroll", voir);
  addEventListener("focusin", () => { if (!ecrit()) return; const k = lu(); if (k > 150 && k < pleine() * .7) ranger(0, pleine() - k); setTimeout(voir, 700) });
  addEventListener("focusout", () => setTimeout(() => { if (!ecrit()) document.body.classList.remove("clavier") }, 30)) })();
addEventListener("hashchange", route);
if (window.DEMO) { document.body.classList.add("maquette"); $("sortir").textContent = "Maquette, exemples fictifs"; $("sortir").disabled = true }
/* Une autre page ne peut pas afficher celle-ci dans un cadre pour faire cliquer Marius à son insu. */
if (window.top !== window.self && !window.DEMO) document.body.replaceChildren();
else if (!J && !window.DEMO) entree();
else (async () => { await rafraichir(); route(); let n = 0; setInterval(() => { if (document.hidden) return; n++; if (!E) { if (n % 5 === 0) rafraichir().then(route); return } if (attente && n % 3 === 0) chargerFil().catch(() => { }); const loin = Object.entries(E.reponses || {}).some(([a, r]) => r.attend && a !== ici); if (n % (loin ? 5 : 20) === 0) { rafraichir(); if (!attente && A[ici] && onglet === "parler") chargerFil().catch(() => { }) } }, 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden) { rafraichir(); Sphere.va() } }) })();
