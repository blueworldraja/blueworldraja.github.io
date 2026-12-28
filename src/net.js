// Play together with a 5-letter code. Browsers talk to each other directly (WebRTC); the free public PeerJS
// server only introduces them. One player hosts and passes messages on to the others.
// shortcut: no relay server, so some strict mobile networks cannot connect; add a TURN server if that happens often.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'bluwrld-knp-', MAX = 3;
const random = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => LETTERS[v % LETTERS.length]).join('');
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const POSES = ['idle', 'walk', 'sit', 'scream', 'dance', 'vomit', 'fall', 'swim', 'fly', 'lift', 'pull', 'shock', 'cover', 'laugh', 'murga', 'jump', 'duck', 'guard'];
const HITS = ['slap', 'punch', 'kick'];
// Chat text: one line, no control or text-direction characters, at most 100 letters. Never stored anywhere.
export const cleanText = s => typeof s === 'string' ? [...s.slice(0, 400).replace(/[\p{Cc}\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]+/gu, ' ').trim()].slice(0, 100).join('') : '';
// Messages come from someone else's computer: keep only known fields with sane values, else drop the message.
export function cleanMessage(m, heroes) {
  if (!m || typeof m !== 'object') return null;
  const i = String(m.i ?? '').slice(0, 12), num = (v, a) => Number.isFinite(v) && Math.abs(v) <= a, str = v => typeof v === 'string' ? v.slice(0, 20) : null;
  if (m.t === 's') return num(m.x, 400) && num(m.y, 60) && num(m.z, 400) && num(m.w, 1e4) && num(m.v, 30) && Number.isInteger(m.h) && m.h >= 0 && m.h < heroes && POSES.includes(m.p)
    ? { t: 's', i, n: (str(m.n) || 'Player').trim().slice(0, 14) || 'Player', h: m.h, x: m.x, y: m.y, z: m.z, w: m.w, v: m.v, p: m.p, r: str(m.r), c: m.c === 1 ? 1 : 0, e: Number.isInteger(m.e) && m.e >= 0 && m.e < 16 ? m.e : 0 } : null;
  if (m.t === 'board') return str(m.r) ? { t: 'board', i, r: str(m.r) } : null;
  if (m.t === 'pant' || m.t === 'five') return str(m.to) ? { t: m.t, i, to: str(m.to) } : null;
  if (m.t === 'hit') return HITS.includes(m.k) ? { t: 'hit', i, to: str(m.to), k: m.k } : null;
  if (m.t === 'chat') { const x = cleanText(m.x); return str(m.to) && x ? { t: 'chat', i, to: str(m.to), x } : null; }
  if (m.t === 'splash') return num(m.x, 400) && num(m.z, 400) ? { t: 'splash', i, x: m.x, z: m.z } : null;
  if (m.t === 'bye' || m.t === 'full' || m.t === 'hi') return { t: m.t, i };
  return null;
}

export function connect({ code, heroes, onMessage, onStatus }) {
  const host = !code, links = new Map(); let ws, beat, closed = false, me = 'host'; code ||= random(5);
  const token = random(10), myId = host ? null : PREFIX + 'g-' + random(10), status = (kind, text) => { if (!closed) onStatus(kind, text, code); };
  const signal = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  const post = (l, m) => { if (l.ch?.readyState === 'open' && l.ch.bufferedAmount < 65536) l.ch.send(JSON.stringify(m)); };
  const pass = m => links.forEach(o => { if (o.ready && o.id === m.to) post(o, m); }); // chat goes only to the player it is for
  const drop = l => { if (links.get(l.peer) !== l) return; links.delete(l.peer); clearTimeout(l.timer); l.pc.close(); if (!l.ready || closed) return; if (host) { const bye = { t: 'bye', i: l.id }; onMessage(bye); links.forEach(o => post(o, bye)); } else { onMessage({ t: 'end' }); close(); onStatus('off', 'The host left the game.', code); } };
  function link(peer, cid) {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }), l = { peer, cid, pc, id: random(6), ice: [] }; links.set(peer, l);
    pc.onicecandidate = e => { if (e.candidate) signal({ type: 'CANDIDATE', dst: peer, payload: { candidate: e.candidate, type: 'data', connectionId: cid } }); };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) { if (!host && !l.ready) fail(); else drop(l); } };
    pc.ondatachannel = e => use(l, e.channel);
    l.timer = setTimeout(() => { if (!l.ready) host ? drop(l) : fail(); }, 20000);
    return l;
  }
  const fail = () => { status('off', 'Could not connect. Check the code, or try another network.'); close(); };
  function use(l, ch) {
    l.ch = ch;
    ch.onopen = () => {
      clearTimeout(l.timer); l.ready = true;
      if (host && [...links.values()].filter(o => o.ready).length > MAX) { post(l, { t: 'full' }); l.ready = false; setTimeout(() => drop(l), 500); return; }
      if (host) post(l, { t: 'hi', i: l.id }); else { status('on', 'Connected.'); ws?.close(); }
    };
    ch.onclose = () => drop(l);
    ch.onmessage = e => {
      if (!l.ready || typeof e.data !== 'string' || e.data.length > 600) return;
      let m; try { m = cleanMessage(JSON.parse(e.data), heroes); } catch { return; } if (!m) return;
      if (host) { if (['bye', 'full', 'hi'].includes(m.t)) return; m.i = l.id; if (m.t === 'chat' && m.to !== 'host') return pass(m); links.forEach(o => { if (o !== l && o.ready) post(o, m); }); } // the host stamps who it came from
      else if (m.t === 'hi') { me = m.i; return; } else if (m.t === 'full') { status('off', 'This game is full (4 players).'); return close(); }
      onMessage(m);
    };
  }
  async function signalled({ type, src, payload: p }) {
    if (type === 'ID-TAKEN') { code = random(5); ws.onclose = null; ws.close(); return open(); }
    if (type === 'OPEN') {
      if (host) return status('host', 'Waiting for friends.');
      const l = link(PREFIX + code, 'dc_' + random(8)); use(l, l.pc.createDataChannel('game')); await l.pc.setLocalDescription(await l.pc.createOffer());
      return signal({ type: 'OFFER', dst: l.peer, payload: { sdp: l.pc.localDescription, type: 'data', connectionId: l.cid, label: l.cid, reliable: true, serialization: 'json' } });
    }
    if (type === 'EXPIRE' && !host) { status('off', 'No game found with this code.'); return close(); }
    if (type === 'OFFER' && host && p?.sdp && !links.has(src) && links.size < 8) {
      const l = link(src, p.connectionId); await l.pc.setRemoteDescription(p.sdp); await l.pc.setLocalDescription(await l.pc.createAnswer());
      signal({ type: 'ANSWER', dst: src, payload: { sdp: l.pc.localDescription, type: 'data', connectionId: l.cid } }); return flush(l);
    }
    const l = links.get(src); if (!l) return;
    if (type === 'ANSWER' && !host) { await l.pc.setRemoteDescription(p.sdp); flush(l); }
    if (type === 'CANDIDATE' && p?.candidate) { l.ice.push(p.candidate); if (l.pc.remoteDescription) flush(l); }
  }
  const flush = l => { for (const c of l.ice.splice(0)) l.pc.addIceCandidate(c).catch(() => {}); };
  function open() {
    status('wait', host ? 'Making a code…' : 'Joining…'); clearInterval(beat);
    ws = new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${host ? PREFIX + code : myId}&token=${token}&version=1.5.4`);
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } signalled(m).catch(() => { if (!host) fail(); }); };
    ws.onclose = () => { clearInterval(beat); if (closed) return; if (host) setTimeout(() => { if (!closed) open(); }, 3000); else if (![...links.values()].some(l => l.ready)) fail(); };
    beat = setInterval(() => signal({ type: 'HEARTBEAT' }), 5000);
  }
  function close() { closed = true; clearInterval(beat); ws?.close(); for (const l of [...links.values()]) { clearTimeout(l.timer); l.pc.close(); } links.clear(); }
  open();
  return { send: m => host && m.t === 'chat' ? pass({ ...m, i: 'host' }) : links.forEach(l => { if (l.ready) post(l, host ? { ...m, i: 'host' } : m); }), close, get id() { return me; }, get live() { return !closed && [...links.values()].some(l => l.ready); } };
}
