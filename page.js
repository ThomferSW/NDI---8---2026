// page.js — comportement de la page d'accueil (aucune dépendance à three.js)
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Texte du hero : fondu mot à mot, piloté par le scroll ---
  const hero = document.getElementById('hero');
  const texte = document.getElementById('hero-texte');
  const colle = hero.querySelector('.hero-colle');
  const mots = texte.textContent.trim().split(/\s+/);
  texte.setAttribute('aria-label', texte.textContent.trim());
  texte.innerHTML = mots.map((m) => `<span class="mot" aria-hidden="true">${m}</span>`).join(' ');
  const spans = [...texte.querySelectorAll('.mot')];

  function maj() {
    const p = clamp(scrollY / (hero.offsetHeight - innerHeight));
    spans.forEach((s, i) => s.classList.toggle('on', reduit || p >= 0.02 + (i / spans.length) * 0.6));
    // le bloc entier s'efface en fin de hero
    colle.style.opacity = reduit ? 1 : 1 - clamp((p - 0.82) / 0.18);
  }
  addEventListener('scroll', maj, { passive: true });
  addEventListener('resize', maj);
  maj();


  // --- Retour depuis la page rétro (index.html#viewer) : on arrive directement sur la visionneuse ---
  if (location.hash === '#viewer') {
    const h = document.documentElement;
    h.style.scrollBehavior = 'auto';
    document.getElementById('viewer').scrollIntoView({ block: 'center' });
    requestAnimationFrame(() => { h.style.scrollBehavior = ''; maj(); });
  }

  // --- Apparition des blocs « .revele » ---
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('on')), { threshold: 0.25 });
  document.querySelectorAll('.revele').forEach((el) => io.observe(el));

  // --- Liens du pied de page : aller à la visionneuse puis voler vers le bureau ---
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => {
    document.getElementById('viewer').scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => dispatchEvent(new CustomEvent('goto-desk', { detail: Number(b.dataset.goto) })), reduit ? 0 : 700);
  }));

  // --- Pop-up (balise <dialog>) : mentions légales et qui sommes-nous ---
  document.querySelectorAll('[data-ouvrir]').forEach((b) => b.addEventListener('click', () => {
    document.getElementById(b.dataset.ouvrir).showModal();
  }));
  document.querySelectorAll('dialog.modale').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // clic sur le fond
  });
})();