// Trae las tarifas públicas del cotizador de CSSBuy y las guarda en tarifas.json.
// Si algo no cierra, termina con error y no toca el archivo: la página sigue usando las últimas buenas.
import { readFileSync, writeFileSync } from 'node:fs';
const ID = { ar:10,us:221,ca:36,uk:73,de:53,fr:71,es:64,it:104,nl:159,be:19,pl:172,pt:175,ie:96,at:12,se:188,dk:55,ch:40,no:160,au:13,nz:164,mx:150,br:29,cl:43,co:46,pe:167,uy:222 };
const B = 'https://m.cssbuy.com', UA = 'calculadora-cssbuy (github.com/calebsinho/calculadora-cssbuy)';
const espera = ms => new Promise(r => setTimeout(r, ms));
const p = await fetch(B + '/estimates', { headers: { 'User-Agent': UA } });
if (!p.ok) throw new Error('El cotizador respondió ' + p.status);
const html = await p.text(), tok = html.match(/name="csrf-token"\s+content="([^"]+)"/)?.[1] || '';
const ck = p.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
const limpia = s => s.replace(/\s*:.*/, '').replace(/[↑（(].*$/, '').replace(/\s+-/g, '-').trim();
const out = {};
for (const [k, id] of Object.entries(ID)) {
  const r = await fetch(B + '/estimatesTest', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': tok, Cookie: ck, Referer: B + '/estimates' }, body: `weight=3000&volume=&sids=&currency=CNY&price=&country=${id}` });
  if (!r.ok) throw new Error(`${k}: respondió ${r.status}`);
  const j = await r.json();
  if (j.code !== 0 || !Array.isArray(j.data)) throw new Error(`${k}: respuesta rara`);
  const vistos = new Set();
  out[k] = j.data.filter(x => !x.is_disable && x.enabled && x.mode === 'weight' && !/perfume|sea|海|CNPJ/i.test(x.shipping_name + x.shipping_area_name)).sort((a, b) => a.total_fee - b.total_fee).map(x => {
    const s = JSON.parse(x.special || '{}'), f = q => (+s[q] ? 1 : 0);
    return [limpia(x.shipping_name), +x.first_weight / 1000, +(+x.first_fee + +x.server_fee + +x.customs_fee).toFixed(2), +x.continue_weight / 1000, +x.continue_fee, +x.v_percent || 0, +x.max_weight / 1000, x.travel_time || '', '' + f('isbrand') + f('isshose') + f('isbag') + f('iswatch') + f('ischarged') + f('isperfume')];
  }).filter(l => l[0] && l[1] > 0 && l[2] > 0 && l[3] > 0 && l[4] > 0 && l[6] > 0 && !vistos.has(l[0]) && vistos.add(l[0])).slice(0, 6);
  if (!out[k].length) throw new Error(`${k}: sin líneas`);
  await espera(1200);
}
let antes = {};
try { antes = JSON.parse(readFileSync('tarifas.json', 'utf8')); } catch {}
const nuevo = { fecha: new Date().toISOString().slice(0, 10), lineas: out };
writeFileSync('tarifas.json', JSON.stringify(nuevo).replace(/("\w\w":\[\[)/g, '\n$1') + '\n');
console.log(JSON.stringify(antes.lineas) === JSON.stringify(out) ? 'Sin cambios de precio' : 'Hubo cambios');
