// The auditor's face, drawn pixel by pixel from the project's own Portrait.tsx: 32 by 29.
const P = (d) => new Path2D(d);
const HEAD = [
  ['#80808C', P('M9 0h7v1h-7zM16 0h7v1h-7zM6 1h3v1h-3zM23 1h3v1h-3zM4 2h2v1h-2zM26 2h2v1h-2zM3 3h1v10h-1zM28 3h1v10h-1z')],
  [
    '#EDEDED',
    P(
      'M8 5h8v1h-8zM16 5h8v1h-8zM7 6h9v1h-9zM16 6h9v1h-9zM6 7h10v5h-10zM16 7h10v5h-10zM5 12h11v1h-11zM16 12h11v1h-11zM3 13h13v6h-13zM16 13h13v6h-13zM3 19h13v4h-13zM16 19h13v4h-13zM4 23h12v2h-12zM16 23h12v2h-12zM5 25h11v1h-11zM16 25h11v1h-11zM6 26h10v1h-10zM16 26h10v1h-10zM7 27h9v1h-9zM16 27h9v1h-9zM8 28h8v1h-8zM16 28h8v1h-8zM1 13h2v1h-2zM29 13h2v1h-2zM0 14h2v4h-2zM30 14h2v4h-2zM2 17h1v1h-1zM29 17h1v1h-1zM1 18h2v1h-2zM29 18h2v1h-2zM18 1h2v1h-2zM21 1h2v1h-2zM17 2h1v1h-1zM20 2h1v1h-1zM16 3h1v1h-1zM19 3h1v1h-1z',
    ),
  ],
  [
    '#ACACB4',
    P(
      'M14 13h1v5h-1zM17 13h1v5h-1zM9 17h3v1h-3zM20 17h3v1h-3zM3 20h1v3h-1zM28 20h1v3h-1zM4 23h1v2h-1zM27 23h1v2h-1zM5 25h1v1h-1zM26 25h1v1h-1zM6 26h1v1h-1zM25 26h1v1h-1zM7 27h1v1h-1zM24 27h1v1h-1zM8 28h8v1h-8zM16 28h8v1h-8zM15 27h1v1h-1zM16 27h1v1h-1z',
    ),
  ],
  [
    '#0B0B0D',
    P(
      'M10 5h6v1h-6zM16 5h6v1h-6zM13 6h3v1h-3zM16 6h3v1h-3zM12 18h2v1h-2zM18 18h2v1h-2zM11 19h5v1h-5zM16 19h5v1h-5zM9 20h7v1h-7zM16 20h7v1h-7zM7 21h9v2h-9zM16 21h9v2h-9z',
    ),
  ],
];
const SHUT = P('M7 15h6v1h-6zM19 15h6v1h-6z');
// brows and mouth, then eyes
const LOOKS = {
  neutral: [
    P(
      'M6 10h7v1h-7zM19 10h7v1h-7zM6 11h9v1h-9zM17 11h9v1h-9zM11 12h4v1h-4zM17 12h4v1h-4zM7 23h4v1h-4zM21 23h4v1h-4zM13 24h3v1h-3zM16 24h3v1h-3z',
    ),
    P('M7 14h6v1h-6zM19 14h6v1h-6zM9 15h3v1h-3zM20 15h3v1h-3z'),
  ],
  A: [
    P(
      'M8 8h4v1h-4zM20 8h4v1h-4zM6 9h7v1h-7zM19 9h7v1h-7zM6 20h2v1h-2zM24 20h2v1h-2zM6 19h1v1h-1zM25 19h1v1h-1zM9 23h1v1h-1zM22 23h1v1h-1zM9 24h7v1h-7zM16 24h7v1h-7zM10 25h6v1h-6zM16 25h6v1h-6zM12 26h4v1h-4zM16 26h4v1h-4z',
    ),
    P(
      'M9 12h3v1h-3zM20 12h3v1h-3zM12 13h1v1h-1zM19 13h1v1h-1zM8 13h3v1h-3zM21 13h3v1h-3zM8 14h5v1h-5zM19 14h5v1h-5zM9 15h3v1h-3zM20 15h3v1h-3z',
    ),
  ],
  B: [
    P(
      'M7 10h6v1h-6zM19 10h6v1h-6zM6 11h7v1h-7zM19 11h7v1h-7zM6 20h2v1h-2zM24 20h2v1h-2zM6 19h1v1h-1zM25 19h1v1h-1zM10 24h2v1h-2zM20 24h2v1h-2zM12 25h4v1h-4zM16 25h4v1h-4z',
    ),
    P('M8 14h5v1h-5zM19 14h5v1h-5zM9 15h3v1h-3zM20 15h3v1h-3z'),
  ],
  C: [
    P('M6 10h7v1h-7zM6 11h9v1h-9zM11 12h4v1h-4zM19 8h5v1h-5zM19 9h7v1h-7zM7 23h4v1h-4zM21 23h4v1h-4zM12 25h4v1h-4zM16 24h4v1h-4z'),
    P('M7 14h6v1h-6zM9 15h3v1h-3zM19 12h6v1h-6zM20 13h3v3h-3z'),
  ],
  D: [
    P(
      'M6 9h3v1h-3zM23 9h3v1h-3zM6 10h5v1h-5zM21 10h5v1h-5zM8 11h6v1h-6zM18 11h6v1h-6zM11 12h4v1h-4zM17 12h4v1h-4zM13 13h2v1h-2zM17 13h2v1h-2zM6 22h1v1h-1zM25 22h1v1h-1zM6 23h4v1h-4zM22 23h4v1h-4zM6 24h2v1h-2zM24 24h2v1h-2zM13 24h3v1h-3zM16 24h3v1h-3zM11 25h2v1h-2zM19 25h2v1h-2z',
    ),
    P('M7 14h5v1h-5zM20 14h5v1h-5zM10 15h3v1h-3zM19 15h3v1h-3z'),
  ],
  F: [
    P(
      'M6 8h2v1h-2zM24 8h2v1h-2zM6 9h4v1h-4zM22 9h4v1h-4zM7 10h5v1h-5zM20 10h5v1h-5zM9 11h5v1h-5zM18 11h5v1h-5zM11 12h5v1h-5zM16 12h5v1h-5zM13 13h3v1h-3zM16 13h3v1h-3zM6 22h1v1h-1zM25 22h1v1h-1zM6 23h4v1h-4zM22 23h4v1h-4zM6 24h2v1h-2zM24 24h2v1h-2zM10 23h6v1h-6zM16 23h6v1h-6zM15 24h1v2h-1zM16 24h1v2h-1zM13 24h1v2h-1zM18 24h1v2h-1zM10 24h1v2h-1zM21 24h1v2h-1zM10 26h6v1h-6zM16 26h6v1h-6z',
    ),
    P(
      'M7 14h6v1h-6zM19 14h6v1h-6zM12 15h1v1h-1zM19 15h1v1h-1zM10 15h1v1h-1zM21 15h1v1h-1zM7 15h1v1h-1zM24 15h1v1h-1zM8 16h4v1h-4zM20 16h4v1h-4z',
    ),
  ],
};
export function face(g, mood, shut, x, y, s) {
  g.save();
  g.fillStyle = '#0B0B0D';
  g.fillRect(x - s, y - s, 34 * s, 31 * s);
  g.translate(x, y);
  g.scale(s, s);
  for (const [color, path] of HEAD) {
    g.fillStyle = color;
    g.fill(path);
  }
  g.fillStyle = '#0B0B0D';
  const [lines, eyes] = LOOKS[mood];
  g.fill(lines);
  g.fill(shut ? SHUT : eyes);
  g.restore();
}
