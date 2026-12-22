export const noise = `
  float seed(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.103,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float grain(vec2 p) {
    vec2 k = floor(p), f = fract(p);
    f *= f * (3. - 2. * f);
    return mix(mix(seed(k),seed(k + vec2(1.,0.)),f.x),
               mix(seed(k + vec2(0.,1.)),seed(k + 1.),f.x), f.y) - .5;
  }
`

export const reliefNormal = `
  #include <normal_fragment_maps>
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 slope = dFdx(relief) * cross(dy, normal) + dFdy(relief) * cross(normal, dx);
  float areaScale = dot(dx, cross(dy, normal));
  normal = normalize(normal - slope * sign(areaScale) / max(abs(areaScale), 1e-8));
`

export const soilNormal = `
  ${reliefNormal}
  vec3 grainNormal = mat3(viewMatrix) * vec3(pebbles.x, 0., pebbles.y);
  normal = normalize(normal + (grainNormal - normal * dot(normal, grainNormal)) * scatter);
`
