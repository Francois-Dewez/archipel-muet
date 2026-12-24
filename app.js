{
// Dates et planning : jamais dans ce fichier. Ils arrivent par le code du carnet et restent dans le navigateur.
const GR = ["Le Port", "Le Large", "Le Récif"], COUL = [["#17607a", "#1d6b62", "#2a5a8c", "#6a4a8a", "#1f6f86", "#3b6b3f", "#4f5a80"], ["#9a4a1c", "#a03a35", "#7a4a2a"], ["#1b6a5a", "#22626e", "#3f5f3a", "#2f5a78"]];

// ---------- outils ----------
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const brut = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Texte français : apostrophes courbes, espaces insécables, `code`
const esc = (s) => brut(String(s).replace(/(\p{L})'(?=[\p{L}«\d])/gu, "$1’").replace(/ ([:;?!»%])/g, "\u00a0$1").replace(/« /g, "«\u00a0")).replace(/`([^`]+)`/g, "<code>$1</code>");
const mel = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const num = (s) => { const [a, m, j] = s.split("-").map(Number); return Math.round(Date.UTC(a, m - 1, j) / 864e5); };
const auj = () => num(jour()), s = (n) => (n > 1 ? "s" : "");
const hsh = (t) => { let x = 5381; for (const c of t) x = (x * 33 ^ c.codePointAt(0)) >>> 0; return x.toString(36); };
DATA.forEach((t, i) => { t.n = i + 1; t.c = COUL[t.gr][DATA.slice(0, i).filter((x) => x.gr === t.gr).length]; t.q.forEach((q) => { q.th = t; q.k = t.id + "-" + hsh(q.t + (q.g || "") + q.q); }); });
const TH = Object.fromEntries(DATA.map((t) => [t.id, t])), TOUT = DATA.flatMap((t) => t.q), CLE = Object.fromEntries(TOUT.map((q) => [q.k, q]));
const tirer = (q) => (q.g ? { ...q, base: q.q, ...CALC[q.g]() } : q);

// ---------- sauvegarde ----------
const NOM = "archipel-muet-1", neuf = () => ({ v: 1, b: {}, enq: {}, vu: ["iot"], j: {}, ex: [], rec: 0 });
let S = neuf();
const bon = (x) => x && x.v === 1 && x.b && typeof x.b === "object" && Array.isArray(x.vu) ? { ...neuf(), ...x, vu: x.vu.filter((i) => TH[i]) } : null;
try { S = bon(JSON.parse(localStorage.getItem(NOM))) || S; } catch (e) { /* pas de mémoire : on joue quand même */ }
const sauve = () => { try { localStorage.setItem(NOM, JSON.stringify(S)); } catch (e) { /* idem */ } };
const EXAM = () => (S.perso && /^\d{4}-\d\d-\d\d$/.test(S.perso.exam) ? S.perso.exam : null), PLAN = () => (S.perso && S.perso.plan && typeof S.perso.plan === "object" ? S.perso.plan : {});
// Code de planning : AM1.AAAAMMJJ.MMJJ-éléments… (numéro d'île, E examen blanc, C carnet, P pièges, D défi)
function lirePlan(c) {
 const p = c.trim().split("."); if (p[0] !== "AM1" || !/^\d{8}$/.test(p[1] || "")) return null;
 const an = +p[1].slice(0, 4), ex = `${an}-${p[1].slice(4, 6)}-${p[1].slice(6)}`, plan = {};
 p.slice(2).forEach((x) => { const [d, ...l] = x.split("-"); if (/^\d{4}$/.test(d)) plan[`${d.slice(0, 2) > p[1].slice(4, 6) ? an - 1 : an}-${d.slice(0, 2)}-${d.slice(2)}`] = l.filter((y) => /^[ECPD]$/.test(y) || DATA[y - 1]); });
 return { exam: ex, plan };
}
// Boîtes de Leitner : plus on réussit, plus on attend, mais tout revient avant l'examen.
const ATT = [0, 1, 2, 4, 7, 12];
function note(q, ok) {
 const b = S.b[q.k] || { n: 0, e: 0, d: 0 }, reste = EXAM() ? num(EXAM()) - 1 - auj() : 99;
 b.n = ok ? Math.min(5, b.n + 1) : 0; if (!ok) b.e++;
 b.d = ok ? auj() + (reste > 0 ? Math.min(ATT[b.n], Math.max(1, reste)) : 1) : auj();
 S.b[q.k] = b; S.j[jour()] = (S.j[jour()] || 0) + 1; sauve();
}
const maitre = (t) => t.q.filter((q) => (S.b[q.k] || {}).n >= 1).length / t.q.length;
const feux = (t) => { const m = maitre(t); return (m >= .3) + (m >= .6) + (m >= .85 && !!S.enq[t.id]); };
const faibles = () => TOUT.filter((q) => { const b = S.b[q.k]; return b && b.e && b.n < 2; }).sort((a, b) => S.b[b.k].e - S.b[a.k].e);
const arevoir = () => TOUT.filter((q) => S.b[q.k] && S.b[q.k].d <= auj());
const du = (q) => { const b = S.b[q.k]; return !b ? 1 : b.d <= auj() ? 2 + b.e : 0; };
const serie = () => { let n = 0, d = new Date(); if (!S.j[jour(d)]) d.setDate(d.getDate() - 1); while (S.j[jour(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
const choisir = (l, n) => mel(l).map((q) => [du(q) + Math.random() * 1.5, q]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);

// ---------- affichage ----------
const app = $("#app"); let stop = null;
const IC = { accueil: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', defi: '<circle cx="12" cy="13" r="8"/><path d="M12 13V8M9 2h6"/>', labo: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', examen: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>', carnet: '<path d="M5 4h13v16H5zM9 4v16M12 9h3M12 13h3"/>' };
const NAV = [["accueil", "Carte"], ["defi", "Défi"], ["labo", "Labos"], ["examen", "Examen"], ["carnet", "Carnet"]];
function aff(h, on, c) { if (stop) { stop(); stop = null; } app.innerHTML = h; app.style.setProperty("--c", c || "#17607a"); $("#nav").innerHTML = NAV.map(([i, n]) => `<a href="#${i}" ${on === i ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg>${n}</a>`).join(""); scrollTo(0, 0); }
const tete = (h, p, r) => `<div class="top"><div class="w">${r || ""}<h1>${h}</h1><p>${p}</p></div></div>`;
const FORME = ["M20 78C16 60 34 48 58 50S92 40 116 52s30 30 12 40-50 12-74 8-31-10-34-22z", "M26 80c-8-16 8-30 30-28s30-14 52-6 34 26 24 40-34 16-60 14-40-8-46-20z", "M18 74c4-18 26-20 44-24s44-6 60 8 16 32-6 38-44 8-66 4-35-12-32-26z"];
// Une île de carte marine : lignes de profondeur, terre, balise à trois feux
function ile(t, n) {
 const f = FORME[t.n % 3], lum = ["#23404a", "#c98a2a", "#ffb93d", "#ffd36b"][n];
 return `<svg viewBox="0 0 150 124" aria-hidden="true">${n === 3 ? '<path class="faisceau" d="M75 25L-6 4v40zM75 25l81-21v40z" fill="#ffd36b" opacity=".42"/>' : ""}<g fill="none" stroke="#7fc0cf" stroke-width="1.500"><path d="${f}" opacity=".5" transform="translate(-9 -9) scale(1.12)"/><path d="${f}" opacity=".25" transform="translate(-18 -17) scale(1.24)"/></g><path d="${f}" fill="${n ? "#dfc791" : "#8d9c8c"}"/><path d="${f}" fill="${n ? "#4f8f5b" : "#5d7267"}" transform="translate(13 10) scale(.82)"/>
 <path d="M66 78l4-44h10l4 44z" fill="#f6f1e4"/><path d="M68.900 46h12.200l.900 10H68zM67.200 66h15.600l.900 10H66.300z" fill="#d8412f"/><path d="M66 34h18v-3H66z" fill="#1b2f38"/><rect x="69" y="19" width="12" height="12" rx="2" fill="${lum}"/><path d="M67 19l8-8 8 8z" fill="#d8412f"/>${n > 1 ? '<circle cx="75" cy="25" r="17" fill="#ffd36b" opacity=".3"/>' : ""}</svg>`;
}
const MOT = { E: ["Examen blanc", "examen"], C: ["Carnet", "carnet"], P: ["Relire les pièges", "carnet"], D: ["Défi rapide", "defi"] };
function duJour() {
 const p = PLAN(), a = jour(), ex = EXAM(), j = ex ? num(ex) - auj() : null, l = p[a] || [], isl = l.filter((x) => DATA[x - 1]).map((x) => DATA[x - 1]);
 const retard = Object.keys(p).filter((d) => d < a).flatMap((d) => p[d]).filter((x) => DATA[x - 1] && feux(DATA[x - 1]) < 1).map((x) => DATA[x - 1]);
 const rv = arevoir().length, bR = rv ? `<a class="btn" href="#revoir">${rv} question${s(rv)} à revoir</a>` : "", bI = (t) => `<a class="btn pri" href="#ile-${t.id}">${t.n}. ${esc(t.nom)}</a>`;
 if (j === 0) return ["C'est aujourd'hui", "Relis les pièges une fois, puis respire.", '<a class="btn pri" href="#carnet">Relire les pièges</a>', null];
 const m = l.map((x) => MOT[x]).filter(Boolean); if (m.length && !isl.length) return ["Séance du jour", l.includes("E") ? "Écris tes réponses en entier, comme le jour J." : "Une séance courte suffit.", m.map(([n, h]) => `<a class="btn pri" href="#${h}">${n}</a>`).join("") + (retard.length ? `<a class="btn" href="#ile-${retard[0].id}">En retard : ${esc(retard[0].nom)}</a>` : "") + bR, retard[0] || null];
 if (isl.length || retard.length) { const x = [...retard.slice(0, 1), ...isl.filter((t) => !retard.slice(0, 1).includes(t))].slice(0, 2); return [x.length > 1 ? "Deux îles aujourd'hui" : "L'île du jour", `${retard.length ? "On rattrape d'abord l'île en retard. " : ""}Lis la fiche, mène l'enquête, puis 10 questions : environ 20 minutes par île.`, x.map(bI).join("") + bR, x[0]]; }
 const pr = DATA.find((t) => feux(t) < 1) || DATA.find((t) => feux(t) < 3);
 if (Object.keys(p).some((d) => d > a)) return ["Rien d'imposé aujourd'hui", "Un défi de 2 minutes suffit pour garder la main.", bR || '<a class="btn pri" href="#defi">Défi rapide</a>', null];
 return pr ? ["Prochaine île", rv > 8 ? "Commence par tes questions à revoir, puis passe à l'île." : "Lis la fiche, mène l'enquête, puis 10 questions : environ 20 minutes.", (rv > 8 ? bR : "") + bI(pr) + (rv > 8 ? "" : bR), pr] : ["Tout l'archipel est rallumé", "Garde le niveau avec un examen blanc.", '<a class="btn pri" href="#examen">Examen blanc</a>' + bR, null];
}
function accueil() {
 const ex = EXAM(), j = ex ? num(ex) - auj() : null, al = DATA.filter((t) => feux(t) === 3).length, [h, p, b, cible] = duJour();
 aff(`<div class="mer"><div class="w"><h1>L’archipel muet</h1><p class="sous">${j === null ? "La tempête a coupé 14 îles. Rallume leurs balises." : j > 1 ? `Examen dans ${j} jours.` : j === 1 ? "Examen demain." : j === 0 ? "Jour J." : "Examen passé."} ${j === null ? "" : al ? `${al} balise${s(al)} sur 14 rallumée${s(al)}.` : "14 balises à rallumer."}</p>
 <div class="jour"><h2>${esc(h)}</h2><p>${esc(p)}</p><div class="row">${b}</div></div>
 ${GR.map((g, i) => `<h2 class="zone">${g}</h2><div class="iles">${DATA.filter((t) => t.gr === i).map((t) => { const n = feux(t); return `<a class="ile n${n} ${t === cible ? "cible" : ""}" href="#ile-${t.id}" aria-label="Île ${t.n}, ${esc(t.nom)}, ${n} feu${n > 1 ? "x" : ""} sur 3">${ile(t, n)}<b>${t.n}. ${esc(t.nom)}</b><em>${[1, 2, 3].map((x) => `<u class="${x <= n ? "on" : ""}"></u>`).join("")}</em></a>`; }).join("")}</div>`).join("")}</div></div>
 <div class="w"><div class="stats"><div><b>${serie()}</b>jour${s(serie())} d’affilée</div><div><b>${S.j[jour()] || 0}</b>réponse${s(S.j[jour()] || 0)} aujourd’hui</div><div><b>${S.rec}</b>record en défi</div></div>
 <p class="mut">Trois feux par balise : 30 % des questions réussies, puis 60 %, puis 85 % avec l’enquête résolue.</p>${ex ? "" : '<p class="mut">Ajoute ta date d’examen dans le carnet pour avoir le compte à rebours.</p>'}</div>`, "accueil");
}
function fiche(t) {
 const n = Math.round(maitre(t) * 100), l = Object.keys(LABS).find((k) => LABS[k].theme === t.id), i = t.n - 1;
 aff(`${tete(esc(t.nom), esc(t.idee), `<a href="#accueil">← La carte</a>`)}<div class="img"><div class="w"><h2>${esc(t.image[0])}</h2><p>${esc(t.image[1])}</p></div></div>
 <div class="w"><div class="acts"><a class="btn pri" href="#enquete-${t.id}">${S.enq[t.id] ? "Rejouer l’enquête" : "Enquête"}</a><a class="btn pri" href="#entrainement-${t.id}">S’entraîner</a>${l ? `<a class="btn" href="#labo-${l}">Labo</a>` : ""}<a class="btn" href="#cartes-${t.id}">Cartes</a></div>
 <div class="bar" role="img" aria-label="${n} % réussi"><i style="width:${n}%"></i></div><p class="mut">${n} % des ${t.q.length} questions réussies${S.enq[t.id] ? ` · enquête : ${S.enq[t.id]} sur ${t.enq.et.length} du premier coup` : ""}</p>
 <h2>L’essentiel</h2><ul class="pts">${t.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><div class="piege"><h3>Le piège</h3><p>${esc(t.piege)}</p></div>
 <label class="tog"><input type="checkbox" id="vu" ${S.vu.includes(t.id) ? "checked" : ""}>J’ai vu cette île (elle entre dans les défis)</label>
 <div class="row">${i ? `<a class="btn" href="#ile-${DATA[i - 1].id}">← ${esc(DATA[i - 1].nom)}</a>` : ""}${DATA[i + 1] ? `<a class="btn" href="#ile-${DATA[i + 1].id}">${esc(DATA[i + 1].nom)} →</a>` : ""}</div></div>`, "accueil", t.c);
 $("#vu").onchange = (e) => { S.vu = S.vu.filter((x) => x !== t.id); if (e.target.checked) S.vu.push(t.id); sauve(); };
}

// ---------- une question, tous formats ----------
const extrait = (q) => (q.x ? `<pre tabindex="0">${brut(q.x).replace("____", "<mark>?</mark>")}</pre>` : "");
const serre = (x) => String(x).toLowerCase().replace(/[‘’]/g, "'").replace(/[«»"'`;\s]/g, "");
const juste = (q, r) => (q.t === "num" ? q.ok(r) : q.a.some((a) => serre(a) === serre(r) || serre(q.x.split("\n").find((l) => l.includes("____")).replace("____", a)) === serre(r)));
const champ = (q) => `<label class="saisie">${q.t === "num" ? `Ta réponse <span>${esc(q.u)}</span>` : "Ce qui manque à la place du « ? »"}<input type="text" id="rep" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>`;
const etapes = (q) => `<ol class="pas">${q.pas.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`;
function poser(z, q0, fini) {
 const q = tirer(q0), k = { ...q0 };
 const exp = (ok, h) => { note(k, ok); const d = document.createElement("div"); d.className = "fin"; d.innerHTML = `<div class="exp ${ok ? "o" : "n"}" role="status"><b>${ok ? mel(["La balise s'allume !", "Signal reçu !", "Bien vu !"])[0].replace("'", "’") : "Pas de signal"}</b>${h}</div><button class="pri full">Continuer</button>`; z.append(d); const b = $("button", d); b.onclick = () => fini(ok, q); b.focus({ preventScroll: true }); d.scrollIntoView({ block: "nearest" }); };
 const P = (t) => `<p>${esc(t)}</p>`;
 z.innerHTML = `<p class="q">${esc(q.q)}</p>${extrait(q)}<div class="z"></div>`; const r = $(".z", z);
 if (q.t === "qcm") {
  r.className = "opts"; r.innerHTML = mel(q.o.map((x, i) => [x, i])).map(([x, i]) => `<button data-i="${i}">${esc(x)}</button>`).join("");
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; $$("button", r).forEach((x) => { x.disabled = true; if (x.dataset.i === "0") x.classList.add("ok"); }); const ok = b.dataset.i === "0"; if (!ok) b.classList.add("no"); exp(ok, P(q.e)); };
 } else if (q.t === "multi") {
  const o = q.g ? q.o : mel(q.o); r.innerHTML = `${o.map((x, i) => `<label class="k"><input type="checkbox" id="m${i}"><span>${q.g ? `<code>${brut(x[0])}</code>` : esc(x[0])}</span></label>`).join("")}<div class="row"><button class="pri">Vérifier</button></div>`;
  $("button", r).onclick = () => { let ok = true; o.forEach((x, i) => { const c = $("#m" + i, r); c.disabled = true; if (c.checked !== !!x[1]) ok = false; c.closest("label").classList.add(x[1] ? "good" : c.checked ? "bad" : "neutre"); }); $(".row", r).remove(); exp(ok, `${ok ? "" : "<p>En vert, ce qu’il fallait cocher.</p>"}${P(q.e)}`); };
 } else if (q.t === "num" || q.t === "cmd") {
  r.innerHTML = `<form>${champ(q)}<div class="row">${q.t === "num" ? '<button type="button" data-h>Un indice</button>' : ""}<button class="pri">Vérifier</button></div></form><div class="aide" aria-live="polite"></div>`;
  if (q.t === "num") $("[data-h]", r).onclick = (e) => { $(".aide", r).innerHTML = `<div class="exp">${P(q.aide)}</div>`; e.target.disabled = true; };
  $("form", r).onsubmit = (e) => { e.preventDefault(); const i = $("#rep", r); if (!i.value.trim() || i.disabled) return i.focus(); i.disabled = true; i.blur(); $(".row", r).remove(); $(".aide", r).innerHTML = ""; const ok = juste(q, i.value); i.classList.add(ok ? "good" : "bad"); exp(ok, q.t === "num" ? `<p>Réponse : <strong>${brut(q.bon)}</strong></p>${etapes(q)}` : `<p>Réponse : <code>${brut(q.a[0])}</code></p>${P(q.e)}`); };
 } else if (q.t === "ordre") {
  const o = mel(q.o.map((_, i) => i)), p = []; let clos = false;
  const d = () => { r.innerHTML = `<div class="opts">${q.o.map((_, i) => `<button class="slot ${i < p.length ? "f" : ""}" data-r="${i}" ${i < p.length && !clos ? "" : "disabled"}><b>${i + 1}</b>${i < p.length ? esc(q.o[p[i]]) : "touche une étape"}</button>`).join("")}</div>${clos ? "" : `<p class="sst">${p.length < o.length ? "Étapes à placer" : "Vérifie ton ordre"}</p>`}<div class="opts">${o.filter((i) => !p.includes(i)).map((i) => `<button data-p="${i}">${esc(q.o[i])}</button>`).join("")}${p.length === o.length && !clos ? '<button class="pri mid" data-v>Vérifier</button>' : ""}</div>`; };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || clos || b.disabled) return; if (b.dataset.p) p.push(+b.dataset.p); else if (b.dataset.r) p.splice(+b.dataset.r, 1); else { clos = true; d(); const ok = p.every((x, i) => x === i); $$(".slot", r).forEach((x, i) => x.classList.add(p[i] === i ? "good" : "bad")); return exp(ok, (ok ? "" : P("Bon ordre : " + q.o.join(" → "))) + P(q.e)); } d(); }; d();
 } else if (q.t === "schema") {
  const B = mel([...q.s.map((x) => x[1]), ...(q.extra || [])]), p = q.s.map(() => null); let clos = false;
  const d = () => { const a = p.indexOf(null); r.innerHTML = `<div class="schema ${q.f ? "fl" : ""}">${q.s.map((x, i) => `<div class="et"><span>${esc(x[0])}</span><button class="slot ${p[i] !== null ? "f" : ""} ${i === a ? "act" : ""} ${clos ? (B[p[i]] === x[1] ? "good" : "bad") : ""}" data-r="${i}" ${p[i] === null || clos ? "disabled" : ""}>${p[i] !== null ? esc(B[p[i]]) : i === a ? "choisis en bas" : "?"}</button></div>`).join("")}</div>${clos ? "" : `<div class="chips">${B.map((x, i) => (p.includes(i) ? "" : `<button data-p="${i}" ${a < 0 ? "disabled" : ""}>${esc(x)}</button>`)).join("")}</div>${a < 0 ? '<button class="pri full" data-v>Vérifier</button>' : ""}`}`; };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || clos || b.disabled) return; if (b.dataset.p) p[p.indexOf(null)] = +b.dataset.p; else if (b.dataset.r) p[+b.dataset.r] = null; else { clos = true; d(); const ok = q.s.every((x, i) => B[p[i]] === x[1]); return exp(ok, (ok ? "" : `<ul class="pts">${q.s.map((x) => `<li>${esc(x[0])} : <strong>${esc(x[1])}</strong></li>`).join("")}</ul>`) + P(q.e)); } d(); }; d();
 } else if (q.t === "relie") {
  let a = null, f = 0, n = 0; const G = mel(q.p.map((x, i) => i)), D = mel(G);
  r.innerHTML = `<p class="mut">Touche une case à gauche, puis sa partenaire à droite.</p><div class="duo"><div>${G.map((i) => `<button data-g="${i}">${esc(q.p[i][0])}</button>`).join("")}</div><div>${D.map((i) => `<button data-d="${i}">${esc(q.p[i][1])}</button>`).join("")}</div></div>`;
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; if (b.dataset.g) { $$(".sel", r).forEach((x) => x.classList.remove("sel")); a = b; b.classList.add("sel"); return; } if (!a) return; if (a.dataset.g === b.dataset.d) { [a, b].forEach((x) => { x.className = "good"; x.disabled = true; }); n++; a = null; if (n === q.p.length) exp(f === 0, (f ? `<p>${f} mauvais essai${s(f)}.</p>` : "") + P(q.e)); } else { f++; b.classList.add("bad"); setTimeout(() => b.classList.remove("bad"), 600); } };
 } else if (q.t === "tri") {
  const l = mel(q.i); let i = 0; const f = [];
  const d = () => { r.innerHTML = `<div class="big">${esc(l[i][0])}</div><div class="row tri">${q.c.map((c, x) => `<button data-k="${x}">${esc(c)}</button>`).join("")}</div><p class="mut">${i + 1} sur ${l.length}</p>`; };
  r.onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b || i >= l.length) return; f.push(+b.dataset.k === l[i][1]); i++; if (i < l.length) return d(); r.innerHTML = `<div class="opts">${l.map((x, y) => `<div class="slot f ${f[y] ? "good" : "bad"}"><span>${esc(x[0] + " : ")}<strong>${esc(q.c[x[1]])}</strong></span></div>`).join("")}</div>`; exp(f.every(Boolean), P(q.e)); }; d();
 } else if (q.t === "carte") {
  r.innerHTML = `<button class="flip">Dis la réponse à voix haute, puis touche la carte</button>`;
  $(".flip", r).onclick = () => { r.innerHTML = `<div class="flip r">${esc(q.r)}</div><div class="row"><button data-n>À revoir</button><button class="pri" data-o>Je savais</button></div>`; $("[data-n]", r).onclick = () => { note(k, false); fini(false, q); }; $("[data-o]", r).onclick = () => { note(k, true); fini(true, q); }; };
 } else {
  r.innerHTML = `<textarea id="rep" aria-label="Ta réponse" placeholder="Explique avec tes mots, comme à l’examen. Tu peux aussi dicter."></textarea><div class="row"><button class="pri">Comparer</button></div>`;
  $("button", r).onclick = () => corriger(r, q, $("#rep", r).value, (x) => { const ok = x >= .6; note(k, ok); fini(ok, q); });
 }
}
function corriger(r, q, txt, fini) {
 r.innerHTML = `<div class="exp"><b>Ta réponse</b><p class="libre">${txt.trim() ? brut(txt) : "Rien d’écrit : on la reverra."}</p></div><div class="exp o"><b>Une bonne réponse</b><p>${esc(q.m)}</p></div><h3 class="sst">Coche ce que tu avais dit</h3>${q.idees.map((x, i) => `<label class="k"><input type="checkbox" id="k${i}"><span>${esc(x)}</span></label>`).join("")}<div class="row"><button class="pri">Valider</button></div>`;
 $("button", r).onclick = () => fini($$("input:checked", r).length / q.idees.length);
}
const solution = (q) => (q.t === "carte" ? q.r : q.t === "expl" ? q.m : q.t === "qcm" ? `${q.o[0]}. ${q.e}` : q.t === "ordre" ? q.o.join(" → ") : q.t === "relie" ? q.p.map((x) => x.join(" : ")).join(" · ") : q.t === "schema" ? q.s.map((x) => x.join(" : ")).join(" · ") : q.t === "tri" ? q.i.map((x) => x[0] + " : " + q.c[x[1]]).join(" · ") : q.t === "multi" ? q.o.filter((x) => x[1]).map((x) => x[0]).join(" · ") : q.t === "num" ? `${q.bon}. ${q.pas.join(" ; ")}` : `${q.a[0]}. ${q.e}`);

// ---------- séries de questions ----------
function serieQ(liste, titre, retour, on, c, sec) {
 let i = 0, pts = 0, suite = 0; const rate = [], fin = sec ? Date.now() + sec * 1000 : 0;
 if (!liste.length) return aff(`${tete(titre, "Rien à faire ici pour l’instant.")}<div class="w"><div class="row"><a class="btn pri" href="#accueil">Retour à la carte</a></div></div>`, on, c);
 aff(`<div class="w"><div class="meta"><span id="ti"></span><span id="ho"></span></div><div class="bar"><i id="ba" style="width:0"></i></div><div id="zq"></div></div>`, on, c);
 const bilan = () => {
  if (stop) { stop(); stop = null; } const rec = sec && pts > S.rec; if (rec) { S.rec = pts; sauve(); }
  aff(`<div class="w"><p class="score">${sec ? pts : `${i - rate.length}/${i}`}</p><h2 class="colle">${sec ? (rec ? "Nouveau record !" : "points") : rate.length ? "Encore un peu de brouillard" : "Sans faute !"}</h2>${rate.length ? `<h3 class="sst">À revoir</h3><div class="list">${rate.map((q) => `<div><b>${esc(q.q)}</b>${esc(solution(q))}</div>`).join("")}</div>` : ""}<div class="row">${rate.length ? '<button class="pri" id="enc">Refaire celles-là</button>' : ""}<a class="btn" href="#${retour}" id="ret">Terminer</a></div></div>`, on, c);
  if (rate.length) $("#enc").onclick = () => serieQ(mel(rate).map((q) => CLE[q.k]), "On reprend", retour, on, c);
  $("#ret").onclick = (e) => { if (location.hash === "#" + retour) { e.preventDefault(); route(); } };
 };
 const suiv = () => { if (i >= liste.length || (sec && Date.now() > fin)) return bilan(); const q = liste[i]; $("#ti").textContent = titre + " · " + q.th.nom; if (!sec) { $("#ho").textContent = `${i + 1} sur ${liste.length}`; $("#ba").style.width = 100 * i / liste.length + "%"; }
  poser($("#zq"), q, (ok, vue) => { i++; if (ok) { suite++; pts += 10 + Math.min(suite - 1, 5) * 2; } else { suite = 0; rate.push(vue); } scrollTo(0, 0); suiv(); }); };
 if (sec) { const h = setInterval(() => { const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); $("#ho").textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")} · ${pts} pts${suite > 1 ? ` · série ${suite}` : ""}`; $("#ba").style.width = 100 * r / sec + "%"; }, 250); stop = () => clearInterval(h); }
 suiv();
}
function defi() {
 const ch = new Set(S.vu); let mn = 3;
 aff(`${tete("Défi rapide", "Le plus de signaux possible avant la fin du temps. Chaque bonne réponse d’affilée rapporte plus.")}<div class="w"><h2>Combien de temps ?</h2><div class="chips" id="mn">${[2, 3, 5].map((n) => `<button data-n="${n}" aria-pressed="${n === 3}">${n} minutes</button>`).join("")}</div><h2>Quelles îles ?</h2><div class="chips" id="ch"><button data-tout>Toutes</button>${DATA.map((t) => `<button data-t="${t.id}" aria-pressed="${ch.has(t.id)}">${esc(t.nom)}</button>`).join("")}</div><button class="pri full" id="go">C’est parti</button><p class="mut">Sans calculs ni questions à rédiger. La question en cours peut toujours être terminée. Record : ${S.rec} points.</p></div>`, "defi");
 $("#mn").onclick = (e) => { const b = e.target.closest("button"); if (b) { mn = +b.dataset.n; $$("#mn button").forEach((x) => x.setAttribute("aria-pressed", x === b)); } };
 $("#ch").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if ("tout" in b.dataset) DATA.forEach((t) => ch.add(t.id)); else ch.has(b.dataset.t) ? ch.delete(b.dataset.t) : ch.add(b.dataset.t); $$("[data-t]").forEach((x) => x.setAttribute("aria-pressed", ch.has(x.dataset.t))); $("#go").disabled = !ch.size; };
 $("#go").disabled = !ch.size;
 $("#go").onclick = () => serieQ(choisir(TOUT.filter((q) => ch.has(q.th.id) && q.t !== "expl" && q.t !== "num"), 80), "Défi", "defi", "defi", null, mn * 60);
}
function enquete(t) {
 const E = t.enq; let i = 0, un = 0;
 const fin = () => { if (!S.vu.includes(t.id)) S.vu.push(t.id); S.j[jour()] = (S.j[jour()] || 0) + 1; S.enq[t.id] = Math.max(S.enq[t.id] || 0, un, 1); sauve();
  aff(`<div class="case"><div class="w"><h1>Affaire résolue</h1><p>${esc(E.fin)}</p></div></div><div class="w"><p class="score">${un}/${E.et.length}</p><h2 class="colle">du premier coup</h2><div class="row"><a class="btn pri" href="#entrainement-${t.id}">S’entraîner</a><a class="btn" href="#ile-${t.id}">Retour à l’île</a></div></div>`, "accueil", t.c); };
 const vue = () => {
  const e0 = E.et[i]; let premier = true;
  aff(`<div class="case"><div class="w"><h1>${esc(E.titre)}</h1>${i ? "" : `<p><strong>Ton rôle : ${esc(E.role.toLowerCase())}.</strong> ${esc(E.intro)}</p>`}</div></div><div class="w"><div class="meta"><span>Étape ${i + 1} sur ${E.et.length}</span><a href="#ile-${t.id}">Quitter</a></div><p class="recit">${esc(e0.s)}</p><p class="q">${esc(e0.q)}</p><div class="opts">${mel(e0.o.map((x, y) => [x, y])).map(([x, y]) => `<button data-k="${y}">${esc(x[0])}</button>`).join("")}</div><div id="co" aria-live="polite"></div></div>`, "accueil", t.c);
  $(".opts").onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; const o = e0.o[+b.dataset.k]; b.classList.add(o[1] ? "ok" : "no"); b.disabled = true;
   if (o[1]) { un += premier; $$(".opts button").forEach((x) => (x.disabled = true)); }
   premier = false; $("#co").innerHTML = `<div class="exp ${o[1] ? "o" : "n"}"><b>${o[1] ? "Ça marche" : "Impasse"}</b><p>${esc(o[2])}${o[1] ? "" : " Essaie autre chose."}</p></div>${o[1] ? `<button class="pri full" id="su">${i < E.et.length - 1 ? "Continuer" : "Conclure"}</button>` : ""}`; const n = $("#su"); if (n) { n.onclick = () => { i++; i < E.et.length ? vue() : fin(); }; n.focus({ preventScroll: true }); } $("#co").scrollIntoView({ block: "nearest" }); };
 };
 vue();
}
function labo(n) {
 if (!LABS[n]) return aff(`${tete("Les labos", "Rien à réciter : tu touches, ça bouge, tu comprends.")}<div class="w list esp">${Object.entries(LABS).map(([k, l]) => `<a href="#labo-${k}"><b>${esc(l.nom)}</b>${esc(TH[l.theme].nom)}</a>`).join("")}</div>`, "labo");
 const l = LABS[n], t = TH[l.theme]; aff(`${tete(esc(l.nom), esc(l.txt), '<a href="#labo">← Labos</a>')}<div class="w"><div class="lab"></div><a class="btn full" href="#ile-${t.id}">Voir l’île : ${esc(t.nom)}</a></div>`, "labo", t.c); l.monter($(".lab"));
}

// ---------- examen blanc : autant de questions pour chaque partie du cours ----------
function examen() {
 const T = [["Court", "3 questions ouvertes, une par partie. 12 minutes."], ["Comme l’ancien examen", "9 questions ouvertes courtes, trois par partie. 40 minutes."], ["Mixte", "12 questions : ouvertes, calculs ou commandes, QCM. 40 minutes."]];
 aff(`${tete("Examen blanc", "Tu écris tes réponses, puis tu te corriges avec un modèle. Sans notes ni calculatrice, comme le jour J.")}<div class="w">${S.br ? '<h2>En cours</h2><button class="pri full" id="rep0">Reprendre ma copie</button>' : ""}<h2>Quel format ?</h2><div class="list">${T.map(([a, b], i) => `<button class="choix" data-f="${i}"><b>${a}</b>${b}</button>`).join("")}</div><label class="tog"><input type="checkbox" id="vus">Seulement les îles déjà vues</label><p class="mut">Le format de ton examen n’est pas connu. Ces questions sont inventées dans le style d’un ancien examen : définir, expliquer, comparer, citer des outils.</p>${S.ex.length ? `<h2>Tes notes</h2><div class="list">${S.ex.slice(-8).reverse().map((x) => `<div><b>${esc(x[1])}/20</b>${esc(new Date(x[0] + "T12:00").toLocaleDateString("fr-BE", { day: "numeric", month: "long" }))}${x[2] ? " · " + esc(x[2]) : ""}</div>`).join("")}</div>` : ""}</div>`, "examen");
 const cree = (f) => {
  const V = $("#vus").checked, src = V ? TOUT.filter((q) => S.vu.includes(q.th.id)) : TOUT, L = [];
  const prend = (g, ty, n) => { const l = choisir(src.filter((q) => q.th.gr === g && ty.includes(q.t) && !L.includes(q)), 99), a = []; l.forEach((q) => { if (a.length < n && !a.some((x) => x.th === q.th)) a.push(q); }); l.forEach((q) => { if (a.length < n && !a.includes(q)) a.push(q); }); L.push(...a); };
  [0, 1, 2].forEach((g) => { if (f === 0) prend(g, ["expl"], 1); if (f === 1) prend(g, ["expl"], 3); if (f === 2) { prend(g, ["expl"], 2); prend(g, ["num", "cmd"], 1); prend(g, ["qcm"], 1); } });
  if (!L.length) return; S.br = { f, i: 0, t: 0, l: L.map((q) => { const o = { k: q.k, r: "" }; if (q.g) { const c = tirer(q); o.g = { q: c.q, u: c.u, bon: c.bon, aide: c.aide, pas: c.pas, v: c.v }; } if (q.t === "qcm") o.o = mel(q.o.map((_, i) => i)); return o; }) }; sauve(); ecrire();
 };
 $$("[data-f]").forEach((b) => (b.onclick = () => cree(+b.dataset.f))); if ($("#rep0")) $("#rep0").onclick = () => ecrire();
}
const deBr = (o) => { const q = CLE[o.k]; return !q ? null : o.g ? { ...q, ...o.g } : q; };
// La réponse juste d'un calcul sauvegardé se vérifie en relisant la réponse attendue
function verifNum(q, r) {
 const g = q.g, v = q.v; if (g === "nat64") { const m = r.toLowerCase().replace(/\s/g, "").match(/([0-9a-f]{1,4}):([0-9a-f]{1,4})$/); return !!m && parseInt(m[1], 16) === v[0] && parseInt(m[2], 16) === v[1]; }
 return ({ remenc: () => CALC.remenc(v), remdec: () => CALC.remdec(v), rloc: () => CALC.rloc(v >> 10, v & 1023), dbm: () => CALC.dbm([0, v, ""]), dispo: () => CALC.dispo([0, v]), inserts: () => CALC.inserts(v / 1440, 1), duty: () => CALC.duty(36, v / 1000), rlocdec: () => CALC.rlocdec(v, 1, 1) }[g] || (() => ({ ok: (t) => { const x = parseFloat(t.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".")); return Math.abs(x - v) <= v * .055; } })))().ok(r);
}
function ecrire() {
 const B = S.br, o = B && B.l[B.i], q = o && deBr(o); if (!q) { delete S.br; sauve(); return examen(); }
 const n = B.l.length, max = [12, 40, 40][B.f];
 aff(`<div class="w"><div class="meta"><span>Question ${B.i + 1} sur ${n} · partie ${q.th.gr + 1}</span><span id="ho"></span></div><div class="bar"><i style="width:${100 * B.i / n}%"></i></div><p class="q">${esc(q.q)}</p>${extrait(q)}<div class="z">${q.t === "expl" ? '<textarea id="rep" class="grand" aria-label="Ta réponse"></textarea>' : q.t === "qcm" ? `<div class="opts">${o.o.map((x) => `<button data-i="${x}" aria-pressed="${o.r === String(x)}">${esc(q.o[x])}</button>`).join("")}</div>` : champ(q)}</div><div class="row">${B.i ? '<button id="av">Précédente</button>' : ""}<button class="pri" id="ap">${B.i < n - 1 ? "Suivante" : "Rendre ma copie"}</button></div><p class="mut">Ta copie est enregistrée au fur et à mesure.</p></div>`, "examen");
 const a = $("#rep"); if (a) { a.value = o.r; a.oninput = () => { o.r = a.value; sauve(); }; }
 $$(".opts button").forEach((b) => (b.onclick = () => { o.r = b.dataset.i; $$(".opts button").forEach((x) => x.setAttribute("aria-pressed", x === b)); sauve(); }));
 const ti = () => { $("#ho").textContent = `${Math.floor(B.t / 60)} min sur ${max}`; }; ti(); const h = setInterval(() => { if (document.hidden) return; B.t++; if (B.t % 10 === 0) sauve(); ti(); }, 1000); stop = () => { clearInterval(h); sauve(); };
 if (B.i) $("#av").onclick = () => { B.i--; ecrire(); }; $("#ap").onclick = () => { if (B.i < n - 1) { B.i++; ecrire(); } else corrige(0, 0, 0); };
}
function corrige(n, pts, tot) {
 const B = S.br; if (n >= B.l.length) { const x = tot ? Math.round(pts / tot * 40) / 2 : 0, nom = ["court", "ouvert", "mixte"][B.f]; S.ex.push([jour(), String(x).replace(".", ","), nom]); delete S.br; sauve();
  return aff(`<div class="w"><p class="score">${String(x).replace(".", ",")}/20</p><h2 class="colle">${x >= 16 ? "Le signal est clair" : x >= 12 ? "Solide, encore quelques îles à revoir" : "On sait maintenant quoi retravailler"}</h2><p>Pour les questions ouvertes, c’est ta propre correction : elle vaut ce que valent tes coches.</p><div class="row"><a class="btn pri" href="#carnet">Voir mes points faibles</a><a class="btn" href="#accueil">La carte</a></div></div>`, "examen"); }
 const o = B.l[n], q = deBr(o), P = q.t === "expl" ? 2 : 1, suite = (x) => { note(CLE[o.k], x >= .6); corrige(n + 1, pts + x * P, tot + P); };
 aff(`<div class="w"><div class="meta"><span>Correction ${n + 1} sur ${B.l.length} · ${esc(q.th.nom)}</span></div><p class="q">${esc(q.q)}</p>${extrait(q)}<div id="co"></div></div>`, "examen");
 if (q.t === "expl") return corriger($("#co"), q, o.r, suite);
 const ok = !!o.r && (q.t === "qcm" ? o.r === "0" : q.t === "num" ? verifNum(q, o.r) : juste(q, o.r)), dit = !o.r ? "Pas de réponse" : q.t === "qcm" ? esc(q.o[+o.r]) : brut(o.r);
 $("#co").innerHTML = `<div class="exp"><b>Ta réponse</b><p>${dit}</p></div><div class="exp ${ok ? "o" : "n"}"><b>${ok ? "Juste" : "Faux"}</b>${q.t === "num" ? `<p>Réponse : <strong>${brut(q.bon)}</strong></p>${etapes(q)}` : `<p>${esc(solution(q))}</p>`}</div><button class="pri full">Continuer</button>`; $("#co button").onclick = () => suite(ok ? 1 : 0);
}

// ---------- carnet ----------
function charger(txt) {
 const t = txt.trim(); if (t.startsWith("AM1.")) { const p = lirePlan(t); if (!p) return null; S.perso = p; sauve(); return "Planning chargé."; }
 let x = null; try { x = bon(JSON.parse(decodeURIComponent(escape(atob(t))))); } catch (e) { x = null; } if (!x) return null; S = x; sauve(); return "Progression chargée.";
}
function carnet(msg) {
 const f = faibles(), pl = PLAN(), dt = (d) => new Date(d + "T12:00").toLocaleDateString("fr-BE", { weekday: "short", day: "numeric", month: "short" });
 aff(`${tete("Ton carnet", "Ce qui coince encore, et les pièges à relire avant d’entrer dans la salle.")}<div class="w"><h2>Points faibles</h2>${f.length ? `<button class="pri full" id="tr">Retravailler ${Math.min(f.length, 15)} question${s(f.length)}</button><div class="list esp">${f.slice(0, 15).map((q) => `<div><b>${esc(q.q)}</b>${esc(q.th.nom)} · ratée ${S.b[q.k].e} fois</div>`).join("")}</div>` : `<p>Rien pour l’instant. Les questions ratées arriveront ici.</p>`}
 <h2>Les 14 pièges</h2><div class="list">${DATA.map((t) => `<a href="#ile-${t.id}"><b>${t.n}. ${esc(t.nom)}</b>${esc(t.piege)}</a>`).join("")}</div>
 <h2>Mon examen</h2><label class="saisie">Date de l’examen<input type="date" id="dx" value="${EXAM() || ""}"></label>${Object.keys(pl).length ? `<details><summary>Voir mon planning</summary><ul class="pts">${Object.keys(pl).sort().map((d) => `<li>${dt(d)} : ${pl[d].map((x) => (DATA[x - 1] ? `${x}. ${esc(DATA[x - 1].nom)}` : MOT[x][0])).join(", ") || "repos"}</li>`).join("")}</ul></details>` : ""}
 <h2>Mon code</h2><p>Ta progression reste dans ce navigateur. Pour la passer sur un autre appareil, copie ce code et colle-le là-bas. Un code de planning se colle ici aussi.</p><textarea id="code" aria-label="Code de progression" spellcheck="false"></textarea><div class="row"><button id="cp">Copier</button><button id="vd">Vider la case</button><button class="pri" id="im">Charger le code collé</button></div><p id="ms" aria-live="polite" class="sst">${msg || ""}</p><button id="rz">Tout effacer</button></div>`, "carnet");
 if ($("#tr")) $("#tr").onclick = () => serieQ(f.slice(0, 15), "Points faibles", "carnet", "carnet");
 const c = $("#code"), m = $("#ms"); c.value = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
 $("#dx").onchange = (e) => { S.perso = { ...(S.perso || {}), exam: e.target.value || null }; sauve(); m.textContent = "Date enregistrée."; };
 $("#vd").onclick = () => { c.value = ""; c.focus(); };
 $("#cp").onclick = async () => { try { await navigator.clipboard.writeText(c.value); m.textContent = "Code copié."; } catch (e) { c.select(); m.textContent = "Sélectionné : copie-le à la main."; } };
 $("#im").onclick = () => { const r = charger(c.value); if (!r) return (m.textContent = "Ce code n’est pas valide. Rien n’a changé."); carnet(r); $("#ms").scrollIntoView({ block: "center" }); };
 let sur = false; $("#rz").onclick = (e) => { if (!sur) { sur = true; e.target.textContent = "Toucher encore pour tout effacer"; return; } S = { ...neuf(), perso: S.perso }; sauve(); carnet("Progression effacée, dates gardées."); };
}
function route() {
 const h = decodeURIComponent(location.hash.slice(1)) || "accueil", i = h.indexOf("-"), a = i < 0 ? h : h.slice(0, i), b = i < 0 ? "" : h.slice(i + 1), t = TH[b];
 if (a === "ile" && t) return fiche(t); if (a === "enquete" && t) return enquete(t);
 if (a === "entrainement" && t) return serieQ(choisir(t.q, 10), "Entraînement", "ile-" + t.id, "accueil", t.c);
 if (a === "cartes" && t) return serieQ(mel(t.q.filter((q) => q.t === "carte")), "Cartes", "ile-" + t.id, "accueil", t.c);
 if (a === "revoir") return serieQ(choisir(arevoir(), 15), "À revoir", "accueil", "accueil");
 if (a === "plan") { const r = charger(b); location.replace("#accueil"); return r; }
 if (a === "defi") return defi(); if (a === "labo") return labo(b); if (a === "examen") return examen(); if (a === "carnet") return carnet(); accueil();
}
addEventListener("hashchange", route); route();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
}
