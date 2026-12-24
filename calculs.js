// Calculs tirés au hasard, tous faisables sans calculatrice. Chaque fonction renvoie un énoncé, la réponse et la résolution étape par étape.
const CALC = {};
{
const alea = (n) => Math.floor(Math.random() * n), pris = (a) => a[alea(a.length)];
const nb = (x) => String(+x.toPrecision(6)).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))(?<!,\d*)/g, " ");
const hx = (n, l = 2) => n.toString(16).toUpperCase().padStart(l, "0");
// Lecture d'un nombre tapé à la main : « 36 000 », « 8,76 h », « 192 millions »
const lire = (s) => { const m = String(s).toLowerCase().replace(/[\s\u00a0\u202f]/g, "").replace(",", ".").match(/^[≈~=]*([-−]?\d*\.?\d+)(million|m(?![a-z])|k(?![a-z])|mille)?/); return m ? parseFloat(m[1].replace("−", "-")) * ({ million: 1e6, m: 1e6, k: 1e3, mille: 1e3 }[m[2]] || 1) : NaN; };
const proche = (v, tol) => (s) => Math.abs(lire(s) - v) <= Math.abs(v) * tol + 1e-9;
const hexa = (v) => (s) => { const h = String(s).toUpperCase().replace(/0X/g, "").replace(/[\sH]/g, ""); return /^[0-9A-F]+$/.test(h) && parseInt(h, 16) === v; };

CALC.remenc = (n = 130 + alea(15870)) => { const r = n % 128, d = Math.floor(n / 128); return {
 q: `Encode une Remaining Length de ${nb(n)}, en hexadécimal.`, u: "deux octets, par exemple AC 02", bon: `${hx(r + 128)} ${hx(d)}`, ok: hexa((r + 128) * 256 + d), v: n,
 aide: "Divise par 128. Le reste donne le premier octet, avec 128 en plus pour dire « il y a une suite ».",
 pas: [`${nb(n)} = ${d} × 128 + ${r}`, `Premier octet : ${r} + 128 = ${r + 128} = ${hx(r + 128)}`, `Second octet : ${d} = ${hx(d)}`] }; };
CALC.remdec = (n = 130 + alea(15870)) => { const r = n % 128, d = Math.floor(n / 128); return {
 q: `Décode cette Remaining Length : ${hx(r + 128)} ${hx(d)}`, u: "en octets", bon: nb(n), ok: proche(n, 0), v: n,
 aide: "Enlève 128 au premier octet. Le second octet compte pour 128 chacun.",
 pas: [`${hx(r + 128)} = ${r + 128}, moins 128 : ${r}`, `${hx(d)} = ${d}, et ${d} × 128 = ${nb(d * 128)}`, `${r} + ${nb(d * 128)} = ${nb(n)}`] }; };
CALC.symbole = (sf = 7 + alea(6), bw = pris([125, 125, 250, 500])) => { const c = 2 ** sf, t = c / bw; return {
 q: `Combien de temps dure un symbole LoRa en SF${sf}, avec une bande de ${bw} kHz ?`, u: "en ms, arrondi accepté", bon: `${nb(t)} ms`, ok: proche(t, .04), v: t,
 aide: "Durée = 2^SF / BW. Avec BW en kHz, le résultat est en millisecondes.", pas: [`2^${sf} = ${nb(c)} chips`, `${nb(c)} / ${bw} = ${nb(t)} ms`] }; };
CALC.debit = (sf = 7 + alea(4), cr = pris([5, 8])) => { const s = 125000 / 2 ** sf, d = s * sf * 4 / cr; return {
 q: `Quel est le débit LoRa en SF${sf}, bande de 125 kHz, CR 4/${cr} ?`, u: "en bit/s, arrondi à 5 % près", bon: `environ ${nb(Math.round(d))} bit/s`, ok: proche(d, .055), v: d,
 aide: "Débit = SF × (BW / 2^SF) × CR. Commence par le nombre de symboles par seconde.",
 pas: [`Symboles par seconde : 125 000 / ${2 ** sf} ≈ ${nb(Math.round(s))}`, `Bits par seconde : × ${sf} ≈ ${nb(Math.round(s * sf))}`, cr === 5 ? `CR 4/5, donc × 0,8 ≈ ${nb(Math.round(d))}` : `CR 4/8, donc la moitié ≈ ${nb(Math.round(d))}`] }; };
CALC.duty = (t = pris([20, 36, 40, 50, 60, 72, 90, 100, 120, 180, 200, 360]), d = pris([1, 1, 1, .1, 10])) => { const s = 36 * d, n = Math.round(s * 1000 / t); return {
 q: `Une trame dure ${t} ms et le duty cycle est de ${nb(d)} %. Combien de trames par heure au maximum ?`, u: "nombre de trames", bon: nb(n), ok: proche(n, .005), v: n,
 aide: "Une heure fait 3 600 secondes. Prends-en le pourcentage autorisé, puis divise par la durée d'une trame.",
 pas: [`${nb(d)} % de 3 600 s = ${nb(s)} s = ${nb(s * 1000)} ms`, `${nb(s * 1000)} / ${t} = ${nb(n)} trames`] }; };
const DB = [[3, 2, "0 + 3 : 1 × 2"], [6, 4, "3 + 3 : 1 × 2 × 2"], [7, 5, "10 − 3 : 10 / 2"], [10, 10, "0 + 10 : 1 × 10"], [13, 20, "10 + 3 : 10 × 2"], [14, 25, "20 − 3 − 3 : 100 / 2 / 2"], [16, 40, "10 + 3 + 3 : 10 × 2 × 2"], [17, 50, "20 − 3 : 100 / 2"], [20, 100, "10 + 10 : 10 × 10"], [23, 200, "20 + 3 : 100 × 2"], [27, 500, "30 − 3 : 1 000 / 2"], [-3, .5, "0 − 3 : 1 / 2"], [-10, .1, "0 − 10 : 1 / 10"], [-20, .01, "0 − 10 − 10 : 1 / 10 / 10"]];
CALC.dbm = (l = pris(DB)) => ({
 q: `Combien de milliwatts font ${l[0] < 0 ? "−" + -l[0] : l[0]} dBm ?`, u: "en mW, arrondi accepté", bon: `${nb(l[1])} mW`, ok: proche(l[1], .05), v: l[1],
 aide: "Pars de 0 dBm = 1 mW. +10 : multiplie par 10. +3 : multiplie par 2. En moins, on divise.", pas: ["0 dBm = 1 mW", `${l[2]} = ${nb(l[1])} mW`] });
CALC.dispo = (l = pris([[98, 175.2], [99, 87.6], [99.5, 43.8], [99.8, 17.52], [99.9, 8.76], [99.95, 4.38], [99.99, .876]])) => { const m = l[1] < 1, v = m ? l[1] * 60 : l[1], p = +(100 - l[0]).toFixed(4); return {
 q: `Un service promet ${nb(l[0])} % de disponibilité. Combien ${m ? "de minutes" : "d'heures"} d'arrêt par an au maximum ?`, u: (m ? "en minutes" : "en heures") + ", arrondi accepté", bon: `${nb(v)} ${m ? "min" : "h"}`, ok: proche(v, .03), v,
 aide: "Une année fait 8 760 heures. 1 % = 87,6 h. Déplace la virgule, puis multiplie ou divise.", pas: [`Arrêt autorisé : 100 − ${nb(l[0])} = ${nb(p)} %`, `${nb(p)} % de 8 760 h = ${nb(l[1])} h`, ...(m ? [`${nb(l[1])} × 60 = ${nb(v)} min`] : [])] }; };
CALC.inserts = (n = pris([1000, 5000, 10000, 200000, 2000000]), m = pris([1, 5, 10, 15, 30])) => { const j = 1440 / m, v = n * j; return {
 q: `${nb(n)} capteurs envoient une mesure toutes les ${m === 1 ? "" : m + " "}minutes. Combien d'insertions par jour ?`, u: "tu peux écrire « 192 millions »", bon: nb(v), ok: proche(v, .001), v,
 aide: "Compte d'abord les mesures d'un seul capteur en 24 heures.", pas: [`${m === 1 ? "60" : `60 / ${m} = ${60 / m}`} mesures par heure`, `${60 / m} × 24 = ${nb(j)} par jour et par capteur`, `${nb(j)} × ${nb(n)} = ${nb(v)}`] }; };
CALC.rloc = (r = 1 + alea(30), c = alea(8)) => { const v = r * 1024 + c; return {
 q: c ? `Quel est le RLOC16 de l'enfant numéro ${c} du routeur ${r} ?` : `Quel est le RLOC16 du routeur ${r} lui-même ?`, u: "en hexadécimal, par exemple 0x0401", bon: "0x" + hx(v, 4), ok: hexa(v), v,
 aide: "Le routeur 1 vaut 0x0400, le routeur 2 vaut 0x0800. Ajoute ensuite le numéro de l'enfant.", pas: [`Routeur ${r} : ${r} × 4 = ${r * 4}, soit ${hx(r * 4)} en hexadécimal → 0x${hx(r * 4)}00`, c ? `Enfant ${c} : on ajoute ${c} → 0x${hx(v, 4)}` : "Un routeur a un Child ID de 0 : rien à ajouter"] }; };
CALC.rlocdec = (r = 1 + alea(30), c = 1 + alea(8), qui = alea(2)) => { const v = r * 1024 + c; return {
 q: `Un nœud a le RLOC16 0x${hx(v, 4)}. Quel est ${qui ? "le numéro de son routeur (Router ID)" : "son Child ID"} ?`, u: "un nombre", bon: String(qui ? r : c), ok: proche(qui ? r : c, 0), v: qui ? r : c,
 aide: "Les deux premiers chiffres donnent le routeur (divise par 4), les deux derniers l'enfant.", pas: [`0x${hx(v, 4)} = 0x${hx(r * 4)}00 + ${c}`, `0x${hx(r * 4)} = ${r * 4}, et ${r * 4} / 4 = ${r} : routeur ${r}`, `Child ID : ${c}`] }; };
CALC.nat64 = (o = pris([[8, 8, 8, 8], [1, 1, 1, 1], [10, 0, 0, 5], [192, 168, 1, 10], [192, 168, 0, 20], [172, 16, 0, 1], [9, 9, 9, 9], [10, 1, 2, 16]])) => { const a = o[0] * 256 + o[1], b = o[2] * 256 + o[3], f = (x) => x.toString(16); return {
 q: `Écris ${o.join(".")} en adresse NAT64, avec le préfixe 64:ff9b::/96.`, u: "64:ff9b::xxxx:xxxx", bon: `64:ff9b::${f(a)}:${f(b)}`, v: [a, b],
 ok: (s) => { const m = String(s).toLowerCase().replace(/\s/g, "").match(/^(?:0*64:ff9b::)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/); return !!m && parseInt(m[1], 16) === a && parseInt(m[2], 16) === b; },
 aide: "Convertis chaque nombre en deux chiffres hexadécimaux, puis groupe-les par deux nombres.", pas: [`${o.map((x) => `${x} = ${hx(x).toLowerCase()}`).join(", ")}`, `Groupes : ${hx(a, 4).toLowerCase()} et ${hx(b, 4).toLowerCase()}`, `64:ff9b::${f(a)}:${f(b)} (les zéros de gauche peuvent disparaître)`] }; };
}
// Règle des jokers MQTT, utilisée par une question et par un labo
const filtre = (f, t) => { const F = f.split("/"), T = t.split("/"); for (let i = 0; i < F.length; i++) { if (F[i] === "#") return true; if (i >= T.length) return false; if (F[i] !== "+" && F[i] !== T[i]) return false; } return F.length === T.length; };
CALC.wild = () => {
 const mel = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
 const T = ["maison", "maison/salon", "maison/salon/temp", "maison/cuisine/temp", "maison/salon/lampe", "maison/rdc/salon/temp", "jardin/serre/temp", "jardin/salon/temp", "Maison/salon/temp"], f = mel(["maison/+/temp", "maison/#", "+/salon/temp", "maison/salon/+", "maison/salon/#", "+/+/temp"])[0];
 const oui = mel(T.filter((t) => filtre(f, t))).slice(0, 4), non = mel(T.filter((t) => !filtre(f, t))).slice(0, 6 - oui.length);
 return { q: `Abonnement : \`${f}\`. Quels topics reçoit-il ?`, o: mel([...oui.map((t) => [t, 1]), ...non.map((t) => [t, 0])]) };
};
if (typeof module !== "undefined") module.exports = { CALC, filtre };
