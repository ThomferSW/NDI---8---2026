// screen2026.js — écran 2026 « Raisonnement » (canvas 2D -> THREE.CanvasTexture)
import * as THREE from 'three';

const W = 1024, H = 640;
const BG = '#12162e';
const CARD = { w: 300, h: 400, gap: 28, x0: 34, y: 150, imgH: 190 };

const ITEMS = [
  { id: 'tesla', file: 'tesla.jpeg', fy: 0.55, title: 'Tesla Roadster', tag: 'La voiture « volante »',
    body: "15 oct. 2026 : démo à propulseurs à gaz froid conçus avec SpaceX. Plus un saut assisté qu'un vol. Production prévue en 2028." },
  { id: 'riemann', file: 'riemann.jpeg', fy: 0.3, title: 'Hypothèse de Riemann', tag: 'Levent Alpöge × Claude (IA)',
    body: "20 nov. 2026 : preuve annoncée, vérifiée par ordinateur (Lean). Les mathématiciens cherchent encore à la comprendre." },
  { id: 'spiderman', file: 'spiderman.jpeg', fy: 0.22, title: 'Spider-Man : Brand New Day', tag: 'Sortie le 29 juillet 2026',
    body: "Le retour de Tom Holland au cinéma. En France, le plus gros succès de tous les temps pour un film de super-héros." },
];

// imagesBase : dossier des images (par défaut : à côté de ce fichier, sinon dans un sous-dossier "images/").
// Exemple si elles sont ailleurs : createScreen2026({ imagesBase: '/assets/images/' })
export function createScreen2026({ onDiscover, onComplete, onDestroy, imagesBase } = {}) {
  const bases = imagesBase
    ? [new URL(imagesBase, document.baseURI)]
    : [new URL('./', import.meta.url), new URL('./images/', import.meta.url)];
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const state = { found: ITEMS.map(() => null) };
  let lastT = 0, ready = false;
  const images = ITEMS.map((it) => {
    const im = new Image();
    let n = 0;
    const tryNext = () => { im.src = new URL(it.file, bases[n]).href; };
    im.onload = () => { if (ready) update(lastT); };          // redessine dès que l'image est prête
    im.onerror = () => {
      if (++n < bases.length) tryNext();
      else console.error('Image introuvable :', it.file, '(cherchée dans', bases.map((b) => b.href).join(' puis '), ')');
    };
    tryNext();
    return im;
  });
  const cardX = (i) => CARD.x0 + i * (CARD.w + CARD.gap);

  // ---------- utilitaires ----------
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);

  function wrap(text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y); line = w; y += lh;
      } else line = test;
    }
    ctx.fillText(line, x, y);
    return y + lh;
  }

  // ---------- rendu ----------
  function drawBackground() {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  }

  function drawHeader(count) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, 56);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(28 + i * 24, 28, 7, 0, 7); ctx.fill(); });
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.fillStyle = BG; ctx.fillText(`${count}/3`, W - 28, 35);

    // bouton « Détruire le site »
    ctx.fillStyle = '#ff5f57'; ctx.beginPath(); ctx.roundRect(W - 250, 12, 170, 32, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('💥 Détruire le site', W - 165, 33);

    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText("L'humain délègue le raisonnement", CARD.x0, 104);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('Les grands modèles de langage (LLM) pensent avec nous.', CARD.x0, 134);
  }

  function drawCover(im, x, y, w, h, fy) {
    if (!im.complete || !im.naturalWidth) { ctx.fillStyle = '#1d2347'; ctx.fillRect(x, y, w, h); return; }
    const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const sw = w / sc, sh = h / sc;
    const sy = Math.min(Math.max(im.naturalHeight * fy - sh / 2, 0), im.naturalHeight - sh);
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, sy, sw, sh, x, y, w, h);
  }

  function drawCard(i, t) {
    const x = cardX(i), y = CARD.y, found = state.found[i];
    const k = found === null ? 0 : ease((t - found) / 0.6);
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${0.07 + k * 0.08})`;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = found === null ? 1.5 : 2;
    ctx.beginPath(); ctx.roundRect(x, y, CARD.w, CARD.h, 22); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x, y, CARD.w, CARD.h, 22); ctx.clip();

    if (found === null) {                                        // carte verrouillée
      ctx.translate(x + CARD.w / 2, y + CARD.h / 2 - 20);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 110px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('?', 0, 38);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '400 18px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Clique pour découvrir', x + CARD.w / 2, y + CARD.h - 30);
    } else {                                                     // carte découverte
      ctx.globalAlpha = k;
      drawCover(images[i], x, y, CARD.w, CARD.imgH, ITEMS[i].fy);
      ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 23px system-ui';
      const ty = wrap(ITEMS[i].title, x + 22, y + CARD.imgH + 38, CARD.w - 44, 27);
      ctx.fillStyle = '#7cf5d0'; ctx.font = '600 16px system-ui';
      ctx.fillText(ITEMS[i].tag, x + 22, ty + 4);
      ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.font = '400 15px system-ui';
      wrap(ITEMS[i].body, x + 22, ty + 30, CARD.w - 44, 20);
    }
    ctx.restore();
  }

  function update(t) {
    lastT = t;
    const count = state.found.filter((v) => v !== null).length;
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawHeader(count);
    ITEMS.forEach((_, i) => drawCard(i, t));
    texture.needsUpdate = true;
  }

  // u,v = raycaster.intersectObject(plane)[0].uv
  function click(u, v, t) {
    const px = u * W, py = (1 - v) * H;
    if (px >= W - 250 && px <= W - 80 && py >= 12 && py <= 44) { onDestroy && onDestroy(); return; }
    ITEMS.forEach((item, i) => {
      const x = cardX(i);
      if (state.found[i] === null && px >= x && px <= x + CARD.w && py >= CARD.y && py <= CARD.y + CARD.h) {
        state.found[i] = t;
        onDiscover && onDiscover(item, i);
        if (state.found.every((v) => v !== null)) { onComplete && onComplete(); }
      }
    });
  }

  ready = true;
  update(0);
  return { canvas, texture, update, click, state, items: ITEMS };
}
