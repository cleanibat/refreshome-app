"use strict";
/* Repris de la plateforme d'Aymeric (hub/js/outils.js, 26/12/2026). */
/* Les outils communs : créer un élément, parler au serveur, dire une date, un petit choc, un message qui s'annule. */
const $ = i => document.getElementById(i);
const h = (t, p = {}, ...e) => { const n = document.createElement(t); for (const k in p) { const v = p[k]; if (v == null) continue; k in n && k !== "list" && k !== "form" ? n[k] = v : n.setAttribute(k, v) } n.append(...enfants(e)); return n };
/* « append » écrit le mot « null » pour un enfant absent : on passe toujours par ici. */
/* « 9 h 36 », « 450 € », « Prêt ? » ne se coupent jamais en fin de ligne. */
const insecable = t => t.replace(/(\d) (?=(h|€|\$|%|j|km|m²|min|k€|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?![\wà-ÿ]))/g, "$1\u00a0").replace(/(\d\u00a0h) (?=\d\d)/g, "$1\u00a0").replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(\d) (?=rendez)/g, "$1\u00a0").replace(/rendez-vous/g, "rendez\u2011vous").replace(/\+33 ?(\d)(\d\d)(\d\d)(\d\d)(\d\d)/g, "0$1\u00a0$2\u00a0$3\u00a0$4\u00a0$5");
const enfants = l => l.flat(9).filter(x => x != null && x !== false && x !== "").map(x => typeof x === "string" ? insecable(x) : x), mettre = (n, ...e) => { n.append(...enfants(e)); return n }, remplacer = (n, ...e) => { n.replaceChildren(...enfants(e)); return n };
const tactile = matchMedia("(hover:none)").matches, calme = matchMedia("(prefers-reduced-motion:reduce)"), large = matchMedia("(min-width:900px)");

/* Icônes : un seul trait, bouts ronds, même graisse partout. */
const TRACES = {
  jour: "M7 3v3M17 3v3M4 9h16M6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5ZM9 14.2l2.1 2.1 4-4.2",
  clients: "M9 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5ZM2.5 20c.3-3.4 3-5.5 6.500-5.500s6.200 2.100 6.500 5.500M16.200 11.200a3.200 3.200 0 1 0-1-6.200M17.500 14.700c2.300.5 3.800 2.300 4 5",
  agents: "M12 3.500l1.700 4.800a3 3 0 0 0 1.900 1.900l4.900 1.800-4.900 1.700a3 3 0 0 0-1.900 1.900L12 20.500l-1.700-4.900a3 3 0 0 0-1.900-1.900L3.500 12l4.900-1.800a3 3 0 0 0 1.900-1.900L12 3.500Z",
  idees: "M9.500 18h5M10.500 21h3M12 3a6.200 6.200 0 0 0-3.900 11c.8.700 1.300 1.500 1.400 2.500h5c.1-1 .6-1.800 1.400-2.500A6.200 6.200 0 0 0 12 3Z",
  loupe: "M10.700 17.400a6.700 6.700 0 1 0 0-13.400 6.700 6.700 0 0 0 0 13.400ZM15.600 15.600 20.500 20.500", micro: "M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3ZM5.800 11.500a6.200 6.200 0 0 0 12.400 0M12 17.700V21M9 21h6",
  envoyer: "M12 19.500V5M5.800 11.200 12 5l6.200 6.200", coche: "M5.500 12.800l4.200 4.200 9-10", horloge: "M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 7.500V12l3.200 2", ecrire: "M4.500 19.500l1-4L16.800 4.200a2 2 0 0 1 2.900 0l.1.1a2 2 0 0 1 0 2.900L8.500 18.500l-4 1ZM14.500 6.500l3 3",
  tel: "M6.300 3.800h2.200a1.500 1.500 0 0 1 1.500 1.200l.7 3a1.500 1.500 0 0 1-.4 1.400l-1.400 1.400a12.600 12.600 0 0 0 4.300 4.300l1.400-1.400a1.500 1.500 0 0 1 1.400-.4l3 .7a1.500 1.500 0 0 1 1.200 1.500v2.200a2.300 2.300 0 0 1-2.500 2.300A15.700 15.700 0 0 1 4 6.300a2.300 2.300 0 0 1 2.300-2.500Z",
  bulle: "M12 4c-4.700 0-8.500 3.100-8.500 7 0 2.200 1.200 4.200 3.200 5.500L6 20l3.900-2.200c.7.100 1.400.2 2.100.2 4.700 0 8.500-3.100 8.500-7S16.700 4 12 4Z", plus: "M12 5v14M5 12h14", croix: "M6.500 6.500l11 11M17.500 6.500l-11 11", droite: "M9.500 5.500 16 12l-6.500 6.500", gauche: "M14.500 5.500 8 12l6.500 6.500", bas: "M5.500 9.500 12 16l6.500-6.500",
  corbeille: "M5 7.500h14M9.500 7.500V6a1.500 1.500 0 0 1 1.500-1.500h2A1.500 1.500 0 0 1 14.500 6v1.500M7 7.500l.700 10.200a2 2 0 0 0 2 1.800h4.600a2 2 0 0 0 2-1.800L17 7.500M10.300 11v5M13.700 11v5", retablir: "M8.500 5.500 4.500 9.500l4 4M4.500 9.500h9a5 5 0 0 1 0 10H9",
  copier: "M9 9V6.500A2.500 2.500 0 0 1 11.500 4h6A2.500 2.500 0 0 1 20 6.500v6a2.500 2.500 0 0 1-2.500 2.500H15M6.500 9h6a2.500 2.500 0 0 1 2.500 2.500v6a2.500 2.500 0 0 1-2.500 2.500h-6A2.500 2.500 0 0 1 4 17.500v-6A2.500 2.500 0 0 1 6.500 9Z", ouvrir: "M8 16 17 7M9.500 7H17v7.500",
  son: "M4.500 9.500v5h3l4.500 4v-13l-4.500 4h-3ZM15.500 9.200a4 4 0 0 1 0 5.600M18 6.700a7.500 7.500 0 0 1 0 10.600", stop: "M8 7.500h8a.5.5 0 0 1 .5.5v8a.5.5 0 0 1-.5.5H8a.5.5 0 0 1-.5-.5V8a.5.5 0 0 1 .5-.5Z", reglages: "M4 7.500h9M17.500 7.500H20M15.200 9.700a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400ZM4 16.500h2.500M11 16.500h9M8.700 18.700a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z",
  alerte: "M12 8.500v4.200M12 16h.01M10.300 4.700 3.200 17a2 2 0 0 0 1.700 3h14.200a2 2 0 0 0 1.700-3L13.700 4.700a2 2 0 0 0-3.400 0Z", info: "M12 11v5M12 8h.01M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17Z", lien: "M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1" };
const icone = (n, c = "") => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ico " + c); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", TRACES[n]); s.append(p); return s };

/* Le serveur. window.API vient de config.js. D'autres pages partagent l'adresse cleanibat.github.io : dans un navigateur, le jeton ne vit que dans l'onglet.
   Dans l'appli ajoutée à l'écran d'accueil de l'iPhone, dont la mémoire est séparée de Safari, il reste 30 jours. */
const coffre = () => navigator.standalone ? localStorage : sessionStorage;
const jeton = { lire: () => { try { return coffre().getItem("refreshome-jeton") } catch { return null } }, garder: j => { try { j ? coffre().setItem("refreshome-jeton", j) : coffre().removeItem("refreshome-jeton") } catch { } } };
let J = jeton.lire();
const appel = (a, c) => fetch(window.API + "/" + a, { method: "POST", headers: { "content-type": "application/json", ...(J ? { authorization: "Bearer " + J } : {}) }, body: JSON.stringify(c), credentials: "omit", referrerPolicy: "no-referrer" });
async function api(a, c = {}) { if (window.DEMO) return window.DEMO(a, c); if (!J) throw Error("sortie"); const r = await appel(a, c); if (r.status === 401) { oublier(); throw Error("sortie") } if (!r.ok) throw Error(r.status); return r.json() }
function oublier() { jeton.garder(null); try { sessionStorage.clear() } catch { } location.reload() }
/* Sur l'appareil : seulement ce qui est lu et la hauteur du clavier. Jamais un nom, un message ou un montant. */
const garde = { lire(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const choc = (t = "leger") => navigator.vibrate?.(t === "leger" || t === "choix" ? 8 : 16);

/* Dates, comme on les dit. */
const minuit = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), jours = d => Math.round((minuit() - minuit(new Date(d))) / 864e5), age = d => d ? (Date.now() - new Date(d)) / 6e4 : 1e9;
const heure = d => { const x = new Date(d); return x.getHours() + " h" + (x.getMinutes() ? " " + String(x.getMinutes()).padStart(2, "0") : "") };
const jourDit = (d, o = {}) => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", ...o });
function quand(d) { if (!d) return "jamais"; const x = new Date(d), n = jours(x); return age(d) < 1.5 ? "à l'instant" : n === 0 ? "à " + heure(x) : n === 1 ? "hier à " + heure(x) : n < 6 && n > 0 ? x.toLocaleDateString("fr-FR", { weekday: "long" }) + " à " + heure(x) : "le " + x.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) }
const maj = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : "", nombre = n => Number(n || 0).toLocaleString("fr-FR"), accord = (n, un, des = un + "s") => n + " " + (n > 1 ? des : un);
const voirAutres = n => n > 1 ? "Voir les " + n + " autres" : "Voir l'autre";
const jourISO = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
/* Le champ touché reste au-dessus du clavier, tout au fond d'une feuille aussi. */
const montrerChamp = e => e?.closest?.("dialog") && e.scrollIntoView?.({ block: "nearest" });
const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* Le texte d'une réponse : paragraphes, listes, gras et liens. Rien d'autre, et jamais de code venu du texte. */
function phrases(t) { const r = []; let f = 0; for (const m of t.matchAll(/\*\*(.+?)\*\*|(https?:\/\/[^\s)]+[^\s).,;:!?])/g)) { r.push(t.slice(f, m.index)); r.push(m[1] ? h("strong", {}, m[1]) : h("a", { href: m[2], target: "_blank", rel: "noopener" }, m[2].replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))); f = m.index + m[0].length } r.push(t.slice(f).replace(/\*\*/g, "")); return r }
function riche(t) { const B = []; let l = null; for (const ligne of String(t).split("\n")) { const p = ligne.match(/^\s*(?:[-•]|\d+[.)])\s+(.*)$/); if (p) { if (!l) B.push(l = h("ul")); l.append(h("li", {}, phrases(p[1]))) } else { l = null; if (ligne.trim()) B.push(h("p", {}, phrases(ligne.trim()))) } } return B }

/* Un geste se confirme en bas de l'écran, et s'annule d'un doigt. */
let finAvis = 0; const dehors = $("avis").parentElement; /* une feuille ouverte passe devant tout : cet avis y entre, sinon il serait caché */
function avis(texte, annuler) { clearTimeout(finAvis); const z = $("avis"), b = annuler && h("button", { onclick: () => { cacher(); annuler() } }, "Annuler"), cacher = () => { z.className = "" }; z.replaceChildren(h("span", {}, texte), ...(b ? [b] : [])); const f = [...document.querySelectorAll("dialog[open]")].pop(); (f || dehors).append(z); z.className = "la"; finAvis = setTimeout(cacher, Math.max(annuler ? 5000 : 2600, texte.length * 60)) }
const rate = e => { choc("net"); avis(e?.dit ? maj(e.dit) + "." : "Ça n'a pas marché. Réessaie.") };
async function copier(t, mot = "Copié") { try { await navigator.clipboard.writeText(t); choc("bien"); avis(mot); return true } catch { avis("Copie impossible ici"); return false } }

/* Une feuille monte du bas (téléphone) ou s'ouvre au centre (ordinateur). Elle se ferme en la tirant, en touchant à côté, ou avec Échap. */
function feuille(contenu, { nom, classe = "", ferme } = {}) {
  const f = h("dialog", { className: "feuille " + classe, "aria-label": nom }), corps = h("div", { className: "feuille-corps" }, h("div", { className: "poignee", "aria-hidden": "true" }), contenu); f.append(corps); document.body.append(f);
  let parti = false; const fermer = () => { if (parti) return; parti = true; f.classList.add("part"); const fin = () => { if (f.contains($("avis"))) dehors.append($("avis")); f.close(); f.remove(); ferme?.() }; calme.matches ? fin() : setTimeout(fin, 260) };
  f.oncancel = e => { e.preventDefault(); fermer() }; /* Le clavier s'ouvre, la feuille remonte sous le doigt : un appui commencé dans la feuille ne la ferme pas. */
  let aCote = false; f.addEventListener("pointerdown", e => { aCote = e.target === f }); f.onclick = e => { if (e.target === f && aCote) fermer() };
  let y0 = null, dy = 0, t0 = 0; corps.addEventListener("pointerdown", e => { const defile = e.target.closest(".defile"); if (e.target.closest("textarea,input,select") || defile && defile.scrollTop > 0) return; y0 = e.clientY; t0 = e.timeStamp; dy = 0 });
  addEventListener("pointermove", suivre); addEventListener("pointerup", lacher); addEventListener("pointercancel", lacher);
  function suivre(e) { if (y0 == null || large.matches) return; dy = e.clientY - y0; if (dy > 6) { corps.style.transition = "none"; corps.style.transform = `translateY(${dy}px)` } }
  function lacher(e) { if (!f.isConnected) { removeEventListener("pointermove", suivre); removeEventListener("pointerup", lacher); removeEventListener("pointercancel", lacher) } if (y0 == null) return; y0 = null; corps.style.transition = ""; if (dy > 120 || dy > 30 && dy / Math.max(1, e.timeStamp - t0) > .6) { corps.style.transform = "translateY(110%)"; fermer() } else corps.style.transform = "" }
  f.showModal(); return { f, fermer } }
const bouton = (texte, onclick, o = {}) => h("button", { type: "button", className: o.classe || "", onclick, disabled: o.eteint, "aria-label": o.dit }, o.icone ? icone(o.icone) : null, texte ? h("span", {}, texte) : null);
