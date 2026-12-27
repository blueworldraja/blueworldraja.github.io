// A group photo with the gang, framed and ready to save or share.
import * as THREE from 'three';
import { drawLogo } from './world.js';
import { blocked } from './collide.js';

export function startPhoto({ g, me, friends, scene, renderer, audio, score, $, night, lock }) {
  let file = null, url = '', got = 0;
  function snap() {
    if (g.mode !== 'walk' || g.water || g.hop) { audio.sfx('no'); return; } audio.sfx('click'); got = document.activeElement;
    const P = me.pos, open = a => [2.6, 1.8, 1].every(d => !blocked(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, .3)), a = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, 3.1].map(o => me.yaw + o).find(open) ?? me.yaw, s = Math.sin(a), c = Math.cos(a), gang = [me, ...friends.filter(f => f.root.parent === scene && !f.held && !(f.stun > 0))], old = gang.map(p => [p.pos.clone(), p.yaw, p.pose]);
    gang.forEach((p, i) => { const x = [0, .62, -.62, 1.15, -1.15][i], b = [0, .1, .1, .42, .42][i]; if (i && blocked(P.x + x * c - b * s, P.z - x * s - b * c, .2)) return; p.pos.set(P.x + x * c - b * s, P.y, P.z - x * s - b * c); p.yaw = a - x * .18; p.root.rotation.y = p.yaw; p.pose = i % 2 ? 'laugh' : 'idle'; for (let k = 0; k < 8; k++) p.update(.05, i * 1.7); p.root.updateMatrixWorld(true); });
    const cam = new THREE.PerspectiveCamera(46, 4 / 3, .1, 900), size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(); cam.position.set(P.x + s * 3, P.y + 1.55, P.z + c * 3); cam.lookAt(P.x, P.y + 1.3, P.z);
    renderer.setPixelRatio(1); renderer.setSize(1024, 768, false); const e = renderer.toneMappingExposure; if (night()) renderer.toneMappingExposure = e * 1.9; renderer.render(scene, cam); renderer.toneMappingExposure = e; // a camera flash, near enough
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 1080; cv.height = 960; x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 1080, 960); x.drawImage(renderer.domElement, 28, 28, 1024, 768); const logo = document.createElement('canvas'); logo.width = 400; logo.height = 300; drawLogo(logo.getContext('2d'), 400, 300); x.drawImage(logo, 850, 800, 200, 150);
    x.fillStyle = '#c4161c'; x.font = '900 46px system-ui'; x.fillText('Blue World Ka Raja', 40, 868); x.fillStyle = '#10203a'; x.font = '600 28px system-ui'; x.fillText(`${$('who').textContent === 'You' ? '' : $('who').textContent + ', '}Kanpur  ₹${g.money}  ${g.points} points`, 40, 918);
    renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); gang.forEach((p, i) => { p.pos.copy(old[i][0]); p.yaw = old[i][1]; p.root.rotation.y = p.yaw; p.pose = old[i][2]; });
    cv.toBlob(b => { file = new File([b], 'blue-world-ka-raja.jpg', { type: 'image/jpeg' }); URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('photoimg').src = url; $('photo').hidden = false; g.freePointer = true; document.exitPointerLock?.(); $('photosave').focus(); if (!g.photoed) { g.photoed = true; score(20, 'Group photo!'); } }, 'image/jpeg', .9);
  }
  const shut = () => { $('photo').hidden = true; g.freePointer = false; got?.focus?.(); lock(); };
  $('photosave').onclick = async () => { if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [file], text: 'Blue World Ka Raja: ' + location.origin + location.pathname }); } catch { /* closed the share sheet */ } } else { const l = document.createElement('a'); l.href = url; l.download = file.name; l.click(); } };
  $('photoshut').onclick = shut; return { snap, shut };
}
