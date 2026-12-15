/* QR-код без зовнішніх сервісів (15.12.2026): байтовий режим, корекція M, версії 1–6 (до 106 байт), маска 0.
   IMB.qrSvg(text, px) → рядок <svg>. Для посилань-запрошень у кабінеті («Мої бонуси»). */
(function () {
  const ECC = [10, 16, 26, 18, 24, 16], BLK = [1, 1, 1, 2, 2, 4];
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; } return r; };
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
  const rsDiv = d => { const r = new Array(d - 1).fill(0).concat([1]); let root = 1; for (let i = 0; i < d; i++) { for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
  const rsRem = (data, div) => { const r = div.map(() => 0); data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }); return r; };
  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1; for (; v <= 6; v++) if (4 + 8 + bytes.length * 8 <= (Math.floor(raw(v) / 8) - ECC[v - 1] * BLK[v - 1]) * 8) break;
    if (v > 6) throw new Error('QR: текст задовгий');
    const cap = (Math.floor(raw(v) / 8) - ECC[v - 1] * BLK[v - 1]) * 8, bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // блоки й корекція
    const nb = BLK[v - 1], el = ECC[v - 1], rc = Math.floor(raw(v) / 8), ns = nb - rc % nb, sl = Math.floor(rc / nb), div = rsDiv(el), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const dat = data.slice(k, k + sl - el + (i < ns ? 0 : 1)); k += dat.length; const e = rsRem(dat, div); if (i < ns) dat.push(0); blocks.push(dat.concat(e)); }
    const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== sl - el || j >= ns) cw.push(b[i]); });
    // матриця
    const n = v * 4 + 17, M = [...Array(n)].map(() => Array(n).fill(false)), F = [...Array(n)].map(() => Array(n).fill(false));
    const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    if (v >= 2) { const al = [6, n - 7]; al.forEach(i => al.forEach(j => { if ((i === 6 && j === 6) || (i === 6 && j === n - 7) || (i === n - 7 && j === 6)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(i + dx, j + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
    const fmt = () => { const d = (0 << 3) | 0; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, true); };
    fmt();
    let i = 0; for (let r = n - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let vt = 0; vt < n; vt++) for (let j = 0; j < 2; j++) { const x = r - j, up = ((r + 1) & 2) === 0, y = up ? n - 1 - vt : vt;
      if (!F[y][x] && i < cw.length * 8) { M[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && (x + y) % 2 === 0) M[y][x] = !M[y][x];
    return M;
  }
  const qrSvg = (text, px = 240) => { const M = encode(text), n = M.length, q = 4; let p = '';
    M.forEach((row, y) => row.forEach((d, x) => { if (d) p += `M${x + q} ${y + q}h1v1h-1z`; }));
    return `<svg class="cab-qr" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" width="${px}" height="${px}" role="img" aria-label="QR-код" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg>`; };
  /* PNG-картинка QR (для копіювання в буфер і надсилання файлом у месенджер) */
  const qrPng = (text, px = 600) => new Promise(res => { const M = encode(text), n = M.length, q = 4, k = Math.floor(px / (n + 2 * q)), c = document.createElement('canvas');
    c.width = c.height = k * (n + 2 * q); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    M.forEach((row, y) => row.forEach((d, x) => { if (d) g.fillRect((x + q) * k, (y + q) * k, k, k); })); c.toBlob(res, 'image/png'); });
  /* Штрихкод Code 128 (набір B) для каси (16.12.2026): промо-код «Приведи друга» касир сканує як товар */
  const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  const barSvg = (code, h = 56) => { const v = [...code].map(ch => ch.charCodeAt(0) - 32); let sum = 104; v.forEach((x, i) => { sum += x * (i + 1); });
    let x = 10, bars = ''; [104, ...v, sum % 103, 106].forEach(k => [...C128[k]].forEach((w, i) => { if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="${h}"/>`; x += +w; }));
    return `<svg viewBox="0 0 ${x + 10} ${h + 16}" class="barcode" role="img" aria-label="Штрихкод ${code}"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${bars}</g><text x="${(x + 10) / 2}" y="${h + 13}" font-size="11" text-anchor="middle" font-family="monospace">${code}</text></svg>`; };
  window.IMB = window.IMB || {}; window.IMB.qrSvg = qrSvg; window.IMB.qrPng = qrPng; window.IMB.barSvg = barSvg;
})();
