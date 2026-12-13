// All geometry is in millimetres. Compare regular rows with both orientations
// of a triangular lattice. This is not a general circle-packing solver.
export const papers = { Letter: [215.9, 279.4], A4: [210, 297], A5: [148, 210] };
export function layout(w, h, d, gap, margin, straight) {
  const pitch = d + gap;
  function grid(swap, offset) {
    const width = (swap ? h : w) - 2 * margin;
    const height = (swap ? w : h) - 2 * margin;
    const step = offset ? pitch * Math.sqrt(3) / 2 : pitch;
    const points = [];
    for (let j = 0; d + j * step <= height + 1e-8; j++) {
      const start = offset && j % 2 ? pitch / 2 : 0;
      for (let x = start; x + d <= width + 1e-8; x += pitch) {
        points.push(swap ? [j * step, x] : [x, j * step]);
      }
    }
    const dx = (w - Math.max(0, ...points.map(p => p[0]))) / 2;
    const dy = (h - Math.max(0, ...points.map(p => p[1]))) / 2;
    return points.map(([x,y]) => [x + dx, y + dy]).sort((a,b) => a[1]-b[1] || a[0]-b[0]);
  }
  const rows = grid(false, false);
  const options = straight ? [rows] : [rows, grid(false, true), grid(true, true)];
  const points = options.reduce((a,b) => a.length >= b.length ? a : b);
  return {points, regular: rows.length};
}

// Small ASCII-only PDF. Reuse the same content stream for all full sheets.
export function pdf({w, h, d, points, count, mark}) {
  const n = x => Number(x.toFixed(5));
  const pt = mm => n(mm * 72 / 25.4);
  const r = d / 2, k = r * 0.552284749831;
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', ''];
  function stream(size) {
    let s = '2.83464567 0 0 2.83464567 0 0 cm\n0.18 w 0.22 G\n';
    for (const [x, y] of points.slice(0, size)) {
      const p = (a,b) => n(x+a)+' '+n(h-y+b);
      s += p(r,0)+' m\n';
      for (const v of [[r,k,k,r,0,r],[-k,r,-r,k,-r,0],[-r,-k,-k,-r,0,-r],[k,-r,r,-k,r,0]]) {
        s += p(v[0],v[1])+' '+p(v[2],v[3])+' '+p(v[4],v[5])+' c\n';
      }
      s += 'h\n';
      if (mark) s += p(-1,0)+' m '+p(1,0)+' l '+p(0,-1)+' m '+p(0,1)+' l\n';
    }
    s += 'S\n';
    return objects.push('<< /Length '+s.length+' >>\nstream\n'+s+'endstream');
  }
  const kids = [], full = stream(Math.min(points.length,count));
  for (let left = count; left > 0; left -= points.length) {
    const content = left >= points.length || left === count ? full : stream(left);
    const id = objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pt(w)+' '+pt(h)+'] /Resources << >> /Contents '+content+' 0 R >>');
    kids.push(id+' 0 R');
  }
  objects[1] = '<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
  let doc = '%PDF-1.4\n', offsets = '0000000000 65535 f \n';
  objects.forEach((body,i) => {
    offsets += String(doc.length).padStart(10,'0')+' 00000 n \n';
    doc += (i+1)+' 0 obj\n'+body+'\nendobj\n';
  });
  const offset = doc.length, size = objects.length+1;
  return doc+'xref\n0 '+size+'\n'+offsets+'trailer\n<< /Size '+size+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n';
}
