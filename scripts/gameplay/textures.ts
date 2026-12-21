import * as T from "three";
export const sunlight = new T.Vector3(0.51, 0.42, -1).normalize();
function texture(url: string) {
  const tex = new T.TextureLoader().load(url);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export const stone = texture("STONE_URL");
stone.wrapS = stone.wrapT = T.RepeatWrapping;
export const fishMap = texture("FISH_URL");
const gravel = texture("GRAVEL_URL");
const bumps = new T.TextureLoader().load("PEBBLES_URL");
export function gravelBed(width: number, length: number) {
  gravel.wrapS = gravel.wrapT = bumps.wrapS = bumps.wrapT = T.RepeatWrapping;
  const plane = new T.PlaneGeometry(width, length).rotateX(-Math.PI / 2);
  const uv = plane.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) * width) / 2.8, (uv.getY(i) * length) / 2.8);
  return new T.Mesh(
    plane,
    new T.MeshStandardMaterial({
      map: gravel,
      normalMap: bumps,
      roughness: 0.7,
    }),
  );
}
