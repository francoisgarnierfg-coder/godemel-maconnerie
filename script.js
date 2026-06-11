/* ============================================================
   GODEMEL MAÇONNERIE — Interactive House Script (v2 optimisé)
   - Défensif : ne plante plus sur les pages sans maison (cgv.html)
   - Accessible : zones SVG au clavier, focus géré, ARIA
   - Robuste : chemins photos encodés, fallback formulaire
   ============================================================ */

// Zone data: mapping zone keys to photo folders and descriptions
const zoneData = {
  'murs-exterieurs': {
    title: 'Murs Extérieurs',
    desc: 'Construction et rénovation de murs en pierre, brique ancienne et mortier de chaux. Techniques d\'appareillage traditionnelles pour authenticité et solidité.',
    folder: 'Murs exterieurs',
    count: 6
  },
  'enduits-exterieurs': {
    title: 'Enduits Extérieurs',
    desc: 'Enduits à la chaux naturelle (NHL, chaux aérienne) pour façades. Taloché, grésé, gratté ou rustique — chaque finition protège et embellit.',
    folder: 'Enduits exterieurs',
    count: 4
  },
  'enduits-interieurs': {
    title: 'Enduits Intérieurs',
    desc: 'Enduits intérieurs à la chaux ou chaux-chanvre. Finitions décoratives respirantes pour un habitat sain et élégant.',
    folder: 'Enduits int\u00e9rieurs',
    count: 5
  },
  'isolation-interieur': {
    title: 'Isolation Intérieure',
    desc: 'Isolation biosourcée en chanvre, terre-chanvre ou fibre de bois. Régulation hygrométrique naturelle pour un confort optimal été comme hiver.',
    folder: 'Isolation int\u00e9rieur',
    count: 2
  },
  'ouvertures': {
    title: 'Ouvertures',
    desc: 'Création et reprise d\'ouvertures : portes, fenêtres, baies. Linteaux en pierre, encadrements traditionnels et seuils en pierre naturelle.',
    folder: 'Ouverture',
    count: 4
  },
  'terrasses': {
    title: 'Terrasses',
    desc: 'Aménagement de terrasses en dallage naturel, pierre de Bourgogne, pavés anciens. Murets, bordures et escaliers en pierre.',
    folder: 'Terrasses',
    count: 3
  }
};

// --- Helpers -------------------------------------------------
const $ = (id) => document.getElementById(id);
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// DOM elements (peuvent être absents sur certaines pages)
const tooltip = $('house-tooltip');
const galleryPanel = $('gallery-panel');
const galleryTitle = $('gallery-title');
const galleryDesc = $('gallery-desc');
const galleryGrid = $('gallery-grid');
const galleryClose = $('gallery-close');
const lightbox = $('lightbox');
const lightboxImg = $('lightbox-img');
const lightboxClose = $('lightbox-close');
const lightboxPrev = $('lightbox-prev');
const lightboxNext = $('lightbox-next');
const lightboxCounter = $('lightbox-counter');

let currentImages = [];
let currentImageIndex = 0;
let activeZone = null;
let overlayBg = null;
let lastFocusedElement = null;

// ============================================================
// GALERIE + MAISON INTERACTIVE (uniquement si présents)
// ============================================================
if (galleryPanel && galleryGrid) {

  // Overlay background
  overlayBg = document.createElement('div');
  overlayBg.className = 'gallery-overlay-bg';
  document.body.appendChild(overlayBg);
  overlayBg.addEventListener('click', closeGallery);

  // --- SVG Zone Interactions (souris + clavier) ---
  document.querySelectorAll('.house-zone').forEach(zone => {
    const zoneKey = zone.dataset.zone;
    const data = zoneData[zoneKey];
    if (!data) return;

    // Accessibilité : zone focusable et activable au clavier
    zone.setAttribute('tabindex', '0');
    zone.setAttribute('role', 'button');
    zone.setAttribute('aria-label', `${data.title} — voir les photos de réalisations`);

    zone.addEventListener('mouseenter', (e) => {
      if (tooltip) {
        tooltip.textContent = data.title;
        tooltip.classList.add('visible');
        updateTooltipPosition(e);
      }
    });

    zone.addEventListener('mousemove', updateTooltipPosition);

    zone.addEventListener('mouseleave', () => {
      tooltip && tooltip.classList.remove('visible');
    });

    zone.addEventListener('click', () => openGallery(zoneKey));
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openGallery(zoneKey);
      }
    });
  });

  // Cartes prestations (section crawlable) → ouvrent la même galerie
  document.querySelectorAll('[data-open-zone]').forEach(card => {
    card.addEventListener('click', (e) => {
      e.preventDefault();
      openGallery(card.dataset.openZone);
    });
  });

  function updateTooltipPosition(e) {
    if (!tooltip) return;
    const container = document.querySelector('.house-svg-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    tooltip.style.left = (e.clientX - rect.left - tooltip.offsetWidth / 2) + 'px';
    tooltip.style.top = (e.clientY - rect.top - tooltip.offsetHeight - 15) + 'px';
  }

  // --- Gallery Panel ---
  function openGallery(zoneKey) {
    const data = zoneData[zoneKey];
    if (!data) return;

    lastFocusedElement = document.activeElement;

    if (activeZone) {
      document.querySelectorAll(`.house-zone[data-zone="${activeZone}"]`).forEach(z => z.classList.remove('active'));
    }
    activeZone = zoneKey;
    document.querySelectorAll(`.house-zone[data-zone="${zoneKey}"]`).forEach(z => z.classList.add('active'));

    galleryTitle.textContent = data.title;
    galleryDesc.textContent = data.desc;

    galleryGrid.innerHTML = '';
    currentImages = [];

    for (let i = 1; i <= data.count; i++) {
      // encodeURI : indispensable pour les dossiers avec espaces/accents
      const src = encodeURI(`Photos/${data.folder}/${i}.jpeg`);
      currentImages.push(src);

      const img = document.createElement('img');
      img.src = src;
      img.alt = `${data.title} — réalisation Godemel Maçonnerie, région lyonnaise (photo ${i})`;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => { img.style.display = 'none'; });
      img.addEventListener('click', () => openLightbox(currentImages.indexOf(src)));
      galleryGrid.appendChild(img);
    }

    galleryPanel.classList.add('open');
    galleryPanel.setAttribute('aria-hidden', 'false');
    overlayBg.classList.add('visible');
    document.body.style.overflow = 'hidden';
    galleryClose && galleryClose.focus();
  }

  function closeGallery() {
    galleryPanel.classList.remove('open');
    galleryPanel.setAttribute('aria-hidden', 'true');
    overlayBg.classList.remove('visible');
    document.body.style.overflow = '';

    if (activeZone) {
      document.querySelectorAll(`.house-zone[data-zone="${activeZone}"]`).forEach(z => z.classList.remove('active'));
      activeZone = null;
    }
    if (lastFocusedElement) lastFocusedElement.focus();
  }

  galleryClose && galleryClose.addEventListener('click', closeGallery);

  // --- Lightbox ---
  function updateLightboxCounter() {
    if (lightboxCounter) lightboxCounter.textContent = `${currentImageIndex + 1} / ${currentImages.length}`;
  }

  function openLightbox(index) {
    currentImageIndex = Math.max(0, index);
    lightboxImg.src = currentImages[currentImageIndex];
    lightbox.classList.add('open');
    updateLightboxCounter();
    lightboxClose && lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    galleryClose && galleryClose.focus();
  }

  function prevImage() {
    currentImageIndex = (currentImageIndex - 1 + currentImages.length) % currentImages.length;
    lightboxImg.src = currentImages[currentImageIndex];
    updateLightboxCounter();
  }

  function nextImage() {
    currentImageIndex = (currentImageIndex + 1) % currentImages.length;
    lightboxImg.src = currentImages[currentImageIndex];
    updateLightboxCounter();
  }

  lightboxClose && lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev && lightboxPrev.addEventListener('click', prevImage);
  lightboxNext && lightboxNext.addEventListener('click', nextImage);

  lightbox && lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Navigation clavier + swipe tactile
  document.addEventListener('keydown', (e) => {
    if (lightbox && lightbox.classList.contains('open')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
    } else if (galleryPanel.classList.contains('open')) {
      if (e.key === 'Escape') closeGallery();
    }
  });

  // Swipe mobile sur la lightbox
  let touchStartX = 0;
  lightbox && lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  lightbox && lightbox.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) (dx > 0 ? prevImage() : nextImage());
  }, { passive: true });
}

// ============================================================
// NAVIGATION (toutes pages)
// ============================================================
const burger = $('burger');
const mobileMenu = $('mobile-menu');
const navbar = $('navbar');
const backToTop = $('back-to-top');

if (burger && mobileMenu) {
  burger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    burger.classList.toggle('active', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
  });

  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      burger.classList.remove('active');
      mobileMenu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });
}

// Navbar scroll effect + back to top + parallaxe hero (throttlé via rAF)
const heroScene = document.querySelector('#house-section .house-svg-container');
const heroTextEl = document.querySelector('.house-hero-text');
const heroHintEl = document.querySelector('.house-hint');
const heroScrimEl = document.querySelector('.house-scrim');
const parallaxMq = window.matchMedia('(min-width: 769px)');

let scrollTicking = false;
window.addEventListener('scroll', () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    navbar && navbar.classList.toggle('scrolled', y > 50);
    backToTop && backToTop.classList.toggle('visible', y > 400);

    // Parallaxe douce du hero (desktop, hors reduced-motion)
    if (heroScene && parallaxMq.matches && !prefersReducedMotion) {
      if (y < window.innerHeight * 1.2) {
        heroScene.style.transform = `translate3d(0, ${y * 0.10}px, 0)`;
        if (heroTextEl) {
          heroTextEl.style.transform = `translate3d(0, ${y * 0.24}px, 0)`;
          heroTextEl.style.opacity = String(Math.max(0, 1 - y / 520));
        }
        if (heroHintEl) heroHintEl.style.opacity = String(Math.max(0, 1 - y / 200));
        if (heroScrimEl) heroScrimEl.style.opacity = String(Math.max(0.4, 1 - y / 900));
      }
    } else if (heroScene && heroScene.style.transform) {
      // Nettoyage si on repasse en mobile / reduced-motion
      heroScene.style.transform = '';
      if (heroTextEl) { heroTextEl.style.transform = ''; heroTextEl.style.opacity = ''; }
      if (heroHintEl) heroHintEl.style.opacity = '';
      if (heroScrimEl) heroScrimEl.style.opacity = '';
    }

    scrollTicking = false;
  });
}, { passive: true });

backToTop && backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
});

// --- Lien nav actif au scroll ---
const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
if (navAnchors.length && 'IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navAnchors.forEach(a => a.classList.remove('active'));
        const match = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
        if (match) match.classList.add('active');
      }
    });
  }, { rootMargin: '-15% 0px -75% 0px' });
  document.querySelectorAll('section[id]').forEach(s => sectionObserver.observe(s));
}

// ============================================================
// FORMULAIRE DE CONTACT
// ============================================================
// Pour activer l'envoi par email :
// 1. Créer un compte gratuit sur https://formspree.io (avec l'adresse de réception souhaitée)
// 2. Créer un nouveau formulaire → copier l'ID (ex: xnqkwbnz)
// 3. Remplacer VOTRE_ID_FORMSPREE ci-dessous par cet ID
const FORMSPREE_ENDPOINT = 'https://formspree.io/f/VOTRE_ID_FORMSPREE';
const CONTACT_EMAIL = 'contact@godemel-maconnerie.fr';

const contactForm = $('contact-form');
const formSuccess = $('form-success');

if (contactForm) {
  const submitBtn = contactForm.querySelector('.form-submit');

  // Effacer l'état d'erreur dès la saisie
  contactForm.querySelectorAll('[required]').forEach(field => {
    ['input', 'change'].forEach(evt => {
      field.addEventListener(evt, () => {
        field.closest('.form-group')?.classList.remove('error');
        field.closest('.form-rgpd')?.classList.remove('error');
      });
    });
  });

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Honeypot anti-spam : si rempli, on ignore silencieusement
    const honeypot = contactForm.querySelector('input[name="_gotcha"]');
    if (honeypot && honeypot.value) return;

    let valid = true;
    contactForm.querySelectorAll('[required]').forEach(field => {
      const isInvalid = (field.type === 'checkbox' && !field.checked) ||
                        (field.type !== 'checkbox' && !field.value.trim());
      if (isInvalid) {
        valid = false;
        (field.closest('.form-group') || field.closest('.form-rgpd'))?.classList.add('error');
      }
    });
    if (!valid) {
      const firstError = contactForm.querySelector('.error input, .error select, .error textarea');
      firstError && firstError.focus();
      return;
    }

    // Fallback : si Formspree n'est pas encore configuré, ouvrir le client mail
    if (FORMSPREE_ENDPOINT.includes('VOTRE_ID_FORMSPREE')) {
      const fd = new FormData(contactForm);
      const body = encodeURIComponent(
        `Prénom : ${fd.get('prenom')}\nNom : ${fd.get('nom')}\nTéléphone : ${fd.get('telephone')}\n` +
        `E-mail : ${fd.get('email') || '—'}\nCommune : ${fd.get('commune')}\nPrestation : ${fd.get('prestation')}\n\n` +
        `Projet :\n${fd.get('message') || '—'}`
      );
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Demande de devis — Godemel Maçonnerie')}&body=${body}`;
      return;
    }

    submitBtn.textContent = 'Envoi en cours…';
    submitBtn.disabled = true;

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        contactForm.style.display = 'none';
        formSuccess.style.display = 'block';
        formSuccess.focus && formSuccess.focus();
      } else {
        submitBtn.textContent = 'Erreur — réessayez ou appelez-nous';
        submitBtn.disabled = false;
      }
    } catch {
      submitBtn.textContent = 'Erreur — réessayez ou appelez-nous';
      submitBtn.disabled = false;
    }
  });
}

// ============================================================
// RÉVÉLATION AU SCROLL (respecte prefers-reduced-motion)
// ============================================================
const revealEls = document.querySelectorAll('.reveal');
if (revealEls.length) {
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(el => revealObserver.observe(el));
  }
}
