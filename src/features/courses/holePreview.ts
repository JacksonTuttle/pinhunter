const radius = 6378137;
const rad = Math.PI / 180;
// A square USGS Web Mercator export. Overscan covers the corners after rotating tee-up.
export function holePreview([way, ...pairs]: number[]) {
  const points = Array.from({ length: pairs.length / 2 }, (_, i) => ({
    east: radius * pairs[i * 2 + 1]! * rad,
    north: radius * Math.asinh(Math.tan(pairs[i * 2]! * rad)),
  }));
  const start = points[0]!,
    end = points.at(-1)!;
  const angle = -Math.atan2(end.east - start.east, end.north - start.north);
  const x = (start.east + end.east) / 2,
    y = (start.north + end.north) / 2;
  const extent = Math.max(...points.map((p) => Math.hypot(p.east - x, p.north - y)));
  const scale = Math.SQRT2;
  const half = extent * 1.32 * scale;
  const box = [x - half, y - half, x + half, y + half].map((n) => n.toFixed(2)).join(',');
  const path = points.map(({ east, north }) => ({
    x: 200 + (200 * scale * ((east - x) * Math.cos(angle) + (north - y) * Math.sin(angle))) / half,
    y: 200 + (200 * scale * ((east - x) * Math.sin(angle) - (north - y) * Math.cos(angle))) / half,
  }));
  return {
    way,
    angle,
    scale,
    path,
    uri: `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=${box}&bboxSR=3857&imageSR=3857&size=768,768&format=jpg&f=image`,
    earth: `https://earth.google.com/web/@${Math.atan(Math.sinh(y / radius)) / rad},${x / radius / rad},0a,${Math.round(extent * 2)}d,35y,${(-angle / rad + 360) % 360}h,30t,0r`,
  };
}
