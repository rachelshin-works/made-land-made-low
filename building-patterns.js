export const atlases = [
  { year: '1857', color: '#9000FF', categories: ['pink', 'yellow', 'green', 'blue', 'gray', 'none'] },
  { year: '1894', color: '#D9A8FF', categories: ['pink', 'yellow', 'green', 'blue', 'none'] },
];

// Use the atlas's color classification to choose the hatch geometry.
export const patterns = {
  pink: (x, y) => (x + y) % 8 < 3,
  yellow: (x, y) => (x - y + 16) % 8 < 3,
  green: (x, y) => (x + y) % 8 < 2 || (x - y + 16) % 8 < 2,
  blue: (x, y) => x % 8 < 3,
  gray: (x, y) => y % 8 < 3,
  none: (x, y) => x % 8 < 3 && y % 8 < 3,
};

export function createHatch(color, pattern) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.globalAlpha = 0.27;
  context.fillRect(0, 0, 16, 16);
  context.globalAlpha = 1;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (pattern(x, y)) context.fillRect(x, y, 1, 1);
    }
  }
  return context.getImageData(0, 0, 16, 16);
}

