export const reliefNormal = `
  #include <normal_fragment_maps>
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 slope = dFdx(relief) * cross(dy, normal) + dFdy(relief) * cross(normal, dx);
  float areaScale = dot(dx, cross(dy, normal));
  normal = normalize(normal - slope * sign(areaScale) / max(abs(areaScale), 1e-8));
`
