/** Pick lng/lat on the globe surface (terrain or ellipsoid fallback). */
export function pickGroundLngLat(viewer: any, screenPos: any): [number, number] | null {
  const C = window.Cesium;
  const ray = viewer.camera.getPickRay(screenPos);
  if (!ray) return null;

  const ellipsoid = viewer.scene.globe.ellipsoid;
  let cartesian = viewer.scene.globe.pick(ray, viewer.scene);
  if (!cartesian) {
    const hit = C.IntersectionTests.rayEllipsoid(ray, ellipsoid);
    if (!hit) return null;
    cartesian = C.Ray.getPoint(ray, hit.start, new C.Cartesian3());
  }

  const cart = C.Cartographic.fromCartesian(cartesian);
  return [C.Math.toDegrees(cart.longitude), C.Math.toDegrees(cart.latitude)];
}
