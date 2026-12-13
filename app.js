import {papers, layout, pdf} from './layout.js';
const byId = id => document.getElementById(id);
const diameter = byId('diameter'), qty = byId('qty'), paper = byId('paper');
const sheet = byId('sheet'), save = byId('save');
const factors = {in: 25.4, cm: 10, mm: 1};
const units = document.querySelectorAll('.segments button');
let unit = 'in', page = 0, spec, exact = null;
const plural = (n, word) => n+' '+word+(n === 1 ? '' : 's');
function draw() {
  const {points, w, h, d, count, mark} = spec;
  const pages = Math.ceil(count / points.length);
  const subset = points.slice(0, count - page * points.length);
  sheet.setAttribute('viewBox', '0 0 '+w+' '+h);
  sheet.style.aspectRatio = w+'/'+h;
  sheet.innerHTML = subset.map(([x,y]) =>
    '<circle cx="'+x+'" cy="'+y+'" r="'+d/2+'"/>'+
    (mark ? '<path d="M'+(x-1)+' '+y+'h2 M'+x+' '+(y-1)+'v2"/>' : '')
  ).join('');
  byId('number').textContent = 'Page '+(page+1)+' of '+pages;
  byId('shown').textContent = plural(subset.length,'circle');
  byId('prev').disabled = page === 0;
  byId('next').disabled = page+1 === pages;
}
function refresh() {
  page = 0;
  const [w,h] = papers[paper.value];
  const d = exact ?? diameter.valueAsNumber * factors[unit];
  const margin = Number(byId('margin').value);
  const limit = w - 2*margin;
  const invalidQuantity = !qty.validity.valid;
  const error = !Number.isFinite(d) || d < 5 - 1e-8 || d > limit + 1e-8
    ? 'Choose a diameter from 5 to '+Number(limit.toFixed(1))+' mm for this paper and margin.'
    : invalidQuantity ? 'Enter 1 to 1,000 whole circles or leave the quantity blank.' : '';
  byId('error').textContent = error;
  save.disabled = Boolean(error);
  byId('caption').textContent = paper.selectedOptions[0].textContent+'  /  '+diameter.value+' '+unit;
  if (error) {
    spec = null;
    sheet.replaceChildren();
    for (const id of ['total','fit','number','shown','caption']) byId(id).textContent = '';
    byId('next').disabled = byId('prev').disabled = true;
    return;
  }
  const {points,regular} = layout(w,h,d,Number(byId('gap').value),margin,byId('straight').checked);
  const count = qty.value === '' ? points.length : qty.valueAsNumber;
  spec = {w,h,d,count,points,mark:byId('mark').checked};
  byId('total').textContent = plural(count,'circle')+' · '+plural(Math.ceil(count/points.length),'sheet');
  byId('fit').textContent = points.length > regular ?
    points.length+' per sheet staggered, '+regular+' in straight rows.' : points.length+' per sheet in straight rows.';
  draw();
}
byId('settings').addEventListener('input',e => {
  if (e.target === diameter) exact = null;
  refresh();
});
for (const button of units) button.onclick = () => {
  const mm = exact ?? diameter.valueAsNumber * factors[unit];
  unit = button.textContent;
  if (Number.isFinite(mm)) {
    exact = mm;
    diameter.value = Number((mm/factors[unit]).toFixed(6));
  }
  for (const b of units) b.setAttribute('aria-pressed',String(b === button));
  refresh();
};
byId('prev').onclick = () => { page--; draw(); };
byId('next').onclick = () => { page++; draw(); };
save.onclick = () => {
  if (!spec) return;
  const a = document.createElement('a');
  a.download = 'circles-'+diameter.value+unit+'-'+paper.value+'.pdf';
  a.href = URL.createObjectURL(new Blob([pdf(spec)],{type:'application/pdf'}));
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href),60000);
};
refresh();
