// Petits labos à manipuler. Chaque labo : nom, theme, consigne, monter(element).
const LABS = {};

LABS.broker = { nom: "Le bureau de poste", theme: "mqtt", txt: "Publie, coupe des câbles, regarde ce que le broker garde dans ses casiers.",
 monter(r) {
  let f = "ile/+/temp", t = "ile/nord/temp", retain = false, abo = true, capteur = true, temp = 18; const cas = {}; let jrn = [];
  const F = ["ile/+/temp", "ile/nord/#", "ile/#"], T = ["ile/nord/temp", "ile/sud/temp", "ile/nord/etat"];
  const note = (x, c = "") => { jrn.unshift([x, c]); jrn = jrn.slice(0, 7); };
  const recevoir = (tp, m, pourquoi) => { if (abo && filtre(f, tp)) note(`Le tableau de bord reçoit ${tp} = ${m || "(vide)"}${pourquoi}`, "good"); };
  const publier = (tp, m, ret, qui) => { note(`${qui} publie ${tp} = ${m || "(vide)"}${ret ? ", RETAIN = 1" : ""}`); if (ret) { if (m) cas[tp] = m; else delete cas[tp]; } if (abo && filtre(f, tp)) recevoir(tp, m, ""); else note(abo ? "Le filtre ne correspond pas : rien n’arrive." : "Le tableau de bord est hors ligne : raté.", "bad"); };
  const abonner = () => { note(`Le tableau de bord s’abonne à ${f}`); Object.entries(cas).forEach(([k, m]) => recevoir(k, m, " (message retenu)")); };
  const d = () => {
   const ch = (l, v, n) => `<div class="chips">${l.map((x) => `<button data-${n}="${x}" aria-pressed="${x === v}">${x}</button>`).join("")}</div>`;
   r.innerHTML = `<h3>Tableau de bord</h3>${ch(F, f, "f")}<label class="tog"><input type="checkbox" data-abo ${abo ? "checked" : ""}>Connecté</label>
   <h3>Publier</h3>${ch(T, t, "t")}<label class="tog"><input type="checkbox" data-ret ${retain ? "checked" : ""}>RETAIN = 1</label><div class="row"><button class="pri" data-a="pub">Publier</button><button data-a="vide">Publier vide</button></div>
   <h3>Capteur de l’île nord</h3><p class="mut">Son testament : ile/nord/etat = hors ligne, avec RETAIN.</p><div class="row">${capteur ? '<button data-a="coupe">Arracher le câble</button><button data-a="propre">Déconnexion propre</button>' : '<button data-a="retour">Reconnecter</button>'}</div>
   <h3>Casiers du broker (messages retenus)</h3><p class="out">${Object.entries(cas).map(([k, m]) => `${k} = ${m}`).join("<br>") || "Vides"}</p><h3>Journal</h3><div class="jrn" aria-live="polite">${jrn.map(([x, c]) => `<p class="${c}">${x}</p>`).join("") || "<p>Rien pour l’instant.</p>"}</div>`;
  };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const a = b.dataset;
   if (a.f) { f = a.f; if (abo) abonner(); } else if (a.t) t = a.t;
   else if (a.a === "pub") publier(t, t.endsWith("etat") ? "en ligne" : `${++temp} °C`, retain, "Le capteur"); else if (a.a === "vide") { publier(t, "", retain, "Quelqu’un"); }
   else if (a.a === "coupe") { capteur = false; note("Coupure ! Le keepalive expire, le broker ouvre le testament."); publier("ile/nord/etat", "hors ligne", true, "Le broker"); }
   else if (a.a === "propre") { capteur = false; note("DISCONNECT reçu : le testament est jeté, rien n’est publié."); }
   else if (a.a === "retour") { capteur = true; publier("ile/nord/etat", "en ligne", true, "Le capteur"); } d(); };
  r.onchange = (e) => { const a = e.target.dataset; if ("ret" in a) retain = e.target.checked; if ("abo" in a) { abo = e.target.checked; abo ? abonner() : note("Le tableau de bord se déconnecte."); } d(); }; d();
 } };

LABS.qos = { nom: "La barque qui coule", theme: "qos", txt: "Choisis une QoS, fais couler un message, puis avance pas à pas.",
 monter(r) {
  let q = 0, p = "rien", i = 1;
  const P = ["→ PUBLISH", "→ PUBLISH … perdu en mer", "→ PUBLISH, DUP = 1"];
  const S = { "0rien": [[P[0]], ["Livré 1 fois. Personne n’a accusé réception.", "good"]], "0pub": [[P[1], "bad"], ["Livré 0 fois. L’émetteur ne le saura jamais.", "bad"]], "0ack": [[P[0]], ["Pas d’accusé en QoS 0 : rien à perdre. Livré 1 fois.", "good"]],
   "1rien": [[P[0]], ["← PUBACK"], ["Livré 1 fois.", "good"]], "1pub": [[P[1], "bad"], ["Pas de PUBACK : l’émetteur renvoie."], [P[2]], ["← PUBACK"], ["Livré 1 fois.", "good"]],
   "1ack": [[P[0]], ["L’application traite le message."], ["← PUBACK … perdu en mer", "bad"], ["L’émetteur croit au naufrage et renvoie."], [P[2]], ["L’application le traite encore."], ["← PUBACK"], ["Livré 2 fois : un doublon.", "bad"]],
   "2rien": [[P[0]], ["← PUBREC : reçu"], ["→ PUBREL : tu peux le traiter"], ["← PUBCOMP : terminé"], ["Livré exactement 1 fois.", "good"]], "2pub": [[P[1], "bad"], ["Pas de PUBREC : l’émetteur renvoie."], [P[2]], ["← PUBREC"], ["→ PUBREL"], ["← PUBCOMP"], ["Livré exactement 1 fois.", "good"]],
   "2ack": [[P[0]], ["← PUBREC … perdu en mer", "bad"], ["L’émetteur renvoie le même numéro de message."], [P[2]], ["Le récepteur reconnaît le numéro : il ne le compte pas deux fois."], ["← PUBREC"], ["→ PUBREL"], ["← PUBCOMP"], ["Livré exactement 1 fois.", "good"]] };
  const d = () => { const l = S[q + p]; r.innerHTML = `<div class="chips">${[0, 1, 2].map((x) => `<button data-q="${x}" aria-pressed="${x === q}">QoS ${x}</button>`).join("")}</div><div class="chips">${[["rien", "Mer calme"], ["pub", "Perdre le message"], ["ack", "Perdre l’accusé"]].map(([k, n]) => `<button data-p="${k}" aria-pressed="${k === p}">${n}</button>`).join("")}</div><p class="mut">→ de l’émetteur vers le récepteur, ← dans l’autre sens.</p><div class="jrn" aria-live="polite">${l.slice(0, i).map(([x, c]) => `<p class="${c || ""}">${x}</p>`).join("")}</div><div class="row">${i < l.length ? '<button class="pri" data-n>Étape suivante</button>' : ""}<button data-z>Recommencer</button></div>`; };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const a = b.dataset; if (a.q) { q = +a.q; i = 1; } else if (a.p) { p = a.p; i = 1; } else if ("n" in a) i++; else i = 1; d(); }; d();
 } };

// Durée d’une trame LoRa (préambule de 8 symboles, en-tête explicite, CRC)
const dureeTrame = (sf, bw, cr, n) => { const ts = 2 ** sf / bw, de = ts > 16 ? 1 : 0; return (12.25 + 8 + Math.max(Math.ceil((8 * n - 4 * sf + 44) / (4 * (sf - 2 * de))) * cr, 0)) * ts; };
LABS.radio = { nom: "Régler la radio", theme: "lora", txt: "Bouge un seul réglage à la fois, et regarde qui paie : la portée, le débit ou le nombre de messages.",
 monter(r) {
  r.innerHTML = `<label>Spreading Factor : <b id="r-s"></b><input type="range" id="r-sf" min="7" max="12" value="7"></label><label>Bande passante : <b id="r-b"></b><input type="range" id="r-bw" min="0" max="2" value="0"></label><label>Coding Rate : <b id="r-c"></b><input type="range" id="r-cr" min="5" max="8" value="5"></label><label>Contenu : <b id="r-n"></b><input type="range" id="r-pl" min="1" max="50" value="10"></label><div class="chiffres" aria-live="polite"></div><div class="barres"></div><p class="out"></p>`;
  const g = (i) => r.querySelector("#" + i), fr = (x) => x.toLocaleString("fr-BE", { maximumFractionDigits: x < 10 ? 2 : 0 });
  const d = () => { const sf = +g("r-sf").value, bw = [125, 250, 500][+g("r-bw").value], cr = +g("r-cr").value, n = +g("r-pl").value, ts = 2 ** sf / bw, t = dureeTrame(sf, bw, cr, n), db = sf * bw * 1000 / 2 ** sf * 4 / cr, h = Math.floor(36000 / t);
   g("r-s").textContent = "SF" + sf; g("r-b").textContent = bw + " kHz"; g("r-c").textContent = "4/" + cr; g("r-n").textContent = `${n} octet${n > 1 ? "s" : ""}`;
   r.querySelector(".chiffres").innerHTML = [[fr(ts) + " ms", "un symbole"], [fr(db) + " bit/s", "débit"], [fr(t) + " ms", "une trame"], [fr(h), "trames par heure à 1 %"]].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join("");
   const po = (sf - 7 + (2 - Math.log2(bw / 125))) / 7 * 100, b = (n, v) => `<p>${n}</p><div class="bar"><i style="width:${Math.max(3, Math.min(100, v))}%"></i></div>`;
   r.querySelector(".barres").innerHTML = b("Portée (indicatif)", po) + b("Débit", Math.log(db / 180) / Math.log(22000 / 180) * 100) + b("Messages possibles", Math.log(h + 1) / Math.log(6000) * 100);
   r.querySelector(".out").textContent = sf >= 11 ? "Tu parles très lentement : on t’entend de loin, mais rarement." : sf === 7 ? "Tu parles vite : beaucoup de messages, portée plus courte." : "Un compromis. Prends toujours le plus petit SF qui passe."; };
  r.oninput = d; d();
 } };

LABS.maille = { nom: "Le récif qui se répare", theme: "thread", txt: "Touche un nœud pour l’éteindre ou le rallumer. Le capteur cherche toujours un chemin vers la frontière.",
 monter(r) {
  const N = { F: ["Frontière", 60, 60], A: ["A", 190, 60], B: ["B", 130, 170], C: ["C", 300, 150], D: ["D", 220, 270], S: ["Capteur", 330, 290] }, L = ["FA", "FB", "AB", "AC", "BD", "CD", "CS", "DS"]; let off = new Set(), leader = "A", msg = "";
  const vois = (x) => L.filter((l) => l.includes(x)).map((l) => l.replace(x, "")).filter((v) => !off.has(v)), routeurs = ["F", "A", "B", "C", "D"];
  const calc = () => { const parts = [], vu = new Set(); routeurs.filter((x) => !off.has(x)).forEach((x) => { if (vu.has(x)) return; const p = [x]; vu.add(x); for (let i = 0; i < p.length; i++) vois(p[i]).forEach((v) => { if (v !== "S" && !vu.has(v)) { vu.add(v); p.push(v); } }); parts.push(p); });
   const chefs = parts.map((p) => p.includes(leader) ? leader : p.includes("A") ? "A" : p[0]); let ch = null; const f = [["S"]], v = new Set(["S"]); while (f.length && !ch) { const c = f.shift(), x = c[c.length - 1]; if (x === "F") { ch = c; break; } vois(x).forEach((y) => { if (!v.has(y)) { v.add(y); f.push([...c, y]); } }); } return { parts, chefs, ch }; };
  const d = () => { const { parts, chefs, ch } = calc(), sur = (l) => ch && ch.some((x, i) => i && (l === ch[i - 1] + x || l === x + ch[i - 1]));
   r.innerHTML = `<svg viewBox="0 0 390 350" role="group" aria-label="Carte du réseau Thread">${L.map((l) => { const [a, b] = l, k = off.has(a) || off.has(b); return `<line x1="${N[a][1]}" y1="${N[a][2]}" x2="${N[b][1]}" y2="${N[b][2]}" stroke="${sur(l) ? "var(--amb2)" : "var(--mut)"}" stroke-width="${sur(l) ? 8 : 3}" ${k ? 'opacity=".15"' : ""} ${l.includes("S") ? 'stroke-dasharray="7 7"' : ""}/>`; }).join("")}${Object.entries(N).map(([k, [n, x, y]]) => `<g data-k="${k}" ${k === "S" ? "" : `role="button" tabindex="0" aria-label="${k === "F" ? "Frontière" : "Routeur " + n}, ${off.has(k) ? "éteint" : "allumé"}" style="cursor:pointer"`}><circle cx="${x}" cy="${y}" r="29" fill="${off.has(k) ? "var(--line)" : k === "S" ? "#2f7d5b" : "#17607a"}" stroke="${chefs.includes(k) && !off.has(k) ? "var(--amb)" : "transparent"}" stroke-width="7"/><text x="${x}" y="${y + (n.length === 1 ? 9 : k === "F" ? -38 : 50)}" text-anchor="middle" font-weight="800" font-size="${n.length === 1 ? 25 : 17}" fill="${n.length === 1 ? (off.has(k) ? "var(--mut)" : "#fff") : "var(--ink)"}">${n}</text></g>`).join("")}</svg><p class="out" aria-live="polite">${ch ? `Chemin : ${ch.map((x) => N[x][0]).join(" → ")}. ${ch.length - 1} sauts.` : !vois("S").length ? "Le capteur n’a plus aucun parent : il est isolé." : off.has("F") ? "La frontière est éteinte : le capteur parle encore au maillage, mais plus à l’extérieur." : "Plus aucun chemin vers la frontière."}</p><p>${msg}${parts.length > 1 ? `${parts.length} partitions, donc ${parts.length} Leaders : ${chefs.map((c) => N[c][0]).join(" et ")}.` : parts.length ? `Leader (cercle jaune) : ${N[chefs[0]][0]}.` : "Tout est éteint."}</p><button data-z>Tout rallumer</button>`; };
  const tape = (e) => { if (e.target.closest("[data-z]")) { off = new Set(); leader = "A"; msg = ""; return d(); } const g = e.target.closest("[data-k]"); if (!g || g.dataset.k === "S") return; const k = g.dataset.k; msg = ""; off.has(k) ? off.delete(k) : off.add(k); if (off.has(leader)) { const c = calc().chefs[0]; if (c) { msg = `Le Leader ${N[leader][0]} est tombé, ${N[c][0]} est élu. `; leader = c; } } d(); };
  r.onclick = tape; r.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-k]")) { e.preventDefault(); const k = e.target.closest("[data-k]").dataset.k; tape(e); const n = r.querySelector(`[data-k="${k}"]`); if (n) n.focus(); } }; d();
 } };

LABS.espion = { nom: "L’espion du port", theme: "secu", txt: "Active les protections une par une et regarde ce que l’espion peut encore faire.",
 monter(r) {
  const s = { mdp: false, acl: false, tls: false, mtls: false }, N = { mdp: "Mots de passe (et anonymes refusés)", acl: "ACL", tls: "TLS côté serveur", mtls: "TLS mutuel" };
  const d = () => { const { mdp, acl, tls, mtls } = s, ent = mdp || mtls; const L = [
    ["Se connecter sans rien", !ent, ent ? "Il doit prouver qui il est." : tls ? "TLS chiffre, mais n’interdit l’entrée à personne." : "La porte est ouverte."],
    ["Écouter ce qui passe", !tls, tls ? "Tout est chiffré." : mdp ? "Il lit les messages et les mots de passe, en clair." : "Il lit tous les messages."],
    ["Se faire passer pour le broker", !tls, tls ? "Son certificat n’est pas signé par ta CA." : "Rien ne prouve l’identité du broker."],
    ["Réutiliser un mot de passe volé", !mtls, mtls ? "Il lui faut aussi la clé privée de l’appareil." : mdp ? "Un secret copié marche partout." : "Même pas besoin de mot de passe."],
    ["Tout lire depuis un appareil volé", !acl, acl ? "L’appareil n’a droit qu’à son propre topic." : "Une fois entré, il a accès à tout."]], n = L.filter((l) => l[1]).length;
   r.innerHTML = `${Object.keys(N).map((k) => `<label class="tog"><input type="checkbox" data-k="${k}" ${s[k] ? "checked" : ""}>${N[k]}</label>`).join("")}<div class="jrn" style="margin-top:14px" aria-live="polite">${L.map(([t, p, x]) => `<p class="${p ? "bad" : "good"}"><b>${p ? "Possible" : "Bloqué"} : ${t.toLowerCase()}</b><br>${x}</p>`).join("")}</div><p class="out">${n ? `Il reste ${n} attaque${n > 1 ? "s" : ""} possible${n > 1 ? "s" : ""}.` : mdp ? "Tout est bloqué." : "Tout est bloqué. Le certificat client remplace ici le mot de passe."}</p>`; };
  r.onchange = (e) => { const k = e.target.dataset.k; if (!k) return; s[k] = e.target.checked; if (k === "mtls" && s.mtls) s.tls = true; if (k === "tls" && !s.tls) s.mtls = false; d(); r.querySelector(`[data-k="${k}"]`).focus(); }; d();
 } };

LABS.taches = { nom: "Le phare et le capteur", theme: "rtos", txt: "La lampe doit changer d’état toutes les 250 ms. Trouve ce qui la fige.",
 monter(r) {
  let rtos = false, calcule = false, haut = true;
  const d = () => { let on = true, dernier = 0, gel = 0, max = 0; const A = [], B = [];
   for (let t = 0; t < 4000; t += 50) { const lit = (t >= 500 && t < 1700) || (t >= 2500 && t < 3700), fige = lit && (rtos ? calcule && !haut : true); if (!fige && t - dernier >= 250) { on = !on; dernier = t; } gel = fige ? gel + 50 : 0; max = Math.max(max, gel); A.push(on); B.push(!lit ? 0 : calcule ? 2 : rtos ? 0 : 1); }
   const seg = (v, o, n) => `<button data-${n}="${o}" aria-pressed="${v}">`;
   r.innerHTML = `<div class="chips">${seg(!rtos, 0, "m")}while(1)</button>${seg(rtos, 1, "m")}FreeRTOS</button></div><div class="chips">${seg(!calcule, 0, "c")}Le capteur attend</button>${seg(calcule, 1, "c")}Le capteur calcule</button></div>${rtos ? `<div class="chips">${seg(haut, 1, "h")}Lampe prioritaire</button>${seg(!haut, 0, "h")}Capteur prioritaire</button></div>` : ""}
   <p class="mut">Lampe, sur 4 secondes</p><div class="ligne">${A.map((x) => `<i class="${x ? "on" : ""}"></i>`).join("")}</div><p class="mut">Processeur</p><div class="ligne cpu">${B.map((x) => `<i class="${["", "att", "cal"][x]}"></i>`).join("")}</div><p class="leg"><i class="att"></i> attend sans rien faire <i class="cal"></i> calcule <i></i> libre</p><p class="out" aria-live="polite">${max ? `La lampe se fige ${max / 1000} s.`.replace(".", ",").replace(",,", ",") : "La lampe ne se fige jamais."}</p><p>${!rtos ? "Une seule file : tant que le capteur n’a pas fini, personne ne s’occupe de la lampe." : !calcule ? "La tâche du capteur est bloquée : le processeur est libre pour la lampe." : haut ? "La lampe interrompt le calcul un instant : c’est la préemption." : "Le calcul est prioritaire et ne rend jamais la main : FreeRTOS ne sauve pas de mauvaises priorités."}</p>`; };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const a = b.dataset; if (a.m) rtos = a.m === "1"; if (a.c) calcule = a.c === "1"; if (a.h) haut = a.h === "1"; d(); }; d();
 } };
if (typeof module !== "undefined") module.exports = { LABS, dureeTrame };
