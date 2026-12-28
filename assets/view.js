// Viewing options: the visitor's font, and light or dark. This runs before the page is drawn, so a saved choice never flashes.
// Choices stay in the visitor's own browser. The first option in each group is the default and is not stored.
(() => {
  const root = document.documentElement, all = { font: ['performance', 'publisher', 'studio', 'handwritten'], theme: ['device', 'light', 'dark'] };
  const get = k => { let v; try { v = localStorage.getItem('strike-' + k); } catch (e) { } return all[k].includes(v) ? v : all[k][0]; };
  const show = (k, v) => { if (v === all[k][0]) delete root.dataset[k]; else root.dataset[k] = v; };
  const saved = () => Object.keys(all).forEach(k => show(k, get(k)));
  const keep = (k, v) => { show(k, v); try { if (v === all[k][0]) localStorage.removeItem('strike-' + k); else localStorage.setItem('strike-' + k, v); } catch (e) { } };
  saved();
  addEventListener('DOMContentLoaded', () => {
    const b = document.querySelector('.viewbtn'), box = document.getElementById('view');
    const tick = () => Object.keys(all).forEach(k => { box.querySelector(`[name=${k}][value=${root.dataset[k] || all[k][0]}]`).checked = true; });
    const open = on => { box.hidden = !on; b.setAttribute('aria-expanded', on); };
    b.hidden = false; tick();
    b.addEventListener('click', () => open(box.hidden));
    box.addEventListener('change', e => keep(e.target.name, e.target.value));
    box.querySelector('button').addEventListener('click', () => { open(false); b.focus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { open(false); b.focus(); } });
    document.addEventListener('click', e => { if (!box.hidden && !box.contains(e.target) && !b.contains(e.target)) open(false); });
    const again = () => { saved(); tick(); };
    addEventListener('storage', again); addEventListener('pageshow', e => { if (e.persisted) again(); });
  });
})();
