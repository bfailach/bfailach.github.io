// "Latest updates": the notes in the page are written by hand; this brings their dates up to date.
// When a project has changed since its note, the card says so and moves up. If GitHub can't be
// reached, the page keeps the notes as they are.
{
  const section = document.getElementById('updates');
  const grid = section.querySelector('.updates');
  const lang = document.documentElement.lang.slice(0, 2);
  const API = 'https://api.github.com/';
  // repository: [name, article, publishes versions]
  const PROJECTS = {
    Orbish: ['Orbish', 'orbish', true],
    'The-auditor': ['The auditor', 'auditor'],
    'Entre-lineas': ['Entre líneas', 'entrelineas'],
    Tollgate: ['Tollgate', 'tollgate'],
    Cyberdeck: ['Cyberdeck', 'cyberdeck'],
    Chimedes: ['Chimedes', 'chimedes', true],
    Parkway: ['Parkway', 'parkway', true],
    Guajiragua: ['Guajiragua', 'guajiragua'],
    Battiolab: ['Battiolab', 'battiolab', true],
  };
  const TEXT = {
    en: {
      version: (v) => `Version ${v} is out`,
      code: 'New changes to the code',
      months: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
    },
    es: {
      version: (v) => `Ya salió la versión ${v}`,
      code: 'Cambios nuevos en el código',
      months: 'ene feb mar abr may jun jul ago sep oct nov dic',
    },
    zh: { version: (v) => `${v} 版已发布`, code: '代码有新的更新' },
  }[lang];

  const day = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }); // 2026-12-24
  const show = (d) => {
    const [y, m, n] = d.split('-');
    return TEXT.months ? `${+n} ${TEXT.months.split(' ')[m - 1]} ${y}` : `${y}.${m}.${n}`;
  };

  async function get(path) {
    const key = 'gh:' + path;
    try {
      const kept = JSON.parse(sessionStorage.getItem(key));
      if (kept && Date.now() - kept.at < 36e5) return kept.data;
    } catch {
      /* private window */
    }
    const r = await fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    const data = await r.json();
    try {
      sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
    } catch {
      /* private window */
    }
    return data;
  }

  async function refresh() {
    const all = await get('users/bfailach/repos?per_page=100&sort=pushed');
    const cards = new Map([...grid.children].map((c) => [c.dataset.repo, c]));
    const news = all
      .filter((r) => PROJECTS[r.name])
      .map((r) => ({ repo: r.name, date: day(r.pushed_at), card: cards.get(r.name) }))
      .map((n) => ({ ...n, date: n.card && n.card.dataset.date > n.date ? n.card.dataset.date : n.date }))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.card ? 1 : 0) - (a.card ? 1 : 0))
      .slice(0, 6);
    if (news.length < 6) return;
    const made = await Promise.all(
      news.map(async ({ repo, date, card }) => {
        if (card && card.dataset.date === date) return card; // nothing new since the note was written
        const [name, page, versions] = PROJECTS[repo];
        const fresh = card || grid.children[0].cloneNode(true);
        let text = TEXT.code;
        if (versions) {
          const release = await get(`repos/bfailach/${repo}/releases/latest`).catch(() => null);
          const out = release && day(release.published_at);
          if (out && (!card || out > card.dataset.date) && out >= day(Date.now() - 30 * 864e5))
            text = TEXT.version(release.tag_name.replace(/^v/, ''));
        }
        fresh.dataset.repo = repo;
        fresh.dataset.date = date;
        fresh.querySelector('time').dateTime = date;
        fresh.querySelector('time').textContent = show(date);
        fresh.querySelector('h3 a').textContent = name;
        fresh.querySelector('h3 a').href = page + '.html';
        fresh.querySelector('p').textContent = text;
        return fresh;
      }),
    );
    grid.replaceChildren(...made);
  }

  // ask GitHub only when the reader gets near this part of the page
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      refresh().catch(() => {});
    },
    { rootMargin: '600px' },
  );
  near.observe(section);
}
