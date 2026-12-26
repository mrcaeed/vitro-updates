{
  const $ = s => document.querySelector(s);
  const L = JSON.parse($('#strings').textContent);
  const fa = document.documentElement.lang === 'fa';

  // Newest version number, from the same file the app reads. The download links never change.
  fetch('https://raw.githubusercontent.com/mrcaeed/vitro-updates/main/update.json')
    .then(r => r.json())
    .then(u => {
      if (!/^[\d.]+$/.test(u.versionName)) return;
      const v = fa ? u.versionName.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : u.versionName;
      document.querySelectorAll('[data-version]').forEach(e => { e.textContent = v; });
    })
    .catch(() => {});

  // Glass colour: the same seven colours as the app's settings.
  const dots = [...document.querySelectorAll('.dots button')];
  dots.forEach(b => b.addEventListener('click', () => {
    document.documentElement.style.setProperty('--accent', b.dataset.c);
    dots.forEach(x => x.setAttribute('aria-pressed', x === b));
  }));

  // Search demo over a small sample list.
  const norm = s => s.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[آأإ]/g, 'ا').replace(/[\u200c\s]+/g, ' ').trim();
  const input = $('#q'), hits = $('#hits');
  const draw = () => {
    const words = norm(input.value).split(' ').filter(Boolean);
    const found = L.items.filter(i => words.every(w => norm(i.name).includes(w) || norm(i.kind).includes(w))).slice(0, 4);
    hits.replaceChildren(...found.map(i => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="t"><svg><use href="#${i.art}"/></svg></span><span></span><small></small>`;
      li.children[1].textContent = i.name;
      li.children[2].textContent = i.kind;
      return li;
    }));
    if (!found.length) {
      const li = document.createElement('li');
      li.className = 'none';
      li.textContent = L.none;
      hits.append(li);
    }
  };
  input.addEventListener('input', draw);
  draw();
}
