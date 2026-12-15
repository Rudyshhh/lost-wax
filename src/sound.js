// All sound is made here, from oscillators and noise: a calm drone, the fire, wax pressed and dripping, clay patted and cracking, metal pouring.
// Every call takes an optional time, so the film can render the same sounds offline.
export function makeSound(ctx, dest) {
  let ac = null, out, wet, on = true, nb, roar, crackG, hiss, rumble; const hz = n => 69.3 * 2 ** (n / 12);   // the drone sits on C sharp
  const init = () => { if (ac) { ac.resume?.(); return; } ac = ctx || new AudioContext(); out = ac.createGain(); out.gain.value = on ? .9 : 0; out.connect(dest || ac.destination);
    const n = ac.sampleRate * 1.6, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); } const v = ac.createConvolver(); v.buffer = b; wet = ac.createGain(); wet.gain.value = .35; wet.connect(v).connect(out);
    nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); { const d = nb.getChannelData(0); let br = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; br = (br + .02 * w) / 1.02; d[i] = w * .5 + br * 3; } }
    // the drone: low strings that swell and fade slowly, like a tanpura heard from across the yard
    const drone = ac.createGain(); drone.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = .5; drone.connect(lp); lp.connect(out); lp.connect(wet);
    [[0, .5], [7, .32], [12, .4], [12.04, .25], [-12, .35], [19, .1]].forEach(([s, g], i) => { const o = ac.createOscillator(), a = ac.createGain(), l = ac.createOscillator(), la = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(s); a.gain.value = g * .05; l.frequency.value = .05 + i * .021; la.gain.value = g * .04; l.connect(la).connect(a.gain); o.connect(a).connect(drone); o.start(); l.start(); });
    drone.gain.linearRampToValueAtTime(.55, ac.currentTime + 5);
    // the fire: a low roar always there, louder near the hearth
    const loop = (f, q, type = 'lowpass') => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const p = ac.createBiquadFilter(); p.type = type; p.frequency.value = f; p.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(p).connect(g); g.connect(out); s.start(); return g; };
    roar = loop(380, .7); roar.connect(wet); hiss = loop(3200, .8, 'bandpass'); rumble = loop(140, .8); crackG = ac.createGain(); crackG.gain.value = .3; crackG.connect(out); crackG.connect(wet); };
  const T = w => w ?? ac.currentTime;
  const tone = (f, t0, d, g, type = 'sine', at = .005, to) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d); a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(g, t0 + at); a.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(a); a.connect(out); a.connect(wet); o.start(t0); o.stop(t0 + d + .05); return o; };
  const noise = (t0, d, g, f, q = 1, type = 'bandpass', at = .003, dst) => { const s = ac.createBufferSource(), p = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = nb; p.type = type; p.frequency.value = f; p.Q.value = q; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(g, t0 + at); a.gain.exponentialRampToValueAtTime(.0001, t0 + d); s.connect(p).connect(a); a.connect(dst || out); if (!dst) a.connect(wet); s.start(t0, Math.random() * 2); s.stop(t0 + d + .05); return p; };
  const P = {
    pick: t => { noise(t, .06, .25, 1800, 2); tone(520, t, .08, .05, 'triangle'); },
    tick: t => { noise(t, .04, .2, 2600, 3); },
    press: (t, k = 1) => { noise(t, .22, .35 * k, 420, .8, 'lowpass', .02); tone(150, t, .18, .12 * k, 'sine', .01, 90); noise(t + .02, .12, .06 * k, 1400, 2); },
    thud: t => { tone(95, t, .25, .3, 'sine', .004, 50); noise(t, .12, .25, 300, 1, 'lowpass'); },
    lift: t => { noise(t, .5, .16, 700, .7, 'bandpass', .2); },
    dip: t => { tone(320, t, .5, .12, 'sine', .02, 110); noise(t, .6, .25, 500, .6, 'lowpass', .05); for (let i = 0; i < 4; i++) tone(500 + Math.random() * 500, t + .3 + i * .13, .12, .05, 'sine', .005, 900); },
    pat: t => { noise(t, .09, .55, 900, .9, 'bandpass', .002); tone(120, t, .12, .18, 'sine', .002, 70); },
    bellows: t => { const p = noise(t, .9, .35, 300, .6, 'lowpass', .25); p.frequency.setValueAtTime(300, t); p.frequency.linearRampToValueAtTime(1300, t + .5); noise(t + .1, .7, .3, 160, .8, 'lowpass', .2); },
    sizzle: t => { noise(t, .35 + Math.random() * .2, .12, 5200, .7, 'highpass', .01); },
    chime: t => { const b = hz(36); [1, 2.76, 5.4, 8.9].forEach((m, i) => tone(b * m, t, 4 / (1 + i), .07 / (1 + i * 1.4))); },
    crack: (t, k = 1) => { noise(t, .07, .8 * k, 2400, .6, 'bandpass', .001); noise(t + .01, .18, .5 * k, 700, .7); tone(70, t, .3, .3 * k, 'sine', .002, 40); for (let i = 0; i < 3 * k; i++) noise(t + .08 + Math.random() * .35, .05, .15, 1500 + Math.random() * 2000, 2); },
    crackle: t => { noise(t, .012 + Math.random() * .02, .4 + Math.random() * .5, 2000 + Math.random() * 3000, 1.5, 'bandpass', .001, crackG); },
  };
  return { init, get ac() { return ac; }, toggle() { on = !on; if (out) out.gain.value = on ? .9 : 0; return on; },
    play(name, arg, w) { if (ac && P[name]) P[name](T(w), arg); },
    // fire level from 0 (far away) to about 2 (pumped, close); pour level 0 to 1
    fire(level, w) { if (!ac) return; const t = T(w); roar.gain.setTargetAtTime(.10 * level, t, .3); crackG.gain.setTargetAtTime(.25 * level, t, .3); },
    pour(level, w) { if (!ac) return; const t = T(w); hiss.gain.setTargetAtTime(.22 * level, t, .08); rumble.gain.setTargetAtTime(.35 * level, t, .1); },
    // random crackles from the fire; call it every frame with the time step
    tick(dt, level, w) { if (ac && Math.random() < dt * 9 * level) P.crackle(T(w) + Math.random() * dt); } };
}
