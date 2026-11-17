// Vivid hues, ordered so neighbouring ids look very different.
const HUES = [243, 160, 345, 200, 275, 22, 180, 305, 220, 5];

function hashOf(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) % 997;
  return hash;
}

// A model code at the end of the name, such as C10; else initials.
function textOf(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const last = words[words.length - 1] || '';
  if (/^[A-Za-z]{1,3}\d{1,4}$/.test(last)) return last;
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2);
  return letters.toUpperCase();
}

// Colour number per product id; same-name products never share one.
export function tileColours(products) {
  const colours = new Map();
  const usedByName = new Map();
  for (const p of [...products].sort((a, b) => a.id - b.id)) {
    const used = usedByName.get(p.name) || new Set();
    let colour = p.id % HUES.length;
    // Taken by a product with the same name: move to the next free one.
    while (used.has(colour) && used.size < HUES.length) colour = (colour + 1) % HUES.length;
    used.add(colour);
    usedByName.set(p.name, used);
    colours.set(p.id, colour);
  }
  return colours;
}

// Stands in for a product image: gradient tile with initials.
export default function ProductTile({ colour, name, size = 40 }) {
  const hue = HUES[(colour ?? hashOf(name)) % HUES.length];
  const text = textOf(name);
  const style = {
    width: size,
    height: size,
    // Three or more characters need smaller letters to fit.
    fontSize: size * (text.length > 2 ? 0.3 : 0.36),
    background: `linear-gradient(135deg, hsl(${hue} 74% 40%), hsl(${hue + 14} 80% 30%))`,
  };
  return <span className="tile" style={style} aria-hidden="true">{text}</span>;
}
