"use strict";
/* Ce que la page sait : les quatre agents, ce qui attend Marius, les clients à suivre. Une seule copie, relue toutes les 20 secondes.
   Un prénom et toujours ce qu'il fait, dit avec un verbe. Prénom, métier, but et questions se changent ici. */
const AGENTS = {
  setting: { nom: "Inès", role: "agent SMS", fait: "Répond aux demandes par SMS", teinte: "#4fbcff", questions: ["Quelles demandes attendent une réponse ?", "Pourquoi m'as-tu passé la main la dernière fois ?"] },
  comptable: { nom: "Jeanne", role: "comptable", fait: "Retrouve les justificatifs de tes dépenses", teinte: "#f5c53b", questions: ["Quels justificatifs manquent ?", "Qu'est-ce que je dois vérifier ?"] },
  planning: { nom: "Basile", role: "planning", fait: "Prépare la fiche de chaque chantier", teinte: "#2fd0d6", questions: ["Que manque-t-il sur les prochains chantiers ?", "Quelles fiches as-tu créées cette semaine ?"] },
  tracking: { nom: "Hugo", role: "rapport", fait: "Dit ce qui rapporte et ce qui coûte", teinte: "#a98bff", questions: ["Comment s'est passée la semaine ?", "D'où viennent les demandes signées ?"] } };
const nomDe = a => AGENTS[a]?.nom || a, complet = a => AGENTS[a] ? `${AGENTS[a].nom} (${AGENTS[a].role})` : a;
const tete = (a, c = "") => { const i = h("img", { className: "tete " + c, src: `portraits/${a}.webp`, alt: "", width: 56, height: 56, draggable: false }); i.style.setProperty("--teinte", AGENTS[a].teinte); return i };

let E = null, brut = "", C = null, chargeC = 0, brutC = "", erreurC = false;
const suivants = new Set(), change = f => { suivants.add(f); return () => suivants.delete(f) }, prevenir = () => suivants.forEach(f => f());
async function rafraichir() {
  const r = await api("etat"), s = JSON.stringify({ ...r, maintenant: 0, reponses_le: 0, agents: Object.values(r.agents).map(a => a.actif) }), premier = !E; E = r; initLus();
  if (r.controle?.actif && (!C || Date.now() - chargeC > 6e4)) chargerControle();
  if (premier || s !== brut || aRevoir) { brut = s; prevenir() } }
/* Le contrôle commercial : les clients à suivre. Rien ici n'envoie de message ni ne modifie Pipedrive. */
let enCoursC = null;
const chargerControle = () => enCoursC ||= (async () => { try { const r = await api("controle"), s = JSON.stringify({ ...r, sources: r.sources.map(x => x.ok) }); C = r; chargeC = Date.now(); if (s !== brutC || erreurC) { brutC = s; erreurC = false; prevenir() } } catch (e) { if (e.message !== "sortie" && !C) { erreurC = true; prevenir() } } finally { enCoursC = null } })();
const avecControle = () => !!E?.controle?.actif;

/* Ce que Marius a déjà tranché ici disparaît tout de suite, même si la relecture n'est pas encore arrivée. */
const faits = {};
/* D'abord les STOP ambigus, puis les SMS proposés. La décision se prend chez Inès (agent SMS), l'accueil n'en est que le raccourci. */
const aVerifier = () => E ? [...(E.stops || []).map(x => ({ ...x, stop: true, cle: "t" + x.id })), ...E.attente.map(x => ({ ...x, cle: "s" + x.id, reecrit: E.reecrits?.[x.id] || null }))].filter(x => !faits[x.cle]) : [];
const ouverts = () => (C?.alertes || []).filter(x => x.liste === "priorite" && x.statut === "ouverte" && !faits["c" + x.id]), reportes = () => (C?.alertes || []).filter(x => x.statut === "reportee" && !faits["c" + x.id]), aCloturer = () => (C?.alertes || []).filter(x => x.liste === "cloturer" && x.statut === "ouverte" && !faits["c" + x.id]);

/* Où en est chaque agent, en mots. */
const pannes = () => E?.incidents || [], alertes = () => E?.alertes || [], vit = () => age(E?.reponses_le) < 4;
function etatDe(a) {
  if (!E) return ["", ""]; const g = E.agents[a] || {}, p = pannes().find(i => i.agent === a); if (p) return ["mal", "En panne"];
  if (!g.actif) return ["attente", "Pas encore allumé"]; if (age(g.dernier_passage) > (g.muet_apres || 15)) return ["mal", g.dernier_passage ? "Muet depuis " + quand(g.dernier_passage).replace(/^(à|le) /, "") : "Pas encore passé"];
  if (a === "setting") { const n = aVerifier().length; return n ? ["attente", accord(n, "message") + " à vérifier"] : ["ok", E.lecture ? "En marche, n'envoie rien" : "En marche"] }
  return ["ok", "Dernier passage " + quand(g.dernier_passage)] }
/* Les réponses pas encore ouvertes. À la première visite, tout l'historique compte comme lu. */
let lus = garde.lire("lus", null);
function initLus() { if (!lus) { lus = Object.fromEntries(Object.entries(E.reponses || {}).map(([a, r]) => [a, r.derniere || 0])); garde.ecrire("lus", lus) } }
const nonLu = a => !!lus && (E?.reponses?.[a]?.derniere || 0) > (lus[a] || 0);
function lu(a, id) { if (!lus || !id || id <= (lus[a] || 0)) return; lus[a] = id; garde.ecrire("lus", lus); barres() }

/* La sphère : la présence des agents quand on leur parle. Elle respire, s'éveille quand elle écoute, et suit la voix. */
function sphere(taille) {
  const N = taille < 120 ? 1100 : 3600, or = Math.PI * (3 - Math.sqrt(5)), teintes = Object.values(AGENTS).map(a => a.teinte.match(/\w\w/g).map(x => parseInt(x, 16))), P = Array.from({ length: N }, (_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = or * i; return [Math.cos(t) * r, y, Math.sin(t) * r, Math.random() * 6.28, i % teintes.length] });
  const c = h("canvas", { className: "sphere", "aria-hidden": "true" }), x = c.getContext("2d"); c.style.width = c.style.height = taille + "px"; let t = 0, avant = 0, rot = 0, image = 0, vie = .3, but = .3, voix = 0;
  function dessin(ms) { image = 0; if (!c.isConnected) return; const dt = Math.min(50, ms - avant || 16); avant = ms; vie += (but - vie) * .06; t += dt * (.0007 + vie * .0022); rot += dt * (.00012 + vie * .0005); const D = Math.min(devicePixelRatio || 1, 2), W = Math.round(taille * D); if (c.width !== W) c.width = c.height = W; x.clearRect(0, 0, W, W); x.globalCompositeOperation = "lighter"; const R = W * .35, cs = Math.cos(rot), sn = Math.sin(rot);
    for (const p of P) { const onde = Math.sin(p[0] * 3.1 + t * 2.3) * Math.cos(p[1] * 2.7 - t * 1.7) + Math.sin(p[2] * 4.3 + t * 1.3) * .5, r = 1 + onde * (.06 + vie * .1 + voix * .22) + Math.sin(t * 5 + p[3]) * .008, X = (p[0] * cs + p[2] * sn) * r, Z = (p[2] * cs - p[0] * sn) * r, q = 1 / (1.9 - Z * .45) * 1.9, prof = (Z + 1.2) / 2.4, lum = Math.pow(Math.max(0, .5 + .36 * onde), 2.1), a = Math.min(1, (.26 + lum * 1.5) * prof), s = (taille < 120 ? .9 : 1.15) * (.7 + lum) * D * (.5 + prof * .8), k = teintes[p[4]], m = Math.min(.95, .5 + vie * .45);
      x.fillStyle = `rgba(${Math.round(255 - (255 - k[0]) * m)},${Math.round(255 - (255 - k[1]) * m)},${Math.round(255 - (255 - k[2]) * m)},${a.toFixed(2)})`; x.fillRect(W / 2 + X * R * q - s / 2, W / 2 + p[1] * r * R * q - s / 2, s, s) }
    voix *= .9; if (!calme.matches && !document.hidden) image = requestAnimationFrame(dessin) }
  const va = () => { if (!image) image = requestAnimationFrame(dessin) }; setTimeout(va, 0); return { c, va, eveil(v) { but = v; va() }, entend(v) { voix = Math.max(voix, v) } } }
