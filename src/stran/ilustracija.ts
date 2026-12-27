/** Vektorska naslovnica: vaški trg, pročelje pekarne in Drobtinček. Vse poti nastanejo v kodi. */
const f = (n: number): string => n.toFixed(1).replace(/\.0$/, '');
let seme = 11;
const r = (): number => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
const med = (a: number, b: number): number => a + (b - a) * r();
const P = (d: string, fill = 'none', x = ''): string => `<path d="${d}" fill="${fill}" ${x}/>`;
const E = (x: number, y: number, a: number, b: number, fill: string, s = ''): string => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" fill="${fill}" ${s}/>`;
const R = (x: number, y: number, w: number, h: number, q: number, fill: string, s = ''): string => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${q}" fill="${fill}" ${s}/>`;
const G = (t: string, v: string, c = ''): string => `<g${t ? ` transform="${t}"` : ''}${c ? ` class="${c}"` : ''}>${v}</g>`;
const crta = (d: string, b: string, w: number): string => P(d, 'none', `stroke="${b}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);

const lin = (id: string, a: string, b: string, x2 = 0, y2 = 1): string => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const rad = (id: string, a: string, b: string, c = b): string => `<radialGradient id="${id}" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".62" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const DEFS = `<defs>${lin('nebo', '#3FA2E8', '#CDEBFA')}${lin('zid', '#FFF3DC', '#F3D9B4', 1, 0.6)}${lin('hrib1', '#7DB3C4', '#A9CFC7')}${lin('hrib2', '#6FAE72', '#A4CB74')}${lin('tur', '#3D9C8F', '#24756B')}${lin('turT', '#2C8277', '#1D625A')}
${lin('les', '#C98A52', '#96592F')}${lin('lesL', '#E8BB82', '#CB9156')}${lin('stk', '#8FC7D6', '#D9EBDD', 0.7, 1)}${lin('tla', '#D9C2AE', '#C2A590')}${lin('lonec', '#F3E3CC', '#CDB091', 1, 0.3)}${lin('kor', '#FA8068', '#E0563E')}${lin('kre', '#FFF8E9', '#F2DFBE')}
${rad('kruh', '#F0B468', '#CF8238', '#A65C20')}${rad('skorja', '#F6BE6A', '#DB8B35', '#B4641F')}${rad('masa', '#F7CF7C', '#E0A045', '#BE7A2B')}${rad('zem', '#FFDD85', '#F7C04B', '#E9A233')}${rad('rob', '#58B5A7', '#338D81', '#1F6A63')}${rad('bel', '#FFFFFF', '#FFF7E8', '#E2CFB2')}${rad('crn', '#4B5355', '#262C2E', '#15191A')}${rad('rum', '#FFE88B', '#FFCB3A', '#E19D16')}${rad('listi', '#B4DC5E', '#6FB13F', '#3F852F')}${rad('drevo', '#C2E05E', '#86BC3E', '#5A9634')}${rad('cvet', '#FF7A66', '#E83B34', '#B71F22')}${rad('steber', '#F0ECE6', '#CFC7BD', '#A79C90')}
<radialGradient id="senca"><stop offset="0" stop-color="#4A2A14" stop-opacity=".42"/><stop offset="1" stop-color="#4A2A14" stop-opacity="0"/></radialGradient>
<clipPath id="okL"><path d="M876 640V470A101 118 0 0 1 1078 470V640Z"/></clipPath><clipPath id="okD"><path d="M1392 640V462A118 128 0 0 1 1628 462V640Z"/></clipPath><clipPath id="vr"><path d="M1168 600V470A66 76 0 0 1 1300 470V600Z"/></clipPath></defs>`;

export const zemljicaSvg = (cx: number, cy: number, s: number): string => G(`translate(${cx} ${cy}) scale(${s})`,
  P('M0-46C27-48 50-30 49 1C48 32 26 48-2 47C-32 46-51 28-50 0C-49-27-28-44 0-46Z', '#7A431C') + P('M0-39C23-40 43-25 42 1C41 27 22 41-2 40C-27 39-44 23-43 0C-42-23-24-37 0-39Z', 'url(#zem)')
  + P('M-22-14Q-20-27-6-33L-3-28Q-13-22-15-12ZM-2-13Q0-27 14-34L17-29Q7-23 5-11ZM17-10Q20-22 31-27L34-22Q26-18 24-8Z', '#B5662A')
  + E(-15, 6, 4.4, 5.2, '#2A1A12', 'class="mezik"') + E(16, 6, 4.4, 5.2, '#2A1A12', 'class="mezik"') + crta('M-8 12Q0 21 9 12', '#2A1A12', 3.6) + E(-25, 14, 6, 5, '#F28C6A') + E(27, 14, 6, 5, '#F28C6A'));

/* ---------- pecivo ---------- */
const kruh = (x: number, y: number, s = 1): string => G(`translate(${x} ${y}) scale(${s})`, E(0, 2, 48, 7, 'url(#senca)') + P('M-46-6C-46-34-24-48 2-48C30-48 47-30 46-6C45 4-45 4-46-6Z', 'url(#kruh)')
  + ['M-32-20Q-24-36-10-42', 'M-12-18Q-4-36 10-43', 'M10-17Q18-32 28-37'].map((d) => crta(d, '#FFE9C8', 7) + crta(d, '#B0672A', 3)).join('') + Array.from({ length: 14 }, () => E(med(-32, 32), med(-38, -10), 1.3, 1, '#FFF4E0')).join(''));
const rogljic = (x: number, y: number, s = 1): string => G(`translate(${x} ${y}) scale(${s})`, E(0, 2, 50, 6, 'url(#senca)') + P('M-50-2C-50-26-26-44 0-44C26-44 50-26 50-2C42 4 34-2 28-8C14-16-14-16-28-8C-34-2-42 4-50-2Z', 'url(#skorja)')
  + crta('M-34-6Q-38-20-28-33M-17-13Q-22-30-13-42M17-13Q22-30 13-42M34-6Q38-20 28-33', '#A9581F', 3) + crta('M-8-38Q0-41 8-38M-30-27Q-27-32-22-35M22-35Q27-32 30-27', '#FFE3A8', 3));
const mafin = (x: number, y: number, s = 1): string => G(`translate(${x} ${y}) scale(${s})`, E(0, 1, 30, 5, 'url(#senca)') + P('M-26-30H26L19 0H-19Z', '#C07F3E') + crta('M-17-26L-13-3M-6-26L-4-3M6-26L4-3M17-26L13-3', '#9A5C28', 2.4) + P('M-34-32C-38-46-24-62 0-62C24-62 38-46 34-32C28-24-28-24-34-32Z', 'url(#masa)')
  + ([[-16, -42], [2, -52], [17, -40], [0, -36]] as const).map(([a, b]) => E(a, b, 5.5, 5, '#3A4A9C') + E(a - 1.5, b - 1.8, 1.6, 1.2, '#8B9BE0')).join(''));
const presta = (x: number, y: number, s = 1): string => { const d = 'M-10-2L16-40C34-62 58-34 40-14C24 2-24 2-40-14C-58-34-34-62-16-40L10-2'; return G(`translate(${x} ${y}) scale(${s})`, E(0, 2, 46, 6, 'url(#senca)') + crta(d, '#8A451A', 17) + crta(d, '#C9772F', 12) + crta(d, '#E39A4C', 4) + [[-40, -28], [-24, -47], [24, -47], [41, -28], [0, -22], [-20, -5], [21, -5]].map(([a, b]) => R(a! - 2, b! - 2, 4, 4, 1, '#FFF8EA')).join('')); };
const krof = (x: number, y: number, s = 1): string => G(`translate(${x} ${y}) scale(${s})`, P('M-54 4C-54-32-30-46 0-46C30-46 54-32 54 4C54 32 30 42 0 42C-30 42-54 32-54 4Z', 'url(#skorja)') + P('M-54 2C-34 14 34 14 54 2C55 12 52 18 48 20C26 28-26 28-48 20C-52 18-55 12-54 2Z', '#FFE6AE')
  + P('M-49-6C-46-34-26-45 0-45C26-45 46-34 49-6C42-2 40-10 32-5C24 0 20-8 10-4C2 0-6-7-14-3C-22 1-28-8-34-4C-40-1-44-8-49-6Z', '#FFFDF8') + P('M-42-12C-36-32-20-40-4-41C-22-34-30-26-34-12Z', '#FFFFFF'));

/* ---------- rastline ---------- */
const listi = (x: number, y: number, w: number, h: number, n: number): string => Array.from({ length: n }, () => { const a = med(-w, w), b = med(-h, h), q = med(0, 360), s = med(0.8, 1.35); return G(`translate(${f(x + a)} ${f(y + b)}) rotate(${f(q)}) scale(${f(s)})`, P('M0 0C-16-8-16-26 0-34C16-26 16-8 0 0Z', 'url(#listi)') + crta('M0-3V-26', '#4E8F34', 1.4)); }).join('');
const cvetSop = (x: number, y: number, s = 1): string => G(`translate(${f(x)} ${f(y)}) scale(${s})`, E(0, 0, 25, 21, '#B71F22') + Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, q = Math.sqrt(i / 15) * 22; return E(Math.cos(a) * q, Math.sin(a) * q * 0.86, 8.5, 8, 'url(#cvet)') + E(Math.cos(a) * q - 1, Math.sin(a) * q * 0.86 - 1, 1.6, 1.6, '#FFC9A8'); }).join(''));
const lonec = (x: number, y: number, s: number, cv: readonly (readonly [number, number])[]): string => G(`translate(${x} ${y}) scale(${s})`, E(6, 6, 96, 18, 'url(#senca)') + G('', cv.map(([a, b]) => crta(`M0-60Q${a * 0.3}-90 ${a} ${b}`, '#4E8F34', 5)).join('') + listi(0, -92, 66, 24, 24) + listi(-6, -80, 74, 10, 12) + cv.map(([a, b], i) => cvetSop(a, b, i % 2 ? 1.05 : 1.25)).join(''), 'niha') + P('M-62-62H62L48 0Q46 8 34 8H-34Q-46 8-48 0Z', 'url(#lonec)') + R(-70, -76, 140, 24, 11, 'url(#lonec)'));
const drevo = (x: number, y: number, s: number): string => G(`translate(${x} ${y}) scale(${s})`, crta('M0 0V-60M0-46L-18-72M0-40L20-70', '#8F5A34', 11) + ([[-30, -86, 34], [28, -84, 36], [0, -116, 44], [-20, -106, 30], [24, -118, 28], [0, -80, 32]] as const).map(([a, b, q]) => E(a, b, q, q * 0.92, 'url(#drevo)')).join('') + ([[-22, -118], [12, -134], [34, -98], [-40, -92], [2, -96]] as const).map(([a, b]) => E(a, b, 9, 6, '#DDF08A', 'opacity=".55"')).join(''));
const cvetek = (x: number, y: number, s: number): string => G(`translate(${x} ${y}) scale(${s})`, [0, 72, 144, 216, 288].map((a) => G(`rotate(${a})`, P('M0 0C-13-8-13-27 0-30C13-27 13-8 0 0Z', '#FFFDF6') + crta('M0-7V-18', '#F3D9C6', 1.6))).join('') + E(0, 0, 7, 7, 'url(#rum)'));
const veja = (v: string): string => crta(v, '#7A4A2A', 14) + crta(v, '#A66F42', 5);

/* ---------- ozadje ---------- */
function hisa(x: number, y: number, w: number, h: number, zid: string, nadstropij: number, oken: number): string {
  const st = h * 0.3; let v = R(x, y - h, w, h, 3, zid) + R(x, y - h, w * 0.12, h, 2, '#FFFFFF', 'opacity=".25"');
  v += P(`M${x - 10} ${y - h + 4}L${x + w * 0.14} ${y - h - st}H${x + w * 0.86}L${x + w + 10} ${y - h + 4}Z`, '#D9694A'); for (let i = 0; i < 4; i++) v += crta(`M${x + w * 0.14 - i * (w * 0.03 + 2)} ${f(y - h - st + (i + 1) * st * 0.2)}H${x + w * 0.86 + i * (w * 0.03 + 2)}`, '#B94F36', 2);
  for (let r0 = 0; r0 < nadstropij; r0++) for (let i = 0; i < oken; i++) { const ox = x + w * (i + 0.5) / oken, oy = y - h + 18 + r0 * (h - 14) / nadstropij; v += R(ox - 12, oy, 24, 30, 3, '#5F8F97') + crta(`M${f(ox)} ${f(oy + 1)}V${f(oy + 29)}M${f(ox - 11)} ${f(oy + 14)}H${f(ox + 11)}`, '#FFF6E3', 2) + R(ox - 21, oy - 1, 8, 32, 2, '#3F8A77') + R(ox + 13, oy - 1, 8, 32, 2, '#3F8A77'); }
  return v;
}
const oblak = (x: number, y: number, s: number, c: string): string => G(`translate(${x} ${y}) scale(${s})`, G('', E(0, 0, 60, 17, '#FFFFFF') + E(-24, -11, 28, 19, '#FFFFFF') + E(12, -19, 34, 26, '#FFFFFF') + E(40, -6, 26, 14, '#FFFFFF') + E(4, 6, 56, 9, '#DCEFF8'), c));
function tlak(): string {
  let v = R(-300, 560, 2400, 420, 0, 'url(#tla)'), y = 566; const b = ['#E3CFBC', '#D6BFAB', '#DCC6B6', '#CDB6A6', '#D3C1B7', '#E8D6C4'];
  for (let i = 0; y < 960; i++) { const h = 9 + (y - 560) * 0.115, w = h * 2.3; for (let x = -300 + (i % 2) * w * 0.5 + med(-6, 6); x < 1980; ) { const q = w * med(0.82, 1.18); v += R(x, y + med(-1, 1), q - h * 0.16, h * 0.88, +f(h * 0.4), b[Math.floor(r() * 6)]!); x += q; } y += h; }
  return v + P('M-300 560H2100V640H-300Z', '#FFF3DF', 'opacity=".35"');
}

/* ---------- pročelje ---------- */
function okno(x: number, w: number, y: number, dno: number, clip: string, vsebina: string): string {
  const c = x + w / 2, a = w / 2, g = 20, lok = (q: number, d: number): string => `M${c - a - q} ${d}V${y + a}A${a + q} ${(a + q) * 1.1} 0 0 1 ${c + a + q} ${y + a}V${d}Z`;
  return P(lok(g, dno), 'url(#turT)') + P(lok(g - 7, dno), 'url(#tur)') + P(lok(0, dno - 12), '#B87B45') + `<g clip-path="url(#${clip})">${R(x, y - 40, w, dno, 0, 'url(#stk)')}${G('', drevo(c + 34, y + 190, 1.25) + E(c - 60, y + 120, 60, 40, '#E6B08E', 'opacity=".7"'), '')}${R(x, y - 40, w, dno, 0, '#FFE2AE', 'opacity=".38"')}${vsebina}${P(`M${x + 14} ${y - 20}L${x + 78} ${y - 20}L${x + 10} ${dno}H${x - 54}Z`, '#FFFFFF', 'opacity=".2"')}</g>`
    + R(x - 2, y + a - 10, w + 4, 10, 2, 'url(#tur)') + R(x - 34, dno - 8, w + 68, 26, 9, 'url(#les)') + R(x - 34, dno - 8, w + 68, 6, 3, '#E2A66C');
}
const polica = (x: number, w: number, y: number): string => R(x, y, w, 11, 2, 'url(#lesL)') + R(x, y + 9, w, 6, 0, '#7B4A25', 'opacity=".35"');
function strehe(): string {
  let v = P('M770 74L820-60H1700V74Z', '#C9563C');
  for (let j = 0; j < 4; j++) { const y = -48 + j * 32; for (let x = 806 - j * 11; x < 1700; x += 34) v += P(`M${x} ${y}H${x + 34}V${y + 24}Q${x + 17} ${y + 44} ${x} ${y + 24}Z`, ['#E27855', '#D9694A', '#E8845F', '#D26244'][Math.floor(r() * 4)]!) + crta(`M${x + 6} ${y + 20}Q${x + 14} ${y + 29} ${x + 24} ${y + 24}`, '#F3A07F', 2.5); }
  return v + R(766, 76, 930, 20, 6, 'url(#les)') + R(766, 76, 930, 5, 3, '#E2A66C') + [830, 950, 1070, 1450, 1570].map((x) => R(x, 94, 22, 22, 5, 'url(#les)')).join('');
}
function tenda(): string {
  const n = 9, xz = (i: number): number => 838 + (i * (1352 - 838)) / n, xs = (i: number): number => 772 + (i * (1384 - 772)) / n; let v = P('M782 352H1376L1346 384H812Z', '#5A2A14', 'opacity=".2"');
  for (let i = 0; i < n; i++) { const q = (xs(1) - xs(0)) / 2, k = i % 2 ? 'url(#kor)' : 'url(#kre)'; v += P(`M${f(xz(i))} 214H${f(xz(i + 1))}L${f(xs(i + 1))} 322A${f(q)} 34 0 0 1 ${f(xs(i))} 322Z`, k) + P(`M${f(xs(i))} 318H${f(xs(i + 1))}V322A${f(q)} 34 0 0 1 ${f(xs(i))} 322Z`, '#7A2E1C', 'opacity=".13"'); }
  return v + R(828, 200, 534, 20, 8, 'url(#les)') + R(828, 200, 534, 5, 3, '#E2A66C');
}
function vrata(): string {
  const lok = (q: number, d: number): string => `M${1234 - 98 - q} ${d}V478A${98 + q} ${112 + q} 0 0 1 ${1234 + 98 + q} 478V${d}Z`;
  return P(lok(18, 782), 'url(#turT)') + P(lok(8, 782), 'url(#tur)') + P(lok(-10, 782), '#1D625A') + P(lok(-13, 782), 'url(#tur)')
    + `<g clip-path="url(#vr)">${R(1160, 380, 150, 230, 0, 'url(#stk)')}${drevo(1200, 590, 0.9)}${R(1240, 520, 70, 90, 0, '#F0C9A0')}${R(1160, 380, 150, 230, 0, '#FFE2AE', 'opacity=".35"')}${P('M1176 380H1210L1180 610H1146Z', '#FFFFFF', 'opacity=".28"')}</g>` + crta('M1234 396V600M1168 496H1300', '#2C8277', 13) + P('M1168 600V470A66 76 0 0 1 1300 470V600Z', 'none', 'stroke="#1D625A" stroke-width="6"')
    + [1166, 1242].map((x) => R(x, 630, 60, 118, 8, '#1D625A') + R(x + 4, 635, 56, 113, 7, 'url(#turT)')).join('') + E(1314, 604, 16, 16, '#8A5A08') + E(1312, 601, 16, 16, 'url(#rum)') + R(1090, 780, 290, 26, 8, 'url(#steber)') + R(1070, 802, 330, 30, 9, 'url(#steber)') + R(1070, 802, 330, 6, 3, '#FFFFFF', 'opacity=".5"');
}
function izvesek(): string {
  return R(1608, 92, 30, 150, 8, 'url(#les)') + P('M1610 226L1560 128H1590L1612 176Z', 'url(#les)') + R(1392, 102, 236, 26, 10, 'url(#les)') + R(1392, 102, 236, 6, 3, '#E2A66C')
    + G('', crta('M1436 118Q1430 142 1438 168M1520 118Q1526 142 1518 168', '#9A6B35', 11) + crta('M1436 122Q1431 142 1438 164M1520 122Q1525 142 1518 164', '#E9C48C', 5) + E(1478, 246, 100, 90, '#8F5A34') + E(1478, 241, 100, 90, 'url(#lesL)') + E(1478, 241, 88, 78, 'none', 'stroke="#C08A50" stroke-width="3"') + zemljicaSvg(1478, 243, 1.36), 'izvesek');
}
function drobtincek(): string {
  const kolo = (x: number): string => E(x, 822, 34, 40, 'url(#crn)') + E(x + 4, 822, 16, 20, 'url(#bel)') + E(x + 4, 822, 6, 8, '#CDB58C');
  return E(886, 858, 130, 20, 'url(#senca)') + G('', kolo(836) + kolo(944) + R(850, 790, 78, 40, 14, 'url(#bel)')
    + P('M806 690C812 672 834 664 884 664C934 664 958 672 966 690L982 786C982 806 962 812 884 812C808 812 784 806 784 786Z', 'url(#rob)') + P('M784 786C784 806 808 812 884 812C962 812 982 806 982 786L981 778C978 792 950 799 884 799C818 799 790 792 785 778Z', '#1D625A') + zemljicaSvg(906, 764, 0.52) + E(906, 764, 32, 30, 'none', 'stroke="#FFF0D4" stroke-width="4"')
    + E(884, 662, 40, 14, '#262C2E')
    + G('', E(788, 632, 34, 44, 'url(#bel)') + E(786, 632, 20, 28, '#F1E0C2') + P('M776 622C776 574 812 552 866 552C924 552 962 574 962 622C962 674 926 696 866 696C808 696 776 674 776 622Z', 'url(#rob)') + P('M800 600C812 574 838 565 868 564C842 572 822 584 812 606Z', '#9AD8CC', 'opacity=".7"')
      + P('M822 624C822 590 846 580 888 580C932 580 952 592 952 624C952 656 932 670 888 670C844 670 822 658 822 624Z', '#122022') + P('M832 612C836 594 856 588 884 587C856 594 844 602 840 618Z', '#FFFFFF', 'opacity=".14"')
      + `<g class="oci">${crta('M848 624Q860 606 874 622M904 622Q918 604 930 620', '#FFD348', 7)}</g>` + crta('M880 638Q890 648 902 637', '#FFD348', 6)
      + P('M790 560C756 562 742 526 772 512C764 474 818 462 832 490C846 456 904 466 900 502C938 502 938 548 902 556Z', 'url(#bel)') + crta('M800 552Q794 530 800 516M842 548Q842 524 838 510M880 548Q888 530 886 516', '#E2CFB2', 4) + P('M788 552Q844 530 904 548L908 566Q846 552 794 574Z', 'url(#rum)'), 'glava')
    + G('', crta('M826 716Q860 740 916 716', '#262C2E', 25) + crta('M830 712Q862 730 910 708', '#5A6467', 5) + E(824, 714, 25, 23, 'url(#bel)') + krof(996, 672, 1.0) + E(934, 712, 32, 29, 'url(#bel)') + E(1006, 716, 27, 15, 'url(#bel)') + crta('M950 696Q962 700 962 712', '#E2CFB2', 3.5), 'roka'), 'robot');
}

/** Celotna slika v polju 1672 × 941. */
export function ilustracija(): string {
  seme = 11;
  const okL = polica(870, 214, 516) + rogljic(928, 516, 0.95) + rogljic(1030, 516, 0.95) + polica(870, 214, 612) + kruh(928, 612, 1.0) + kruh(1030, 612, 1.0);
  const okD = polica(1386, 250, 506) + kruh(1454, 506, 1.02) + presta(1560, 505, 1.05) + polica(1386, 250, 612) + mafin(1440, 612, 1.05) + mafin(1512, 612, 1.05) + mafin(1584, 612, 1.05);
  return `${DEFS}${R(-300, -20, 2400, 660, 0, 'url(#nebo)')}${oblak(760, 44, 1.1, 'oblak o1')}${oblak(330, 60, 1.3, 'oblak o2')}${oblak(690, 150, 0.7, 'oblak o3')}`
    + P('M-300 330Q-60 200 180 270T560 230Q640 170 730 190T1000 260V560H-300Z', 'url(#hrib1)') + P('M-300 400Q0 300 300 340T640 250Q720 180 800 226T1100 330V600H-300Z', 'url(#hrib2)')
    + Array.from({ length: 26 }, () => { const x = med(560, 830), y = med(270, 330); return E(x, y, med(14, 26), med(10, 18), r() > 0.5 ? '#5F9E57' : '#79B65A'); }).join('')
    + R(716, 176, 42, 108, 2, '#FFF9EE') + R(716, 176, 12, 108, 2, '#E6D8C2') + P('M711 178L737 104L763 178Z', '#3F8277') + crta('M737 104V86M731 93H743', '#8A6A20', 3) + R(731, 196, 12, 22, 6, '#5B6E70') + P('M754 284V244L800 218L846 244V284Z', '#FFF3DF') + P('M746 246L800 208L854 246Z', '#D9694A')
    + hisa(-90, 600, 170, 270, '#FBE7C4', 3, 3) + hisa(620, 590, 118, 250, '#FBE2AE', 3, 2) + hisa(734, 588, 110, 150, '#FFF0D8', 1, 2) + drevo(16, 640, 1.25) + drevo(716, 580, 1.15) + drevo(640, 610, 0.9)
    + tlak()
    // vodnjak
    + E(704, 616, 84, 13, 'url(#senca)') + P('M632 566H776L766 610Q764 616 754 616H654Q644 616 642 610Z', 'url(#steber)') + R(624, 552, 160, 18, 8, 'url(#steber)') + E(704, 557, 68, 5, '#8CC9DD') + R(690, 470, 28, 86, 6, 'url(#steber)') + R(676, 462, 56, 14, 6, 'url(#steber)') + E(704, 444, 15, 18, 'url(#steber)') + crta('M690 500Q664 502 660 548M718 500Q744 502 748 548', '#BFE6F2', 4)
    + lonec(664, 640, 0.42, [[-26, -140], [28, -146], [0, -122]])
    // stavba
    + P('M800 60H1700V812H800Z', 'url(#zid)') + P('M800 60H822V812H800Z', '#E6C79C', 'opacity=".6"') + R(800, 768, 900, 50, 4, 'url(#steber)') + crta('M900 770V816M1010 770V816M1440 770V816M1560 770V816', '#A79C90', 3) + P('M800 812H1700L1700 836H790Z', '#5A3A22', 'opacity=".18"')
    + strehe() + G('translate(0 14)', R(1196, 92, 160, 92, 6, 'url(#turT)') + R(1206, 100, 140, 84, 3, 'url(#stk)') + crta('M1276 100V184M1206 138H1346', '#2C8277', 9) + R(1172, 178, 208, 18, 6, 'url(#les)') + G('translate(1276 184) scale(.62)', G('', listi(0, -46, 104, 16, 30) + [[-86, -84], [-30, -98], [30, -92], [86, -86]].map(([a, b]) => cvetSop(a!, b!, 1.2)).join(''), 'niha') + R(-108, -34, 216, 36, 8, 'url(#lonec)')))
    + okno(876, 202, 366, 640, 'okL', okL) + okno(1392, 236, 344, 640, 'okD', okD) + vrata() + tenda()
    + R(900, 168, 208, 34, 7, 'url(#les)') + R(900, 168, 208, 6, 3, '#E2A66C') + G('', listi(1004, 160, 104, 24, 52) + listi(944, 206, 22, 22, 9) + listi(1078, 196, 18, 14, 6), 'niha')
    + izvesek() + lonec(728, 800, 0.88, [[-52, -146], [40, -152], [4, -112], [-6, -168]]) + drobtincek() + lonec(1536, 866, 1.18, [[-78, -130], [0, -158], [82, -128], [-32, -104], [40, -106]])
    // cvetoča veja in ospredje
    + G('', veja('M-60 120Q60 90 140 20T320-30') + veja('M40 84Q30 40 60-10') + listi(120, 44, 150, 34, 40) + listi(410, 8, 150, 16, 26) + listi(20, 140, 40, 50, 14) + cvetek(104, 66, 1) + cvetek(186, 14, 1.1) + cvetek(40, 128, 0.9) + cvetek(420, 4, 0.8) + cvetek(566, 4, 0.7), 'veja')
    + listi(40, 930, 90, 34, 26) + cvetek(98, 918, 1.3) + cvetek(24, 936, 1) + listi(1640, 900, 70, 44, 26) + cvetek(1604, 872, 1.35) + cvetek(1656, 922, 1.2);
}
