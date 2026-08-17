// THE TREE OF CREATION — Tolkien's Middle-earth mythology, tap to awaken (Plethora Bit)

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

function roundRectC(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

function toHex2(v) {
  return clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
}

function mixColor(hexA, hexB, t) {
  const a = hexToRgb(hexA), b = hexToRgb(hexB);
  const r = lerp(a.r, b.r, t);
  const gg = lerp(a.g, b.g, t);
  const bl = lerp(a.b, b.b, t);
  return `#${toHex2(r)}${toHex2(gg)}${toHex2(bl)}`;
}

function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function wrapText(g, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

window.plethoraBit = {
  meta: {
    title: 'The Tree of Creation',
    author: 'plethora',
    description: "Tap through Tolkien's Middle-earth mythology — from Eru Iluvatar's first thought to Elves, Dwarves, Ents, and the shadow of Morgoth.",
    tags: ['creative', 'education'],
    permissions: ['backgroundMusic', 'audio', 'haptics'],
  },

  async init(ctx) {
    const W = ctx.width, H = ctx.height;
    const SAFE_B = ctx.safeArea.bottom;
    const canvas = ctx.createCanvas2D();
    const g = canvas.getContext('2d');

    // ---------- Lore data ----------
    // style: 'holy' | 'sky' | 'shadow' | 'nature'
    const RAW_NODES = [
      { id: 'eru', label: 'Eru Iluvatar', group: 'The One', parent: null, r: 26, color: '#fff3c9', style: 'holy',
        blurb: 'The One, outside Time and the World. All things begin as thoughts in his mind alone.' },
      { id: 'music', label: 'The Great Music', group: 'Ainulindale', parent: 'eru', r: 18, color: '#ffe9a8', style: 'holy',
        blurb: 'Eru taught the Ainur to sing, and their theme grew into the pattern of everything yet to be.' },
      { id: 'vision', label: 'The Vision', group: 'A World Foreseen', parent: 'music', r: 16, color: '#ffe3a0', style: 'holy',
        blurb: 'Eru showed the Ainur their Music given shape — a World they could see, but had not yet entered.' },
      { id: 'ea', label: 'Ea, the World', group: 'The World That Is', parent: 'vision', r: 20, color: '#ffd76a', style: 'holy',
        blurb: '"Let these things Be" — and the vision became real. Time began, and the Ainur could enter what they had sung.' },
      { id: 'ainur', label: 'The Ainur', group: 'The Holy Ones', parent: 'eru', r: 22, color: '#bcdcff', style: 'sky',
        blurb: "Eru's first children, holy spirits born of his thought before the World, who sang the Great Music." },
      { id: 'valar', label: 'The Valar', group: 'Powers of Arda', parent: 'ainur', r: 20, color: '#bcdcff', style: 'sky',
        blurb: 'The mightiest of the Ainur, who entered Ea to shape it and stand as its guardians.' },
      { id: 'maiar', label: 'The Maiar', group: "Valar's Kindred", parent: 'ainur', r: 18, color: '#cfe6ff', style: 'sky',
        blurb: 'Spirits of the same order as the Valar, but lesser in might — servants, messengers, and companions to them.' },
      { id: 'manwe', label: 'Manwe & Varda', group: 'Air & Stars', parent: 'valar', r: 15, color: '#d8ecff', style: 'sky',
        blurb: 'King and Queen of Arda. Lord of air, wind, and eagles; Lady of the stars, whom the Elves love best.' },
      { id: 'ulmo', label: 'Ulmo', group: 'The Waters', parent: 'valar', r: 15, color: '#7fc8ff', style: 'sky',
        blurb: 'Lord of Waters, dwelling alone in the Outer Sea, who hears every stream and current in the world.' },
      { id: 'aule', label: 'Aule & Yavanna', group: 'Craft & Growth', parent: 'valar', r: 15, color: '#e0b876', style: 'sky',
        blurb: 'Smith of the Valar, master of stone and metal; his wife Yavanna, Giver of Fruits, who loves all growing things.' },
      { id: 'othervalar', label: 'Mandos, Nienna, Orome & Tulkas', group: 'The Remaining Valar', parent: 'valar', r: 14, color: '#a9b8e8', style: 'sky',
        blurb: "Keeper of the slain, healer of grief, hunter of Middle-earth's monsters, and the strongest of the Valar in wrestling and deed." },
      { id: 'melkor', label: 'Melkor', group: 'Mightiest of the Ainur', parent: 'valar', r: 18, color: '#c99bd6', style: 'shadow',
        blurb: 'The mightiest Ainu of all, gifted with knowledge of every other — until he began to crave a music, and a world, of his own making.' },
      { id: 'morgoth', label: 'Morgoth', group: 'The Black Enemy', parent: 'melkor', r: 18, color: '#9c3b6e', style: 'shadow',
        blurb: "Melkor's name once he fell fully into hatred: the enemy of the World, who poured his malice into Arda itself." },
      { id: 'sauron', label: 'Sauron', group: "Morgoth's Lieutenant", parent: 'morgoth', r: 14, color: '#b23b3b', style: 'shadow',
        blurb: "Once a gifted Maia of Aule's household, he pledged himself to Morgoth — and long outlived his master's fall." },
      { id: 'balrogs', label: 'The Balrogs', group: 'Demons of Shadow', parent: 'morgoth', r: 13, color: '#8c2e2e', style: 'shadow',
        blurb: 'Maiar of fire, whip, and shadow, twisted by Morgoth into demons of terror Middle-earth would not forget.' },
      { id: 'orcs', label: 'Orcs & Trolls', group: "Morgoth's Armies", parent: 'morgoth', r: 13, color: '#5e2545', style: 'shadow',
        blurb: 'Bred and twisted in mockery of the Free Peoples, they filled the armies of Morgoth, and later Sauron.' },
      { id: 'lamps', label: 'The Two Lamps', group: 'Illuin & Ormal', parent: 'ea', r: 15, color: '#ffe1a1', style: 'holy',
        blurb: 'Towering lamps the Valar raised on pillars to light the young, formless world.' },
      { id: 'trees', label: 'The Two Trees', group: 'Telperion & Laurelin', parent: 'lamps', r: 17, color: '#f2c14e', style: 'holy',
        blurb: 'After Melkor threw down the Lamps, Yavanna sang Telperion and Laurelin into being — silver and gold, lighting Valinor alone.' },
      { id: 'sunmoon', label: 'The Sun & Moon', group: 'Anar & Isil', parent: 'trees', r: 17, color: '#ffdb70', style: 'holy',
        blurb: 'Melkor and the spider-being Ungoliant poisoned the Trees. From their last fruit and flower, the Valar made the Sun and Moon to sail the sky.' },
      { id: 'children', label: 'The Children of Iluvatar', group: 'Elves & Men', parent: 'eru', r: 20, color: '#a6e6c0', style: 'nature',
        blurb: 'Elves and Men — conceived by Eru alone, never fully understood even by the Valar who love them.' },
      { id: 'elves', label: 'The Elves', group: 'The Firstborn', parent: 'children', r: 15, color: '#7fd8b0', style: 'nature',
        blurb: 'The Firstborn, deathless, who awoke beneath starlight at Cuivienen long before the Sun ever rose.' },
      { id: 'men', label: 'Men', group: 'The Followers', parent: 'children', r: 15, color: '#8fcf9a', style: 'nature',
        blurb: "The Followers, mortal and free of the Music's fixed fate, who woke at the world's first sunrise in the east." },
      { id: 'dwarves', label: 'The Dwarves', group: 'Children of Aule', parent: 'aule', r: 13, color: '#c98a4a', style: 'nature',
        blurb: 'Aule secretly carved Seven Fathers of his own, impatient for pupils to teach. Eru saw, forgave the pride, and gave them true life.' },
      { id: 'ents', label: 'The Ents', group: 'Shepherds of the Trees', parent: 'aule', r: 13, color: '#6fae5c', style: 'nature',
        blurb: 'Yavanna feared for the forests and begged Eru for shepherds to guard them. In time, spirits stirred in the oldest trees — the Ents awoke.' },
      { id: 'eagles', label: 'The Great Eagles', group: 'Servants of Manwe', parent: 'manwe', r: 13, color: '#9fc6ea', style: 'sky',
        blurb: "Sent by Manwe to keep watch over Middle-earth, they would carry word — and sometimes heroes — in the world's darkest hours." },
      { id: 'istari', label: 'The Istari', group: 'The Wizards', parent: 'maiar', r: 15, color: '#cfd8e3', style: 'sky',
        blurb: 'Ages later, five Maiar were sent to Middle-earth as old men to counsel its peoples against the shadow — among them, Gandalf.' },
    ];

    const byId = {};
    RAW_NODES.forEach(n => { n.children = []; n.awake = false; n.wake = 0; n.pulseT = 0; n.bob = Math.random() * Math.PI * 2; byId[n.id] = n; });
    RAW_NODES.forEach(n => { if (n.parent) byId[n.parent].children.push(n); });
    const root = byId.eru;

    (function computeDepth(n, d) {
      n.depth = d;
      n.children.forEach(c => computeDepth(c, d + 1));
    })(root, 0);

    let leafCounter = 0;
    (function computeSlot(n) {
      if (!n.children.length) { n.slot = leafCounter; leafCounter += 1; return n.slot; }
      n.children.forEach(computeSlot);
      const xs = n.children.map(c => c.slot);
      n.slot = (Math.min(...xs) + Math.max(...xs)) / 2;
      return n.slot;
    })(root);

    const SLOT_W = 74;
    const LEVEL_H = 132;
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
    RAW_NODES.forEach(n => {
      n.x = n.slot * SLOT_W;
      n.y = n.depth * LEVEL_H;
      minX = Math.min(minX, n.x);
      maxX = Math.max(maxX, n.x);
      maxY = Math.max(maxY, n.y);
    });

    const TOTAL = RAW_NODES.length;
    let discovered = 0;

    // ---------- Camera ----------
    const MIN_SCALE = 0.4, MAX_SCALE = 2.4;
    const fitScale = clamp((W * 0.8) / Math.max(1, maxX - minX), 0.55, 1.05);
    let camScale = fitScale;
    let camX = root.x;
    let camY = root.y + (H * 0.28) / camScale;

    function worldToScreen(wx, wy) {
      return { x: (wx - camX) * camScale + W / 2, y: (wy - camY) * camScale + H / 2 };
    }
    function screenToWorld(sx, sy) {
      return { x: (sx - W / 2) / camScale + camX, y: (sy - H / 2) / camScale + camY };
    }
    function clampCamera() {
      camScale = clamp(camScale, MIN_SCALE, MAX_SCALE);
      camX = clamp(camX, minX - 260, maxX + 260);
      camY = clamp(camY, root.y - 240, maxY + 260);
    }

    // ---------- Audio ----------
    let audioCtx = null;
    let music = null;

    function ensureAudio() {
      if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
      audioCtx = new AudioContext();
      ctx.onDestroy(() => audioCtx.close());
    }

    function playChime(depth, dark) {
      if (!audioCtx) return;
      const base = dark ? 220 : 392;
      const freqs = dark ? [base, base * 1.19, base * 1.5] : [base, base * 1.25, base * 1.5, base * 2];
      freqs.forEach((freq, i) => {
        const o = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        o.type = dark ? 'triangle' : 'sine';
        o.frequency.value = freq;
        o.connect(env);
        env.connect(audioCtx.destination);
        const t = audioCtx.currentTime + i * 0.05;
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(0.16, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        o.start(t);
        o.stop(t + 1.0);
      });
    }

    function playComplete() {
      if (!audioCtx) return;
      const melody = [523, 659, 784, 988, 1175, 1568];
      let t = audioCtx.currentTime;
      melody.forEach((freq) => {
        const o = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        o.connect(env);
        env.connect(audioCtx.destination);
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(0.22, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.start(t);
        o.stop(t + 0.55);
        t += 0.16;
      });
    }

    // ---------- Interaction state ----------
    let started = false;
    let selected = null;
    let showInfo = false;
    let welcomeAlpha = 1;
    let welcomeTimer = 4200;
    let touches = new Map();
    let panLast = null;
    let tapCandidate = null;
    let pinch = null;
    let totalTime = 0;
    let treeComplete = false;

    function distPt(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function midPt(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

    function beginPinch() {
      if (touches.size < 2) { pinch = null; return; }
      const pts = [...touches.values()].slice(0, 2);
      pinch = { d0: Math.max(1, distPt(pts[0], pts[1])), scale0: camScale, mid0: midPt(pts[0], pts[1]), camX0: camX, camY0: camY };
    }

    function hitHud(x, y) {
      if (Math.hypot(x - (W - 22), y - 22) < 20) { showInfo = !showInfo; return true; }
      const rx = 22, ry = H - SAFE_B - 22;
      if (Math.hypot(x - rx, y - ry) < 20) {
        camScale = fitScale;
        camX = root.x;
        camY = root.y + (H * 0.28) / camScale;
        return true;
      }
      return false;
    }

    function panelRect() {
      const pw = W * 0.86, ph = Math.min(H * 0.42, 250);
      const px = (W - pw) / 2, py = H - SAFE_B - ph - 18;
      return { px, py, pw, ph };
    }

    function awaken(node) {
      if (node.awake) return;
      node.awake = true;
      node.pulseT = 1;
      discovered += 1;
      ctx.platform.setProgress(discovered / TOTAL);
      ctx.platform.milestone(node.id);
      ctx.platform.haptic('medium');
      if (audioCtx) playChime(node.depth, node.style === 'shadow');
      if (discovered === TOTAL && !treeComplete) {
        treeComplete = true;
        ctx.platform.haptic('heavy');
        if (audioCtx) ctx.timeout(playComplete, 300);
        ctx.platform.complete({ score: discovered, result: 'tree fully awakened', durationMs: totalTime });
      }
    }

    function handleTap(x, y) {
      if (showInfo) {
        showInfo = false;
        return;
      }
      if (selected) {
        const { px, py, pw, ph } = panelRect();
        const closeHit = Math.hypot(x - (px + pw - 20), y - (py + 20)) < 18;
        const inside = x >= px && x <= px + pw && y >= py && y <= py + ph;
        if (closeHit || !inside) selected = null;
        return;
      }
      if (hitHud(x, y)) return;

      let best = null, bestD = Infinity;
      RAW_NODES.forEach(n => {
        const s = worldToScreen(n.x, n.y);
        const dr = n.r * camScale + 16;
        const d = Math.hypot(x - s.x, y - s.y);
        if (d < dr && d < bestD) { best = n; bestD = d; }
      });
      if (best) {
        ctx.platform.interact({ type: 'tap', id: best.id });
        awaken(best);
        selected = best;
        welcomeAlpha = 0;
      }
    }

    // ---------- Touch ----------
    ctx.listen(canvas, 'touchstart', (e) => {
      e.preventDefault();
      if (!started) { started = true; ctx.platform.start(); ensureAudio(); music ||= ctx.music.play({ preset: 'sparkle', volume: 0.14, fadeInMs: 900 }); }
      for (const t of e.changedTouches) touches.set(t.identifier, { x: t.clientX, y: t.clientY });

      if (touches.size === 1) {
        const [[id, p]] = touches;
        tapCandidate = { id, x0: p.x, y0: p.y, t0: totalTime, moved: false };
        panLast = { x: p.x, y: p.y };
        pinch = null;
      } else {
        tapCandidate = null;
        beginPinch();
      }
    }, { passive: false });

    ctx.listen(canvas, 'touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (touches.has(t.identifier)) touches.set(t.identifier, { x: t.clientX, y: t.clientY });

      if (touches.size >= 2 && pinch) {
        const pts = [...touches.values()].slice(0, 2);
        const d1 = Math.max(1, distPt(pts[0], pts[1]));
        const m1 = midPt(pts[0], pts[1]);
        camScale = clamp(pinch.scale0 * (d1 / pinch.d0), MIN_SCALE, MAX_SCALE);
        camX = pinch.camX0 - (m1.x - pinch.mid0.x) / camScale;
        camY = pinch.camY0 - (m1.y - pinch.mid0.y) / camScale;
        clampCamera();
      } else if (touches.size === 1 && panLast) {
        const p = [...touches.values()][0];
        const dx = p.x - panLast.x, dy = p.y - panLast.y;
        camX -= dx / camScale;
        camY -= dy / camScale;
        clampCamera();
        panLast = { x: p.x, y: p.y };
        if (tapCandidate && Math.hypot(p.x - tapCandidate.x0, p.y - tapCandidate.y0) > 10) tapCandidate.moved = true;
      }
    }, { passive: false });

    ctx.listen(canvas, 'touchend', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) touches.delete(t.identifier);

      if (touches.size === 0 && tapCandidate && !tapCandidate.moved && (totalTime - tapCandidate.t0) < 450) {
        handleTap(tapCandidate.x0, tapCandidate.y0);
      }
      if (touches.size < 2) pinch = null;
      if (touches.size === 1) {
        const p = [...touches.values()][0];
        panLast = { x: p.x, y: p.y };
      } else if (touches.size === 0) {
        panLast = null;
        tapCandidate = null;
      }
    }, { passive: false });

    // ---------- Aura styles ----------
    function drawAura(t, n, sx, sy, r) {
      if (n.style === 'holy') {
        const dots = 5;
        for (let i = 0; i < dots; i++) {
          const a = (i / dots) * Math.PI * 2 + t * 0.0006;
          const orbitR = r * 1.7;
          const px = sx + Math.cos(a) * orbitR, py = sy + Math.sin(a) * orbitR * 0.9;
          const tw = 0.4 + 0.6 * ((Math.sin(t * 0.003 + i * 2) + 1) / 2);
          g.beginPath(); g.arc(px, py, Math.max(0.8, 1.6 * (r / 16)), 0, Math.PI * 2);
          g.fillStyle = `rgba(255,240,190,${0.55 * tw})`;
          g.fill();
        }
      } else if (n.style === 'shadow') {
        for (let i = 0; i < 3; i++) {
          const a = t * 0.0004 + i * 2.1;
          const orbitR = r * 1.5;
          const px = sx + Math.cos(a) * orbitR, py = sy + Math.sin(a) * orbitR * 0.7 - r * 0.3;
          const rr = r * (0.5 + 0.15 * Math.sin(t * 0.002 + i));
          g.beginPath(); g.arc(px, py, rr, 0, Math.PI * 2);
          g.fillStyle = 'rgba(20,4,18,0.28)';
          g.fill();
        }
      }
    }

    // ---------- Render ----------
    function drawBackground(t) {
      const depthT = clamp((camY - root.y) / Math.max(1, maxY - root.y), 0, 1);
      const topA = { r: 6, g: 6, b: 20 }, topB = { r: 12, g: 26, b: 22 };
      const botA = { r: 12, g: 10, b: 34 }, botB = { r: 10, g: 30, b: 20 };
      const top = `rgb(${Math.round(lerp(topA.r, topB.r, depthT))},${Math.round(lerp(topA.g, topB.g, depthT))},${Math.round(lerp(topA.b, topB.b, depthT))})`;
      const bot = `rgb(${Math.round(lerp(botA.r, botB.r, depthT))},${Math.round(lerp(botA.g, botB.g, depthT))},${Math.round(lerp(botA.b, botB.b, depthT))})`;
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bot);
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);

      const starAlpha = 1 - depthT * 0.85;
      if (starAlpha > 0.03) {
        for (let i = 0; i < 46; i++) {
          const sx = (i * 137.5) % W;
          const sy = (i * 91.3 + (camY * 0.02)) % H;
          const tw = 0.3 + 0.7 * ((Math.sin(t * 0.0015 + i) + 1) / 2);
          g.fillStyle = `rgba(255,255,255,${starAlpha * tw * 0.6})`;
          g.fillRect(sx, sy, 1.4, 1.4);
        }
      }
    }

    function drawEdges(t) {
      RAW_NODES.forEach(n => {
        if (!n.parent) return;
        const p = byId[n.parent];
        const a = worldToScreen(p.x, p.y);
        const b = worldToScreen(n.x, n.y);
        const bothDim = !p.awake && !n.awake;
        const alpha = bothDim ? 0.16 : (p.awake && n.awake ? 0.55 : 0.32);
        const grad = g.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, rgba(p.color, alpha));
        grad.addColorStop(1, rgba(n.color, alpha));
        const midY = (a.y + b.y) / 2;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.bezierCurveTo(a.x, midY, b.x, midY, b.x, b.y);
        g.strokeStyle = grad;
        g.lineWidth = Math.max(1, 1.6 * camScale);
        g.setLineDash([5, 9]);
        g.lineDashOffset = -((t * 0.045) % 14);
        g.stroke();
        g.setLineDash([]);
      });
    }

    function drawNode(t, n) {
      const s = worldToScreen(n.x, n.y);
      const dr = n.r * camScale;
      if (s.x < -dr * 3 || s.x > W + dr * 3 || s.y < -dr * 3 || s.y > H + dr * 3) return;

      n.wake += ((n.awake ? 1 : 0) - n.wake) * 0.08;
      n.bob += 0.0009 * (16.7);
      const bobY = Math.sin(n.bob + t * 0.0012) * (2.2 * camScale);
      const sy = s.y + bobY;

      if (n.pulseT > 0) {
        n.pulseT = Math.max(0, n.pulseT - 0.02);
        const pr = dr + (1 - n.pulseT) * dr * 2.4;
        g.beginPath(); g.arc(s.x, sy, pr, 0, Math.PI * 2);
        g.strokeStyle = rgba(n.color, n.pulseT * 0.7);
        g.lineWidth = 2.5;
        g.stroke();
      }

      drawAura(t, n, s.x, sy, dr);

      const glowR = dr * (2.1 + 0.4 * n.wake);
      const glow = g.createRadialGradient(s.x, sy, 0, s.x, sy, glowR);
      const glowAlpha = 0.1 + 0.28 * n.wake;
      glow.addColorStop(0, rgba(n.color, glowAlpha));
      glow.addColorStop(1, rgba(n.color, 0));
      g.beginPath(); g.arc(s.x, sy, glowR, 0, Math.PI * 2);
      g.fillStyle = glow; g.fill();

      const core = g.createRadialGradient(s.x - dr * 0.3, sy - dr * 0.3, dr * 0.1, s.x, sy, dr);
      const dim = mixColor('#141420', n.color, 0.35 + 0.65 * n.wake);
      core.addColorStop(0, mixColor(dim, '#ffffff', 0.35 * n.wake + 0.08));
      core.addColorStop(1, dim);
      g.beginPath(); g.arc(s.x, sy, Math.max(2, dr), 0, Math.PI * 2);
      g.fillStyle = core; g.fill();
      g.strokeStyle = rgba(n.color, 0.35 + 0.4 * n.wake);
      g.lineWidth = 1.2;
      g.stroke();

      if (n === selected) {
        g.beginPath(); g.arc(s.x, sy, dr + 5, 0, Math.PI * 2);
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.lineWidth = 1.6;
        g.stroke();
      }

      if (camScale > 0.55 && dr > 5) {
        g.font = n.awake ? '600 11px system-ui, sans-serif' : '500 11px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillStyle = rgba('#e6ecfa', 0.35 + 0.55 * n.wake);
        g.fillText(n.label, s.x, sy + dr + 13 * camScale);
      }
    }

    function drawHud(t) {
      // Progress pill
      const pillW = 118, pillH = 30;
      roundRectC(g, 12, 12, pillW, pillH, 15);
      g.fillStyle = 'rgba(8,8,22,0.72)'; g.fill();
      g.strokeStyle = 'rgba(180,190,230,0.25)'; g.lineWidth = 1; g.stroke();
      g.font = 'bold 12px system-ui, sans-serif';
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = '#ffe9a8';
      g.fillText(`${discovered}/${TOTAL}`, 22, 12 + pillH / 2);
      g.fillStyle = 'rgba(220,228,245,0.75)';
      g.font = '11px system-ui, sans-serif';
      g.fillText('awakened', 54, 12 + pillH / 2);
      g.textBaseline = 'alphabetic';

      // Info button
      g.beginPath(); g.arc(W - 22, 22, 14, 0, Math.PI * 2);
      g.fillStyle = 'rgba(8,8,22,0.72)'; g.fill();
      g.strokeStyle = 'rgba(180,190,230,0.3)'; g.lineWidth = 1; g.stroke();
      g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(230,236,250,0.9)';
      g.fillText('i', W - 22, 22);
      g.textBaseline = 'alphabetic';

      // Recenter button
      const rx = 22, ry = H - SAFE_B - 22;
      g.beginPath(); g.arc(rx, ry, 14, 0, Math.PI * 2);
      g.fillStyle = 'rgba(8,8,22,0.72)'; g.fill();
      g.strokeStyle = 'rgba(180,190,230,0.3)'; g.lineWidth = 1; g.stroke();
      g.beginPath(); g.arc(rx, ry, 5, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(230,236,250,0.85)'; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.arc(rx, ry, 1.4, 0, Math.PI * 2);
      g.fillStyle = 'rgba(230,236,250,0.85)'; g.fill();

      // Welcome toast
      if (welcomeAlpha > 0.01) {
        const bw = W * 0.82, bx = (W - bw) / 2, by = H * 0.5 - 28;
        roundRectC(g, bx, by, bw, 56, 12);
        g.fillStyle = `rgba(8,8,24,${0.85 * welcomeAlpha})`; g.fill();
        g.strokeStyle = `rgba(255,233,168,${0.5 * welcomeAlpha})`; g.lineWidth = 1.4; g.stroke();
        g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillStyle = `rgba(255,233,168,${welcomeAlpha})`;
        g.fillText('Tap Eru Iluvatar to begin', W / 2, by + 22);
        g.font = '11px system-ui, sans-serif';
        g.fillStyle = `rgba(220,228,245,${welcomeAlpha * 0.9})`;
        g.fillText('Drag to explore • Pinch to zoom', W / 2, by + 40);
      }

      // Detail panel
      if (selected) {
        const { px, py, pw, ph } = panelRect();
        roundRectC(g, px, py, pw, ph, 16);
        g.fillStyle = 'rgba(6,6,20,0.94)'; g.fill();
        g.strokeStyle = rgba(selected.color, 0.55); g.lineWidth = 1.4; g.stroke();

        g.textAlign = 'left';
        g.font = '600 11px system-ui, sans-serif';
        g.fillStyle = rgba(selected.color, 0.95);
        g.fillText(selected.group.toUpperCase(), px + 22, py + 30);

        g.font = 'bold 18px system-ui, sans-serif';
        g.fillStyle = '#ffffff';
        g.fillText(selected.label, px + 22, py + 56);

        g.font = '13px system-ui, sans-serif';
        g.fillStyle = 'rgba(222,230,248,0.92)';
        const lines = wrapText(g, selected.blurb, pw - 44);
        lines.forEach((line, i) => g.fillText(line, px + 22, py + 84 + i * 20));

        // Close button
        g.beginPath(); g.arc(px + pw - 20, py + 20, 12, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 1; g.stroke();
        g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fillText('×', px + pw - 20, py + 20);
        g.textBaseline = 'alphabetic';
      }

      // Instructions overlay
      if (showInfo) {
        const pw = W * 0.84, ph = H * 0.5;
        const px = (W - pw) / 2, py = (H - ph) / 2;
        roundRectC(g, px, py, pw, ph, 16);
        g.fillStyle = 'rgba(6,6,20,0.96)'; g.fill();
        g.strokeStyle = 'rgba(255,233,168,0.4)'; g.lineWidth = 1.4; g.stroke();
        g.textAlign = 'center';
        g.font = 'bold 16px system-ui, sans-serif';
        g.fillStyle = '#ffe9a8';
        g.fillText('THE TREE OF CREATION', W / 2, py + 30);
        g.font = '12px system-ui, sans-serif';
        g.fillStyle = 'rgba(222,230,248,0.92)';
        const help = [
          "Eru Iluvatar's thought becomes the Ainur,",
          'the Valar and Maiar who shape the World.',
          '',
          'Tap any node to awaken it and read its story.',
          'Drag with one finger to explore the tree.',
          'Pinch with two fingers to zoom.',
          '',
          `Awaken all ${TOTAL} to complete the telling.`,
          '',
          'Tap anywhere to close',
        ];
        help.forEach((line, i) => g.fillText(line, W / 2, py + 58 + i * 19));
      }

      // Completion banner
      if (treeComplete) {
        const bw = W * 0.78, bx = (W - bw) / 2, by = H * 0.14;
        roundRectC(g, bx, by, bw, 46, 12);
        g.fillStyle = 'rgba(8,8,24,0.85)'; g.fill();
        g.strokeStyle = 'rgba(255,233,168,0.6)'; g.lineWidth = 1.4; g.stroke();
        g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
        g.fillStyle = '#ffe9a8';
        g.fillText('THE TREE IS FULLY AWAKE', W / 2, by + 20);
        g.font = '11px system-ui, sans-serif';
        g.fillStyle = 'rgba(220,228,245,0.85)';
        g.fillText('The whole tale of Creation has been told', W / 2, by + 36);
      }
    }

    function draw(t) {
      drawBackground(t);
      drawEdges(t);
      RAW_NODES.forEach(n => drawNode(t, n));
      drawHud(t);
    }

    let visualReady = false;
    ctx.raf((dt) => {
      totalTime += dt;
      if (welcomeAlpha > 0) {
        welcomeTimer -= dt;
        if (welcomeTimer <= 0) welcomeAlpha = Math.max(0, welcomeAlpha - dt * 0.0015);
      }
      draw(totalTime);
      if (!visualReady) { visualReady = true; ctx.markVisualReady?.(); }
    });

    ctx.platform.ready();
  },

  pause(ctx) {},
  resume(ctx) {},
};
