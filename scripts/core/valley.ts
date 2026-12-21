import { narrows, openness } from "./run";
export { openness };
export const channel = 12.3;
export function shore(d: number) {
  return (
    channel +
    openness(d) * (58 + 9 * Math.sin(d * 0.045) + 5 * Math.sin(d * 0.13))
  );
}
// WHY: the estuary climbs gently upstream, so the far school stays in sight.
export const incline = 0.05;
export function rise(ahead: number, d: number) {
  const a = Math.max(0, ahead - 16);
  return (openness(d) * incline * a * a) / (a + 24);
}
export const valleyShader = `
float openness(float d){return 1.-smoothstep(${narrows[0]}.,${narrows[1]}.,d);}
float widening(float d){return openness(d)*(58.+9.*sin(d*.045)+5.*sin(d*.13));}
float rise(float ahead,float vista){float a=max(0.,ahead-16.);return vista*${incline}*a*a/(a+24.);}
`;
