// Phone menu. Without scripts the menu is simply shown in full.
(() => {
  document.documentElement.classList.add('js');
  const b = document.querySelector('.menu'), nav = document.getElementById('nav');
  const set = open => { nav.classList.toggle('open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Close' : 'Menu'; };
  b.addEventListener('click', () => set(!nav.classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); b.focus(); } });
})();

// Book figures open larger, with room to scroll around, so the lettering can be read on a phone.
document.querySelectorAll('figure a.big').forEach(a => a.addEventListener('click', e => {
  if (!window.HTMLDialogElement) return;
  e.preventDefault();
  const d = document.createElement('dialog'), b = document.createElement('button'), i = document.createElement('img');
  d.className = 'zoom'; b.className = 'btn'; b.type = 'button'; b.textContent = 'Close'; i.src = a.getAttribute('href'); i.alt = a.querySelector('img').alt;
  b.addEventListener('click', () => d.close()); d.addEventListener('click', x => { if (x.target === d) d.close(); }); d.addEventListener('close', () => { d.remove(); a.focus(); });
  d.append(b, i); document.body.append(d); d.showModal();
}));
