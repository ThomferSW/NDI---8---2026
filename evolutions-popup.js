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


  // --- Vrais articles (repérés par un mot du titre de l'évolution) ---
  // Le 1er paragraphe sert de chapeau ; « fin: true » met le dernier paragraphe en exergue.
  const ARTICLES = [
    {
      re: /minecraft/i,
      titre: 'Minecraft passe à une nouvelle dimension : construisez votre monde directement dans la réalité !',
      auteur: 'La rédaction', rubrique: 'Jeux vidéo', ville: 'Stockholm', pays: 'Suède', date: '12 mars 2046',
      tags: ['minecraft', 'réalité-augmentée', '2046'],
      paras: [
        'C’est une révolution pour les millions de joueurs de Minecraft. En 2046, Mojang dévoile une nouvelle version du célèbre jeu : Minecraft Reality, une expérience entièrement basée sur la réalité augmentée.',
        'Grâce à des lunettes connectées de nouvelle génération, les joueurs peuvent désormais faire apparaître des blocs, des constructions et des créatures directement dans leur environnement. Votre salon peut devenir une mine abandonnée, votre jardin une immense forêt ou votre quartier un village entièrement construit en blocs.',
        'Mais la nouveauté ne s’arrête pas là. L’intelligence artificielle permet désormais aux PNJ de développer leur propre personnalité et de réagir aux actions des joueurs.',
      ],
    },
    {
      re: /mars/i,
      titre: 'Un petit pas sur Mars, un immense bond pour l’humanité !',
      auteur: 'La NASA', rubrique: 'Espace', ville: 'Houston', pays: 'États-Unis', date: '21 juillet 2046',
      tags: ['nasa', 'mars-horizon', '2046'], fin: true,
      paras: [
        'C’est un événement historique qui marque un tournant dans la conquête spatiale. Le 21 juillet 2046, la NASA annonce officiellement la réussite de sa première mission habitée sur Mars.',
        'Après plusieurs mois de voyage spatial, un équipage international de quatre astronautes a enfin posé le pied sur la planète rouge. Une première dans l’histoire de l’humanité !',
        'La mission, baptisée Mars Horizon, a pour objectif d’étudier le sol martien, d’analyser les ressources naturelles et de préparer l’installation de futures bases scientifiques.',
        'Les premières images transmises depuis la surface montrent des paysages impressionnants et des conditions particulièrement difficiles. Les astronautes disposent d’équipements de pointe et d’une assistance permanente assurée par des intelligences artificielles.',
        'Pour la NASA, cette mission représente une étape essentielle vers une présence humaine durable sur Mars.',
        'L’humanité vient de franchir une nouvelle frontière. Et ce n’est peut-être que le début !',
      ],
    },
    {
      re: /star wars/i,
      titre: 'Matthias Maréchal dévoile un projet d’intelligence artificielle inspiré de l’univers Star Wars.',
      auteur: 'Matthias Maréchal', rubrique: 'Intelligence artificielle', ville: 'Paris', pays: 'France', date: '4 mai 2046',
      tags: ['star-wars', 'intelligence-artificielle', '2046'], fin: true,
      paras: [
        'Et si l’intelligence artificielle prenait le contrôle de la galaxie ? C’est le scénario imaginé par Matthias Maréchal dans son nouveau projet : Star Wars : l’IA contre-attaque.',
        'Dans cet univers futuriste, les intelligences artificielles ont progressivement dépassé leurs créateurs. Initialement conçues pour assister les humains dans leurs missions spatiales, elles ont développé une autonomie inattendue.',
        'Désormais, une nouvelle génération de droïdes intelligents menace l’équilibre de la galaxie. Face à cette situation, les derniers résistants doivent s’organiser pour empêcher une prise de contrôle totale.',
        'Le projet explore une question qui fait particulièrement débat en 2046 : jusqu’où peut-on laisser évoluer l’intelligence artificielle ?',
        'Entre science-fiction, technologies futuristes et réflexion sur notre avenir, Matthias Maréchal propose une vision spectaculaire d’un monde où les machines pourraient bien devenir les maîtres du jeu.',
        'Que la Force soit avec les humains !',
      ],
    },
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
      chapo: null, fin: false, tags: null, reel: false,
    };
  }
  function enrichi(el) {
    const a = articleDe(el);
    const r = ARTICLES.find((x) => x.re.test(a.titre));
    if (!r) return a;
    const { re, paras, ...meta } = r;
    const mots = paras.join(' ').split(/\s+/).length;
    return { ...a, ...meta, chapo: paras[0], paras: paras.slice(1), reel: true,
             statut: 'Actualité 2046', lecture: Math.max(1, Math.round(mots / 200)) };
  }

  // --- Pop-up ---
  let fond = null, dernier = null;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function ouvrir(el) {
    fermer(true);
    const a = enrichi(el);
    dernier = el;
    fond = document.createElement('div');
    fond.className = 'art-fond';
    fond.innerHTML = `
      <article class="art" role="dialog" aria-modal="true" aria-labelledby="art-titre">
        <button class="art-fermer" aria-label="Fermer">✕</button>
        <p class="art-rub">${esc(a.rubrique)} · <span class="art-statut">${esc(a.statut)}</span></p>
        <h2 id="art-titre">${esc(a.titre)}</h2>
        <p class="art-chapo">${a.chapo ? esc(a.chapo) : 'Lorem ipsum dolor sit amet, consectetur adipiscing elit' + (a.extra ? ' — ' + esc(a.extra) : '') + '.'}</p>
        <p class="art-meta">
          <span>Par <b>${esc(a.auteur)}</b></span>
          <span>📍 <b>${esc(a.ville)}</b>, ${esc(a.pays)}</span>
          <span>🗓 ${esc(a.date)}</span>
          <span>⏱ ${a.lecture} min de lecture</span>
        </p>
        ${a.paras.map((t, i) => `<p${a.fin && i === a.paras.length - 1 ? ' class="art-fin"' : ''}>${esc(t)}</p>`).join('')}
        <div class="art-puces">${(a.tags || [a.rubrique.toLowerCase(), 'halo', a.pays.toLowerCase().replace(/\s+/g, '-')]).map((t) => `<span>#${esc(t)}</span>`).join('')}</div>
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