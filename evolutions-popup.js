/* evolutions-popup.js — rend les « Évolutions à venir » de la page Halo cliquables
 * et ouvre un article détaillé dans une pop-up.
 * Les styles sont dans evolutions-popup.css (à lier dans le <head> de ecran-holographique.html).
 */
(() => {
  const SELECTOR = '.evolution';

  const PAYS = [
    ['France', 'Paris'], ['Japon', 'Osaka'], ['Canada', 'Montréal'], ['Brésil', 'São Paulo'],
    ['Norvège', 'Oslo'], ['Kenya', 'Nairobi'], ['Portugal', 'Lisbonne'], ['Corée du Sud', 'Séoul'],
  ];
  const AUTEURS = ['Camille Laurent', 'Hiro Tanaka', 'Maya Okafor', 'Lucas Ferreira', 'Ingrid Solberg', 'Sofia Marin'];
  const RUBRIQUES = ['Interface', 'Performance', 'Sécurité', 'Connectivité', 'Accessibilité', 'Données'];
  const STATUTS = ['En conception', 'En développement', 'En test', 'Prévu'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const LOREM = [
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
    'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris. Integer in mauris eu nibh euismod gravida.',
    'Praesent blandit laoreet nibh. Fusce convallis metus id felis luctus adipiscing. Pellentesque egestas, neque sit amet convallis pulvinar, justo nulla eleifend augue, ac auctor orci leo non est.',
  ];

  // --- Génération déterministe des détails à partir du titre ---
  const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  function articleDe(el) {
    const kids = [...el.children];
    const titre = (kids[0] || el).textContent.trim();
    const extra = kids.slice(1).map((k) => k.textContent.trim()).filter(Boolean).join(' · ');
    const h = hash(titre);
    const [pays, ville] = PAYS[h % PAYS.length];
    const mois = (h >>> 3) % 12, jour = 1 + ((h >>> 5) % 28);
    return {
      titre, extra, pays, ville,
      auteur: AUTEURS[(h >>> 2) % AUTEURS.length],
      rubrique: RUBRIQUES[(h >>> 4) % RUBRIQUES.length],
      statut: STATUTS[(h >>> 6) % STATUTS.length],
      date: `${jour} ${MOIS[mois]} 2026`,
      lecture: 3 + (h % 6),
      paras: [0, 1, 2].map((i) => LOREM[(h + i) % LOREM.length]),
    };
  }

  // --- Pop-up ---
  let fond = null, dernier = null;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function ouvrir(el) {
    fermer(true);
    const a = articleDe(el);
    dernier = el;
    fond = document.createElement('div');
    fond.className = 'art-fond';
    fond.innerHTML = `
      <article class="art" role="dialog" aria-modal="true" aria-labelledby="art-titre">
        <button class="art-fermer" aria-label="Fermer">✕</button>
        <p class="art-rub">${esc(a.rubrique)} · <span class="art-statut">${esc(a.statut)}</span></p>
        <h2 id="art-titre">${esc(a.titre)}</h2>
        <p class="art-chapo">Lorem ipsum dolor sit amet, consectetur adipiscing elit${a.extra ? ' — ' + esc(a.extra) : ''}.</p>
        <p class="art-meta">
          <span>Par <b>${esc(a.auteur)}</b></span>
          <span>📍 <b>${esc(a.ville)}</b>, ${esc(a.pays)}</span>
          <span>🗓 ${esc(a.date)}</span>
          <span>⏱ ${a.lecture} min de lecture</span>
        </p>
        ${a.paras.map((p) => `<p>${p}</p>`).join('')}
        <div class="art-puces"><span>#${esc(a.rubrique.toLowerCase())}</span><span>#halo</span><span>#${esc(a.pays.toLowerCase().replace(/\s+/g, '-'))}</span></div>
      </article>`;
    document.body.appendChild(fond);
    fond.addEventListener('click', (e) => { if (e.target === fond || e.target.closest('.art-fermer')) fermer(); });
    requestAnimationFrame(() => fond.classList.add('on'));
    fond.querySelector('.art-fermer').focus();
  }

  function fermer(immediat) {
    if (!fond) return;
    const f = fond;
    fond = null;
    if (immediat) f.remove();
    else { f.classList.remove('on'); setTimeout(() => f.remove(), 250); }
    dernier && dernier.focus({ preventScroll: true });
  }

  // --- Accessibilité + événements (délégation : marche même si la liste est générée en JS) ---
  function preparer() {
    document.querySelectorAll(SELECTOR).forEach((el) => {
      if (el.dataset.art) return;
      el.dataset.art = '1';
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-haspopup', 'dialog');
    });
  }
  preparer();
  new MutationObserver(preparer).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', (e) => {
    const el = e.target.closest(SELECTOR);
    if (el) ouvrir(el);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fermer();
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches(SELECTOR)) {
      e.preventDefault();
      ouvrir(e.target);
    }
  });
})();