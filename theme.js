// Runs in <head>, before the first paint, so a dark page never shows light first.
{
  const root = document.documentElement;
  const read = () => {
    let night = null;
    try {
      night = JSON.parse(localStorage.getItem('night'));
    } catch (e) {}
    if (typeof night === 'boolean') return night;
    const viewer = root.dataset.theme;
    const h = new Date().getHours();
    return viewer ? viewer === 'dark' : h >= 19 || h < 6;
  };
  root.classList.toggle('night', read());
  // a page restored by the Back button may hold the older choice
  addEventListener('pageshow', (e) => {
    if (e.persisted) dispatchEvent(new CustomEvent('night', { detail: read() }));
  });
}
