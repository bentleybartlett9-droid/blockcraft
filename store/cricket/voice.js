// Talking to a friend while you play. The sound goes straight between the two headsets, set up over the link the match already has. Nothing is recorded.
import { STORE } from '../sports/edition.js';
const MIC = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };
const setup = () => window.peerjs?.util?.defaultConfig || { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
export const canTalk = () => !STORE && !!(navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection);
// 'granted', 'denied' or 'prompt'. Some browsers will not say.
export const micAllowed = async () => { try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch { return 'prompt'; } };
// Asks for the microphone, then lets go of it straight away. Returns '' if that is allowed, or why not.
export async function askMic() {
  if (!canTalk()) return 'This browser has no voice chat.';
  try { (await navigator.mediaDevices.getUserMedia(MIC)).getTracks().forEach(t => t.stop()); return ''; } catch (e) { return e.name === 'NotAllowedError' ? 'The browser was told not to share the microphone. Allow it in the site settings.' : e.name === 'NotFoundError' ? 'No microphone found.' : 'The microphone is busy in another app.'; }
}
// first: this side makes the offer. on: { change() }. The line stays silent until somebody turns their microphone on, and then only their side of it speaks.
export function openVoice(send, first, on) {
  let pc, line, mic, want = false, away = false, dead = false, turn = Promise.resolve(), early = [], loud = 1, heard = 0, again = 0, asks = 0; const out = new Audio(); out.autoplay = true;
  const say = m => { if (!dead) send({ k: 'vc', ...m }); }, inTurn = f => { turn = turn.then(() => { if (!dead) return f(); }).catch(e => console.warn('Voice:', e.message)); return turn; };
  const me = { theirs: false, note: '', get mine() { return !!mic; }, get live() { return pc?.connectionState === 'connected'; } };
  function build() {
    pc?.close(); early = []; line = null; const p = pc = new RTCPeerConnection(setup());
    p.onicecandidate = e => { if (e.candidate && p === pc) say({ ice: e.candidate.toJSON() }); };
    p.ontrack = e => { out.srcObject = new MediaStream([e.track]); play(); };
    p.onconnectionstatechange = () => { if (p !== pc || dead) return; if (p.connectionState === 'failed' && again++ < 4) { clearTimeout(asks); asks = setTimeout(() => { if (!dead) { if (first) offer(); else say({ ask: 1 }); } }, 1500); } if (p.connectionState === 'connected') again = 0; on.change(); };
  }
  const play = () => out.play?.()?.catch(() => addEventListener('pointerdown', play, { once: true }));
  const offer = () => inTurn(async () => { build(); line = pc.addTransceiver('audio', { direction: 'sendrecv' }); await plug(); await pc.setLocalDescription(await pc.createOffer()); say({ sdp: { type: 'offer', sdp: pc.localDescription.sdp } }); });
  const plug = async () => { if (line) await line.sender.replaceTrack(mic ? mic.getAudioTracks()[0] : null); if (mic) mic.getAudioTracks()[0].enabled = !away; };
  me.start = () => { if (first) { if (!pc) offer(); } else if (!pc) say({ ask: 1 }); };
  // Turning it on picks the microphone up, turning it off lets it go. Nobody can hear a microphone that is not open.
  me.speak = async yes => {
    want = !!yes; if (!want) { mic?.getTracks().forEach(t => t.stop()); mic = null; me.note = ''; }
    else if (!mic) { let m; try { m = await navigator.mediaDevices.getUserMedia(MIC); } catch { me.note = 'No microphone'; want = false; on.change(); return false; } if (dead || !want || mic) { m.getTracks().forEach(t => t.stop()); if (dead || !want) return false; } else { mic = m; me.note = ''; m.getAudioTracks()[0].onended = () => { if (mic === m) me.speak(false); }; } }
    say({ mic: want ? 1 : 0 }); if (want) me.start(); inTurn(plug); on.change(); return want;
  };
  me.away = yes => { away = yes; if (mic) mic.getAudioTracks()[0].enabled = !yes; }; // the headset is off: not a word until it is back on
  me.volume = v => { loud = v; out.volume = Math.min(1, Math.max(0, v)); out.muted = v <= 0; };
  me.talking = dt => { const s = me.live && me.theirs && loud > 0 && line?.receiver.getSynchronizationSources?.()[0]; if (s && s.audioLevel > 0.012 && performance.now() - s.timestamp < 400) heard = 0.45; else heard = Math.max(0, heard - dt); return heard > 0; };
  me.hear = m => {
    if (dead) return;
    if (m.mic !== undefined) { const was = me.theirs; me.theirs = !!m.mic; if (!me.theirs) heard = 0; if (was !== me.theirs) on.change(); }
    if (m.ask && first) offer();
    if (m.sdp && typeof m.sdp.sdp === 'string' && m.sdp.sdp.length < 20000) inTurn(async () => {
      if (!first && m.sdp.type === 'offer') { build(); await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp.sdp }); line = pc.getTransceivers()[0]; if (!line) return; line.direction = 'sendrecv'; await plug(); await pc.setLocalDescription(await pc.createAnswer()); say({ sdp: { type: 'answer', sdp: pc.localDescription.sdp } }); }
      else if (first && m.sdp.type === 'answer' && pc?.signalingState === 'have-local-offer') await pc.setRemoteDescription({ type: 'answer', sdp: m.sdp.sdp }); else return;
      for (const c of early.splice(0)) await pc.addIceCandidate(c).catch(() => {});
    });
    if (m.ice && typeof m.ice.candidate === 'string' && m.ice.candidate.length < 600) inTurn(async () => { if (pc?.remoteDescription) await pc.addIceCandidate(m.ice).catch(() => {}); else if (early.length < 40) early.push(m.ice); });
  };
  me.close = () => { dead = true; clearTimeout(asks); mic?.getTracks().forEach(t => t.stop()); mic = null; pc?.close(); out.srcObject = null; removeEventListener('pointerdown', play); };
  return me;
}
