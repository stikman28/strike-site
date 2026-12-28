// Filters the index as you type; every word typed must match the topic or one of its other names
(() => {
  const q = document.getElementById('q'), rows = [...document.querySelectorAll('#index > div')], found = document.getElementById('found');
  document.getElementById('finder').hidden = false;
  const filter = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    rows.forEach(r => { const hit = words.every(w => r.dataset.words.includes(w)); r.hidden = !hit; n += hit; });
    found.textContent = !words.length ? '' : n ? `${n} ${n === 1 ? 'topic' : 'topics'}` : 'Nothing under that name. Try another word, such as hips, slice or grip.';
  };
  q.addEventListener('input', filter);
  document.getElementById('finder').addEventListener('submit', e => e.preventDefault());
  filter();
})();
