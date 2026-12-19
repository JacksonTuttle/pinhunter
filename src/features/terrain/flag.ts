// Screen-space offsets from the cup, drawn with the terrain camera in the same GL frame.
// Match mesh.ts's solid-color vertex format (negative red channel).
export function flagVertices() {
  type Color = readonly [number, number, number];
  type Point = readonly [number, number];
  const navy: Color = [0.04, 0.1, 0.14],
    gold: Color = [1, 0.8, 0.29],
    white: Color = [1, 1, 0.98];
  const vertices: number[] = [];
  function triangle(color: Color, ...points: [Point, Point, Point]) {
    for (const [x, y] of points) vertices.push(x, y, 0, -color[0], color[1], color[2]);
  }
  function disk(rx: number, ry: number, color: Color) {
    const edge = (n: number): Point => [
      rx * Math.cos((Math.PI * n) / 12),
      ry * Math.sin((Math.PI * n) / 12),
    ];
    for (let n = 0; n < 24; n++) triangle(color, [0, 0], edge(n), edge(n + 1));
  }
  function pole(r: number, color: Color) {
    triangle(color, [-r, 0], [r, 0], [-r, 26]);
    triangle(color, [r, 0], [r, 26], [-r, 26]);
  }
  disk(10, 5, gold);
  disk(8, 3.5, navy);
  pole(2, navy);
  pole(1, white);
  triangle(navy, [0, 27], [20, 21], [0, 13]);
  triangle(gold, [1, 25.5], [17, 21], [1, 15]);
  disk(3, 2.5, gold);
  return new Float32Array(vertices);
}
