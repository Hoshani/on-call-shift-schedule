function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function pad2(n) { return String(n).padStart(2, '0'); }
function formatDate(date) {
  return date.getFullYear() + '/' + pad2(date.getMonth() + 1) + '/' + pad2(date.getDate());
}
function formatDateInput(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
function daysBetweenInclusive(start, end) {
  const a = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const b = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const ms = b - a;
  return Math.floor(ms / 86400000) + 1;
}
function parseYMD(s) {
  const [y, m, d] = s.split('/').map(n => parseInt(n, 10));
  return new Date(y, m - 1, d);
}
