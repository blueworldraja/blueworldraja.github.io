// How the whole picture looks: colour grading, haze towards the sun, ground that never repeats, wet ground in rain, and blur at speed.
import * as THREE from 'three';
import { tide } from './world.js';
import { boxes, circles } from './collide.js';
const C = THREE.ShaderChunk;
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping( color ); float l = dot( c, vec3( .2126, .7152, .0722 ) );
  c = max( mix( vec3( l ), c, 1.14 ), 0. ); c = mix( c, c * c * ( 3. - 2. * c ), .22 );
  return saturate( c * mix( vec3( .95, 1., 1.07 ), vec3( 1.04, 1., .95 ), smoothstep( 0., .7, l ) ) ); }`); // richer colour, cool shadows, warm light
C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 haze = fogColor;
#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
  haze += directionalLights[ 0 ].color * .055 * pow( max( dot( - normalize( vViewPosition ), directionalLights[ 0 ].direction ), 0. ), 4. );
#endif
gl_FragColor.rgb = mix( gl_FragColor.rgb, haze, fogFactor );`);

export const wet = { value: 0 };
const N = 128, cell = (n, s) => Array.from({ length: n * n }, (_, i) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }), px = new Uint8Array(N * N * 4), soft = t => t * t * (3 - 2 * t);
[4, 8, 16, 32].forEach((n, o) => { const g = cell(n, o + 1); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, a = soft(u - i), b = soft(v - j), i1 = (i + 1) % n, j1 = (j + 1) % n; px[(y * N + x) * 4] += 136 / 2 ** o * ((g[j * n + i] * (1 - a) + g[j * n + i1] * a) * (1 - b) + (g[j1 * n + i] * (1 - a) + g[j1 * n + i1] * a) * b); } });
const cloudy = new THREE.DataTexture(px, N, N); cloudy.wrapS = cloudy.wrapT = THREE.RepeatWrapping; cloudy.magFilter = THREE.LinearFilter; cloudy.minFilter = THREE.LinearMipmapLinearFilter; cloudy.generateMipmaps = true; cloudy.needsUpdate = true;
const contact = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, SPAN = [-150, -250, 310, 330]; contact.value.needsUpdate = true;
export function buildContact() { // soft dark edge on the ground round everything that stands on it, drawn once from the collision shapes
  const n = 1024, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = n; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.scale(n / SPAN[2], n / SPAN[3]); g.translate(-SPAN[0], -SPAN[1]); g.fillStyle = g.strokeStyle = g.shadowColor = '#fff'; g.shadowBlur = 7;
  for (const b of boxes) if (b.h > .3) g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
  for (const o of circles) if (!o.move && o.h > .3) { g.beginPath(); g.ellipse(o.x, o.z, o.r, o.rz, 0, 0, 7); if (o.rim) { g.lineWidth = o.rim * 2; g.globalAlpha = .4; g.stroke(); g.globalAlpha = 1; } else g.fill(); }
  contact.value = new THREE.CanvasTexture(c); contact.value.flipY = false;
}
// kind: 'ground' (puddles, contact shadow), 'wall' (dirt at the foot, rain streaks), 'part' (scuffs that stay on things that move)
export function weathered(m, kind) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { cloudy: { value: cloudy }, tide, wet, contact });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', `#include <project_vertex>\nvAt = ${kind === 'part' ? 'transformed' : '(modelMatrix * vec4(transformed, 1.)).xyz'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform sampler2D cloudy, contact; uniform float tide, wet;')
      .replace('#include <color_fragment>', `#include <color_fragment>
float pool = 0.;
` + (kind === 'part' ? `float scuff = texture2D(cloudy, (vAt.xy + vAt.zx * .8) / 1.9).r, speck = texture2D(cloudy, (vAt.zy - vAt.xz * .6) / .37).r;
diffuseColor.rgb *= .8 + scuff * .28 + speck * .14; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.72, .64, .55), smoothstep(.6, .72, scuff * .65 + speck * .35) * .55);`
      : `vec2 at = vAt.xz + vAt.y * .7; float worn = texture2D(cloudy, at / 31.).r, fine = texture2D(cloudy, at.yx / 7.3).r, shade = smoothstep(.42, .62, texture2D(cloudy, vAt.xz / 210. + vec2(tide * .0032, tide * .0011)).r);
diffuseColor.rgb *= (.7 + worn * .4 + fine * .22) * mix(vec3(1.04, 1., .95), vec3(.96, 1., 1.03), worn) * (1. - shade * .2);
` + (kind === 'ground' ? `pool = wet * smoothstep(.5, .6, worn * .7 + fine * .3); diffuseColor.rgb *= 1. - wet * .3 - pool * .22;
diffuseColor.rgb *= 1. - .5 * texture2D(contact, (vAt.xz - vec2(${SPAN[0]}., ${SPAN[1]}.)) / vec2(${SPAN[2]}., ${SPAN[3]}.)).r;`
      : `float run = texture2D(cloudy, vec2((vAt.x + vAt.z) / 2.3, vAt.y / 34.)).r; diffuseColor.rgb *= 1. - smoothstep(.56, .78, run) * .12; diffuseColor.rgb *= mix(vec3(.62, .57, .5), vec3(1.), smoothstep(-.1, .9 + fine * .5, vAt.y)) * (1. - wet * .2);`)))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = ${kind === 'part' ? 'clamp(roughnessFactor + (scuff - .5) * .5, .05, 1.) * (1. - wet * .4)' : 'mix(roughnessFactor * (1. - wet * .35), .04, pool)'};`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, pool));');
  };
  m.customProgramCacheKey = () => 'worn' + kind;
}

// The sky: blue that pales to the horizon, a sun with a glow, and thick clouds that drift, worked out by stepping through a layer of noise.
export function buildSky(scene, sunDir, few) {
  const u = { cloudy: { value: cloudy }, tide, sunDir: { value: sunDir }, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunny: { value: new THREE.Color() }, cover: { value: .5 }, dark: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .99999; }',
    fragmentShader: `varying vec3 d; uniform sampler2D cloudy; uniform float tide, cover, dark; uniform vec3 sunDir, top, low, sunny;
float puff(vec3 p, float fine) { vec2 q = p.xz + vec2(tide * .006, tide * .002); float n = texture2D(cloudy, q * .16).r * .56 + texture2D(cloudy, q * .47 + .3).r * .33 + (fine > 0. ? texture2D(cloudy, q * .9 + p.y).r * .11 : .055); float h = (p.y - 1.) / .5; return clamp((n - (1. - cover)) * 13. - abs(h - .3) * abs(h - .3) * 3.2, 0., 1.); }
void main() { vec3 r = normalize(d); float up = max(r.y, 0.), s = max(dot(r, sunDir), 0.);
  vec3 c = mix(low * vec3(.8, .92, 1.), top, pow(up, .34)); c += sunny * (.05 * pow(s, 6.) + .22 * pow(s, 90.) + 6. * smoothstep(.9994, .9998, s) * (1. - dark));
  if (dark > .01) { vec3 g = floor(r * 190.); float k = fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 43758.5); c += vec3(.8, .88, 1.) * step(.9975, k) * dark * smoothstep(.05, .3, up) * (.35 + .65 * fract(k * 991.)) * (1. - smoothstep(.2, .5, length(fract(r * 190.) - .5))); }
  if (r.y > .03) { float far = 1. / r.y, a = 0., t = 0.; vec3 sum = vec3(0.); float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
    for (int i = 0; i < ${few ? 5 : 11}; i++) { t = (1. + .5 * (float(i) + j) / ${few ? 5 : 11}.) * far; vec3 p = r * t; float n = puff(p, 1.); if (n > .01) { float lit = exp(-1.6 * puff(p + sunDir * .13, 0.) - .7 * puff(p + sunDir * .3, 0.)); vec3 col = mix(low * .62 + top * .2, sunny * .3 + low * .5, lit) * (.8 + .35 * (p.y - 1.) / .5) + sunny * .12 * pow(s, 8.) * lit; float o = n * ${few ? '.62' : '.38'} * (1. - a); sum += col * o; a += o; } }
    a *= exp(-far * .13) * smoothstep(.03, .12, r.y); c = mix(c, sum / max(a / (exp(-far * .13) * smoothstep(.03, .12, r.y)), .001), a); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); scene.background = new THREE.Color('#8fb4d4'); return u;
}

export function buildBlur(renderer) { // the edges of the picture streak when you go fast; costs nothing at rest
  const size = new THREE.Vector2(), k = { value: 0 }, map = { value: null }, scene = new THREE.Scene(), cam = new THREE.Camera(); let amount = 0;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map, k }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float k; void main() { vec2 d = u - .5; float r = smoothstep(.22, .75, length(d)), j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); vec3 c = vec3(0.); for (int i = 0; i < 10; i++) c += texture2D(map, u - d * r * k * (float(i) + j) / 10.).rgb; gl_FragColor = vec4(c / 10. * (1. - r * k * .5), 1.); }` })); quad.frustumCulled = false; scene.add(quad);
  return (dt, speed) => {
    amount += (speed - amount) * (1 - Math.exp(-dt * 5)); if (amount < .04) return; k.value = amount * .16; renderer.getDrawingBufferSize(size);
    if (map.value?.image.width !== size.x || map.value.image.height !== size.y) { map.value?.dispose(); map.value = new THREE.FramebufferTexture(size.x, size.y); map.value.minFilter = map.value.magFilter = THREE.LinearFilter; }
    renderer.copyFramebufferToTexture(map.value); renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = true;
  };
}
