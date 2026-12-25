(() => {
  'use strict';

  const body = document.body;
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress-bar');

  const langBtn = document.getElementById('lang-toggle');
  const themeBtn = document.getElementById('theme-toggle');
  const menuBtn = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  const grid = document.getElementById('projects-grid');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const cards = Array.from(document.querySelectorAll('.project-card'));
  const curatedOrder = cards.slice();
  const filterSummary = document.getElementById('filter-summary');
  const searchInput = document.getElementById('project-search');
  const searchClear = document.getElementById('search-clear');
  const sortSelect = document.getElementById('project-sort');
  const viewBtns = Array.from(document.querySelectorAll('.view-btn'));
  const emptyState = document.getElementById('projects-empty');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  const hoverPreview = document.getElementById('hover-preview');
  const hoverPreviewImg = document.getElementById('hover-preview-img');

  const projectDlg = document.getElementById('project-dlg');
  const projectDlgContent = document.getElementById('project-dlg-content');
  const projectDlgIndex = document.getElementById('project-dlg-index');
  const projectPrevBtn = document.getElementById('project-prev');
  const projectNextBtn = document.getElementById('project-next');

  const lightboxDlg = document.getElementById('lightbox-dlg');
  const lightboxStage = document.getElementById('lightbox-stage');
  const lightboxImg = document.getElementById('lightbox-img');
  const lbScaleEl = document.getElementById('lb-scale');
  const lbZoomIn = document.getElementById('lb-zoom-in');
  const lbZoomOut = document.getElementById('lb-zoom-out');
  const lbReset = document.getElementById('lb-reset');

  const cmdOpenBtn = document.getElementById('cmd-open-btn');
  const cmdDlg = document.getElementById('cmd-dlg');
  const cmdInput = document.getElementById('cmd-input');
  const cmdList = document.getElementById('cmd-list');
  const cmdClose = document.getElementById('cmd-close');

  const modalSaveBtn = document.getElementById('modal-save-btn');
  const modalCopyBtn = document.getElementById('modal-copy-btn');
  const savedCountEl = document.getElementById('saved-count');

  const copyEmailBtn = document.getElementById('copy-email-btn');
  const copyFeedback = document.getElementById('copy-feedback');

  const timelineEl = document.querySelector('.timeline');
  const backToTop = document.getElementById('back-to-top');
  const ringFill = document.getElementById('ring-fill');

  let currentFilter = 'all';
  let currentQuery = '';
  let currentSort = 'curated';
  let currentView = 'grid';
  let activeSlug = null;
  let activeModalTab = 'overview';
  let lastTriggerEl = null;

  let savedSlugs = new Set();
  try {
    const rawSaved = JSON.parse(localStorage.getItem('mba-saved-projects') || '[]');
    if (Array.isArray(rawSaved)) savedSlugs = new Set(rawSaved.filter((s) => typeof s === 'string'));
  } catch {
    savedSlugs = new Set();
  }

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const getLang = () => (body.dataset.lang === 'en' ? 'en' : 'fr');

  const safeGet = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const safeSet = (key, val) => {
    try {
      localStorage.setItem(key, val);
    } catch {
      // Ignore storage errors
    }
  };

  const getCardText = (card, selector, lang) => {
    const rootEl = card.querySelector(selector);
    if (!rootEl) return '';
    const langNode = rootEl.querySelector(`[lang="${lang}"]`);
    return (langNode ? langNode.textContent : rootEl.textContent || '').trim();
  };

  const getCardYear = (card) => {
    const m = (card.querySelector('.card-meta')?.textContent || '').match(/20\d{2}/);
    return m ? Number(m[0]) : 0;
  };

  /* ------------------------------------------------------------------------
     1. Language Switch (FR / EN) & Dynamic Labels
     ------------------------------------------------------------------------ */


  const updateDynamicLabels = () => {
    const lang = getLang();
    const visibleCount = cards.filter((c) => !c.hidden).length;

    if (filterSummary) {
      filterSummary.textContent =
        lang === 'fr'
          ? `${visibleCount} / ${cards.length} ${visibleCount > 1 ? 'projets affichés' : 'projet affiché'}`
          : `${visibleCount} / ${cards.length} ${visibleCount > 1 ? 'projects shown' : 'project shown'}`;
    }

    if (searchInput) {
      searchInput.placeholder =
        lang === 'fr'
          ? 'Rechercher : STM32, Renault, CANoe, Whisper…'
          : 'Search: STM32, Renault, CANoe, Whisper…';
    }

    if (cmdInput) {
      cmdInput.placeholder =
        lang === 'fr'
          ? 'Rechercher un projet, une compétence ou une action…'
          : 'Search a project, skill, or action…';
    }

    if (sortSelect) {
      Array.from(sortSelect.options).forEach((opt) => {
        opt.textContent = lang === 'fr' ? opt.dataset.fr : opt.dataset.en;
      });
    }

    if (langBtn) {
      const frEl = langBtn.querySelector('[data-l="fr"]');
      const enEl = langBtn.querySelector('[data-l="en"]');
      if (frEl) frEl.classList.toggle('is-current', lang === 'fr');
      if (enEl) enEl.classList.toggle('is-current', lang === 'en');
      langBtn.setAttribute(
        'aria-label',
        lang === 'fr' ? 'Switch language to English' : 'Passer la langue en français'
      );
    }

    if (themeBtn) {
      const isDark = root.dataset.theme === 'dark';
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.setAttribute(
        'aria-label',
        lang === 'fr'
          ? isDark
            ? 'Passer au mode clair'
            : 'Passer au mode sombre'
          : isDark
            ? 'Switch to light mode'
            : 'Switch to dark mode'
      );
    }

    if (activeSlug) updateProjectNavLabels();
    if (savedCountEl) savedCountEl.textContent = String(savedSlugs.size);
    syncSavedUI();
    if (cmdDlg?.open) renderCommandList();
  };

  const setLang = (lang) => {
    const next = lang === 'en' ? 'en' : 'fr';
    body.dataset.lang = next;
    root.lang = next;
    safeSet('lang', next);
    updateDynamicLabels();
  };

  const initialLang =
    safeGet('lang') || ((navigator.language || 'fr').slice(0, 2) === 'fr' ? 'fr' : 'en');

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      setLang(getLang() === 'fr' ? 'en' : 'fr');
    });
  }

  /* ------------------------------------------------------------------------
     2. Theme Toggle (Light / Dark)
     ------------------------------------------------------------------------ */
  const setTheme = (theme) => {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = next;
    safeSet('theme', next);
    updateDynamicLabels();
  };

  const storedTheme = safeGet('theme');
  if (storedTheme === 'dark' || storedTheme === 'light') {
    root.dataset.theme = storedTheme;
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    root.dataset.theme = 'dark';
  } else {
    root.dataset.theme = 'light';
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  }

  /* ------------------------------------------------------------------------
     3. Scroll Progress, Timeline Progress Track & Back-to-Top Ring
     ------------------------------------------------------------------------ */
  const RING_CIRC = 125.66;
  let ticking = false;

  const updateScrollUI = () => {
    const scrollTop = window.scrollY || root.scrollTop;
    const docHeight = root.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (header) {
      header.classList.toggle('is-scrolled', scrollTop > 16);
    }
    if (backToTop) {
      backToTop.classList.toggle('is-visible', scrollTop > 420);
    }
    if (ringFill) {
      ringFill.style.strokeDashoffset = String((RING_CIRC * (1 - progress)).toFixed(2));
    }
    if (timelineEl) {
      const rect = timelineEl.getBoundingClientRect();
      const viewMid = window.innerHeight * 0.72;
      const raw = (viewMid - rect.top) / Math.max(rect.height, 1);
      const tlProgress = Math.min(Math.max(raw, 0), 1);
      timelineEl.style.setProperty('--tl-progress', tlProgress.toFixed(4));
    }

    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollUI);
        ticking = true;
      }
    },
    { passive: true }
  );

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------------------------------
     4. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const closeMobileNav = () => {
    if (!mobileNav || !menuBtn) return;
    mobileNav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    mobileNav.hidden = true;
  };

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const opening = !mobileNav.classList.contains('is-open');
      mobileNav.hidden = !opening;
      mobileNav.classList.toggle('is-open', opening);
      menuBtn.setAttribute('aria-expanded', String(opening));
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860) closeMobileNav();
    });
  }

  /* ------------------------------------------------------------------------
     5. Active Nav Section Highlighting
     ------------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const observedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (!visible.length) return;
        const activeId = `#${visible[0].target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === activeId);
        });
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );
    observedSections.forEach((sec) => sectionObserver.observe(sec));
  }

  /* ------------------------------------------------------------------------
     6. Projects Filtering, Live Search, Sorting & Gallery/Index View
     ------------------------------------------------------------------------ */
  const sortCards = () => {
    if (!grid) return;
    const lang = getLang();
    let ordered = curatedOrder.slice();

    if (currentSort === 'newest') {
      ordered.sort((a, b) => getCardYear(b) - getCardYear(a));
    } else if (currentSort === 'alpha') {
      ordered.sort((a, b) =>
        getCardText(a, '.card-title', lang).localeCompare(getCardText(b, '.card-title', lang), lang)
      );
    }

    const frag = document.createDocumentFragment();
    ordered.forEach((card) => frag.appendChild(card));
    grid.appendChild(frag);
  };

  const applyProjectFilters = () => {
    const q = currentQuery.trim().toLowerCase();

    filterBtns.forEach((btn) => {
      const active = btn.dataset.f === currentFilter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (grid) {
      grid.classList.toggle('is-filtered', currentFilter !== 'all' || q.length > 0 || currentSort !== 'curated');
    }

    if (searchClear) {
      searchClear.hidden = q.length === 0;
    }

    let visibleCount = 0;
    cards.forEach((card) => {
      const matchesCat =
        currentFilter === 'all' ||
        (currentFilter === 'saved' ? savedSlugs.has(card.dataset.slug) : card.dataset.cat === currentFilter);
      const haystack = (card.textContent || '').toLowerCase();
      const matchesQuery = !q || haystack.includes(q);
      const show = matchesCat && matchesQuery;
      card.hidden = !show;
      if (show) visibleCount++;
    });

    // Highlight active clickable tech chip inside cards if query matches exactly
    document.querySelectorAll('.stack-chip').forEach((chip) => {
      const tok = (chip.dataset.tech || '').toLowerCase();
      chip.classList.toggle('is-active', Boolean(q) && q === tok);
    });

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }

    sortCards();
    updateDynamicLabels();
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.f || 'all';
      applyProjectFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      currentQuery = searchInput.value;
      applyProjectFilters();
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      currentQuery = '';
      searchInput.value = '';
      searchInput.focus();
      applyProjectFilters();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      currentSort = sortSelect.value;
      applyProjectFilters();
    });
  }

  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentView = btn.dataset.view === 'list' ? 'list' : 'grid';
      viewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (grid) {
        grid.classList.toggle('is-list', currentView === 'list');
      }
      if (hoverPreview) hoverPreview.classList.remove('is-shown');
    });
  });

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      currentFilter = 'all';
      currentQuery = '';
      currentSort = 'curated';
      if (searchInput) searchInput.value = '';
      if (sortSelect) sortSelect.value = 'curated';
      applyProjectFilters();
    });
  }

  // Jump from Skills matrix to filtered projects
  document.querySelectorAll('[data-jump-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.getAttribute('data-jump-filter') || 'all';
      currentQuery = '';
      if (searchInput) searchInput.value = '';
      applyProjectFilters();
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ------------------------------------------------------------------------
     7. Ambient Cursor Sheen, Subtle Portrait Tilt & Index Hover Preview
     ------------------------------------------------------------------------ */
  if (hasFinePointer && !prefersReduced) {
    cards.forEach((card) => {
      card.addEventListener('pointermove', (ev) => {
        const rect = card.getBoundingClientRect();
        if (currentView === 'grid') {
          card.style.setProperty('--mx', `${ev.clientX - rect.left}px`);
          card.style.setProperty('--my', `${ev.clientY - rect.top}px`);
        } else if (hoverPreview && hoverPreviewImg) {
          const img = card.querySelector('.card-media img');
          if (img) {
            const targetSrc = img.getAttribute('src');
            if (targetSrc && hoverPreviewImg.getAttribute('src') !== targetSrc) {
              hoverPreviewImg.setAttribute('src', targetSrc);
            }
          }
          const previewW = 300;
          const previewH = 220;
          let x = ev.clientX + 24;
          let y = ev.clientY - previewH / 2;
          if (x + previewW > window.innerWidth - 16) x = ev.clientX - previewW - 24;
          y = Math.max(16, Math.min(window.innerHeight - previewH - 16, y));
          hoverPreview.style.left = `${x}px`;
          hoverPreview.style.top = `${y}px`;
          hoverPreview.classList.add('is-shown');
        }
      });

      card.addEventListener('pointerleave', () => {
        if (hoverPreview) hoverPreview.classList.remove('is-shown');
      });
    });

    const heroSection = document.getElementById('top');
    const portraitFusion = document.getElementById('portrait-fusion');
    if (heroSection && portraitFusion) {
      heroSection.addEventListener('pointermove', (ev) => {
        const r = heroSection.getBoundingClientRect();
        const nx = (ev.clientX - r.left) / r.width - 0.5;
        const ny = (ev.clientY - r.top) / r.height - 0.5;
        portraitFusion.style.setProperty('--px', `${(nx * 14).toFixed(2)}px`);
        portraitFusion.style.setProperty('--py', `${(ny * 10).toFixed(2)}px`);
      });
      heroSection.addEventListener('pointerleave', () => {
        portraitFusion.style.setProperty('--px', '0px');
        portraitFusion.style.setProperty('--py', '0px');
      });
    }
  }


  /* ------------------------------------------------------------------------
     9. Experience Timeline Accordions
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-tl-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tl-toggle');
      const panel = targetId ? document.getElementById(targetId) : null;
      if (!panel) return;
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
    });
  });

  /* ------------------------------------------------------------------------
     10. Project Case Study Modal + Pan/Zoom Architecture Lightbox
     ------------------------------------------------------------------------ */
  let lbScale = 1;
  let lbX = 0;
  let lbY = 0;
  let lbDragging = false;
  let lbStartX = 0;
  let lbStartY = 0;

  const applyLightboxTransform = () => {
    if (!lightboxImg) return;
    lightboxImg.style.transform = `translate3d(${lbX}px, ${lbY}px, 0) scale(${lbScale})`;
    if (lbScaleEl) lbScaleEl.textContent = `${Math.round(lbScale * 100)}%`;
  };

  const resetLightbox = () => {
    lbScale = 1;
    lbX = 0;
    lbY = 0;
    applyLightboxTransform();
  };

  const zoomLightbox = (nextScale) => {
    lbScale = Math.min(3.5, Math.max(1, nextScale));
    if (lbScale === 1) {
      lbX = 0;
      lbY = 0;
    }
    applyLightboxTransform();
  };

  if (lbZoomIn) lbZoomIn.addEventListener('click', () => zoomLightbox(lbScale + 0.4));
  if (lbZoomOut) lbZoomOut.addEventListener('click', () => zoomLightbox(lbScale - 0.4));
  if (lbReset) lbReset.addEventListener('click', resetLightbox);

  if (lightboxStage) {
    lightboxStage.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        zoomLightbox(lbScale + (ev.deltaY < 0 ? 0.25 : -0.25));
      },
      { passive: false }
    );

    lightboxStage.addEventListener('dblclick', () => {
      zoomLightbox(lbScale > 1.2 ? 1 : 2);
    });

    lightboxStage.addEventListener('pointerdown', (ev) => {
      if (lbScale <= 1) return;
      lbDragging = true;
      lbStartX = ev.clientX - lbX;
      lbStartY = ev.clientY - lbY;
      lightboxStage.classList.add('is-dragging');
      lightboxStage.setPointerCapture?.(ev.pointerId);
    });

    lightboxStage.addEventListener('pointermove', (ev) => {
      if (!lbDragging) return;
      lbX = ev.clientX - lbStartX;
      lbY = ev.clientY - lbStartY;
      applyLightboxTransform();
    });

    const endDrag = () => {
      lbDragging = false;
      lightboxStage.classList.remove('is-dragging');
    };
    lightboxStage.addEventListener('pointerup', endDrag);
    lightboxStage.addEventListener('pointercancel', endDrag);
  }

  const persistSaved = () => {
    try {
      localStorage.setItem('mba-saved-projects', JSON.stringify([...savedSlugs]));
    } catch {
      // Ignore storage quota errors
    }
  };

  function syncSavedUI() {
    if (savedCountEl) savedCountEl.textContent = String(savedSlugs.size);
    cards.forEach((card) => {
      const btn = card.querySelector('.card-save-btn');
      if (!btn) return;
      const saved = savedSlugs.has(card.dataset.slug);
      btn.classList.toggle('is-saved', saved);
      btn.setAttribute('aria-pressed', String(saved));
      const star = btn.querySelector('.save-star');
      if (star) star.textContent = saved ? '★' : '☆';
      btn.setAttribute(
        'aria-label',
        getLang() === 'fr'
          ? saved ? 'Retirer des favoris' : 'Ajouter aux favoris'
          : saved ? 'Remove from saved' : 'Save project'
      );
    });
    if (modalSaveBtn && activeSlug) {
      const saved = savedSlugs.has(activeSlug);
      modalSaveBtn.classList.toggle('is-saved', saved);
      modalSaveBtn.setAttribute('aria-pressed', String(saved));
      const star = modalSaveBtn.querySelector('.save-star');
      if (star) star.textContent = saved ? '★' : '☆';
    }
  }

  const toggleSaveSlug = (slug) => {
    if (!slug) return;
    if (savedSlugs.has(slug)) savedSlugs.delete(slug);
    else savedSlugs.add(slug);
    persistSaved();
    syncSavedUI();
    if (currentFilter === 'saved') applyProjectFilters();
  };

  const applyTechFilter = (tech, closeModal = false) => {
    const clean = (tech || '').trim();
    if (!clean) return;
    if (closeModal && projectDlg?.open) projectDlg.close();
    const isSame = currentQuery.trim().toLowerCase() === clean.toLowerCase();
    currentFilter = 'all';
    currentQuery = isSame ? '' : clean;
    if (searchInput) searchInput.value = currentQuery;
    applyProjectFilters();
    if (closeModal) {
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const getCardTokens = (card) => {
    const raw = card.dataset.stackRaw || card.querySelector('.card-stack')?.textContent || '';
    return raw.split('·').map((t) => t.trim()).filter(Boolean);
  };

  const getRelatedCards = (slug) => {
    const current = cards.find((c) => c.dataset.slug === slug);
    if (!current) return [];
    const curCat = current.dataset.cat;
    const curToks = new Set(getCardTokens(current).map((t) => t.toLowerCase()));
    return cards
      .filter((c) => c.dataset.slug !== slug)
      .map((c) => {
        let score = c.dataset.cat === curCat ? 3 : 0;
        getCardTokens(c).forEach((t) => {
          if (curToks.has(t.toLowerCase())) score += 1;
        });
        return { card: c, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.card);
  };

  const openDiagramLightbox = (src, alt) => {
    if (!lightboxDlg || !lightboxImg || !src) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || 'Architecture diagram';
    resetLightbox();
    lightboxDlg.showModal();
  };

  // Enhance all 11 project cards with interactive stack chips, quick diagram zoom & bookmark toggle
  cards.forEach((card) => {
    const slug = card.dataset.slug;

    // 1. Clickable tech stack chips
    const stackEl = card.querySelector('.card-stack');
    if (stackEl) {
      const raw = stackEl.textContent || '';
      card.dataset.stackRaw = raw;
      const tokens = raw.split('·').map((t) => t.trim()).filter(Boolean);
      stackEl.replaceChildren();
      tokens.forEach((tok) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'stack-chip';
        chip.dataset.tech = tok;
        chip.textContent = tok;
        chip.addEventListener('click', (ev) => {
          ev.stopPropagation();
          applyTechFilter(tok, false);
        });
        stackEl.appendChild(chip);
      });
    }

    // 2. Quick-zoom architecture diagram button on card thumbnail
    const mediaEl = card.querySelector('.card-media');
    if (mediaEl && slug) {
      const tpl = document.getElementById(`d-${slug}`);
      const fullImgSrc = tpl?.content.querySelector('img.arch')?.getAttribute('src');
      const cardImg = mediaEl.querySelector('img');
      if (fullImgSrc || cardImg) {
        const zoomBtn = document.createElement('button');
        zoomBtn.type = 'button';
        zoomBtn.className = 'card-zoom-btn';
        zoomBtn.setAttribute('aria-label', 'Zoom architecture diagram');
        zoomBtn.innerHTML = '<span aria-hidden="true">⊕</span>';
        zoomBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openDiagramLightbox(fullImgSrc || cardImg?.src, cardImg?.alt || slug);
        });
        mediaEl.appendChild(zoomBtn);
      }
    }

    // 3. Bookmark toggle button in card footer
    const footerEl = card.querySelector('.card-footer');
    if (footerEl && slug) {
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'card-save-btn';
      saveBtn.setAttribute('aria-pressed', 'false');
      saveBtn.innerHTML = '<span class="save-star" aria-hidden="true">☆</span>';
      saveBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        toggleSaveSlug(slug);
      });
      const ghLink = footerEl.querySelector('.card-gh');
      const actsWrap = document.createElement('div');
      actsWrap.className = 'card-footer-actions';
      actsWrap.appendChild(saveBtn);
      if (ghLink) actsWrap.appendChild(ghLink);
      footerEl.appendChild(actsWrap);
    }

    card.addEventListener('click', (ev) => {
      if (ev.target.closest('a, button')) return;
      openProjectModal(slug, card);
    });
    card.addEventListener('keydown', (ev) => {
      if (ev.target.closest('a, button')) return;
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openProjectModal(slug, card);
      }
    });
  });

  const getProjectList = () => {
    const visible = Array.from(document.querySelectorAll('.project-card')).filter((c) => !c.hidden);
    return visible.length ? visible : cards;
  };

  const updateProjectNavLabels = () => {
    if (!activeSlug || !projectDlgIndex) return;
    const list = getProjectList();
    const idx = list.findIndex((c) => c.dataset.slug === activeSlug);
    if (idx === -1) return;
    const lang = getLang();
    projectDlgIndex.textContent =
      lang === 'fr'
        ? `Étude de cas ${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`
        : `Case study ${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  };

  const buildInteractiveModal = (tplClone, slug) => {
    const rootFrag = document.createDocumentFragment();
    const header = document.createElement('div');
    header.className = 'modal-header';

    const sections = {
      overview: document.createElement('div'),
      arch: document.createElement('div'),
      details: document.createElement('div'),
      stack: document.createElement('div')
    };
    Object.values(sections).forEach((el) => (el.className = 'modal-tab-panel'));

    const children = Array.from(tplClone.children);
    let i = 0;
    while (i < children.length) {
      const el = children[i];
      if (el.matches('.meta, h3, .ctx, .lead, .conf')) {
        if (el.matches('.conf')) sections.overview.appendChild(el);
        else header.appendChild(el);
        i++;
        continue;
      }
      if (el.tagName === 'H4') {
        const headingText = (el.textContent || '').toLowerCase();
        const group = [];
        group.push(el);
        i++;
        while (i < children.length && children[i].tagName !== 'H4' && !children[i].matches('.dialog-actions')) {
          group.push(children[i]);
          i++;
        }
        if (headingText.includes('problem') || headingText.includes('problème')) {
          group.forEach((n) => sections.overview.appendChild(n));
        } else if (headingText.includes('architecture')) {
          group.forEach((n) => sections.arch.appendChild(n));
        } else if (headingText.includes('stack') || headingText.includes('technolog')) {
          group.forEach((n) => sections.stack.appendChild(n));
        } else {
          // Contribution & Results → interactive clickable checklist cards + clone summary into overview
          const listWrap = document.createElement('div');
          listWrap.className = 'modal-section-block';
          group.forEach((n) => {
            if (n.tagName === 'UL') {
              n.classList.add('interactive-steps');
              Array.from(n.querySelectorAll('li')).forEach((li, liIdx) => {
                li.classList.add('step-item');
                li.setAttribute('tabindex', '0');
                li.setAttribute('role', 'button');
                li.setAttribute('aria-pressed', 'false');
                const num = document.createElement('span');
                num.className = 'step-num';
                num.setAttribute('aria-hidden', 'true');
                num.textContent = String(liIdx + 1).padStart(2, '0');
                li.prepend(num);
                const toggle = () => {
                  const on = li.classList.toggle('is-checked');
                  li.setAttribute('aria-pressed', String(on));
                };
                li.addEventListener('click', toggle);
                li.addEventListener('keydown', (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggle();
                  }
                });
              });
            }
            listWrap.appendChild(n);
          });
          sections.details.appendChild(listWrap);

          if (headingText.includes('result') || headingText.includes('résultat')) {
            const ovClone = listWrap.cloneNode(true);
            ovClone.querySelectorAll('.step-item').forEach((li) => {
              li.classList.remove('step-item', 'is-checked');
              li.removeAttribute('role');
              li.removeAttribute('tabindex');
              li.removeAttribute('aria-pressed');
              li.querySelector('.step-num')?.remove();
            });
            sections.overview.appendChild(ovClone);
          }
        }
        continue;
      }
      if (el.matches('.dialog-actions')) {
        sections.stack.appendChild(el);
        i++;
        continue;
      }
      sections.overview.appendChild(el);
      i++;
    }

    // Also include interactive architecture preview right inside Overview
    const archWrap = sections.arch.querySelector('.dialog-arch-wrap');
    const archImg = sections.arch.querySelector('img.arch');
    if (archWrap && archImg) {
      const openZoom = () => openDiagramLightbox(archImg.currentSrc || archImg.src, archImg.alt || 'Architecture diagram');
      archWrap.addEventListener('click', openZoom);
      archWrap.setAttribute('role', 'button');
      archWrap.setAttribute('tabindex', '0');
      archWrap.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openZoom();
        }
      });

      const quickArch = document.createElement('button');
      quickArch.type = 'button';
      quickArch.className = 'modal-arch-teaser';
      quickArch.innerHTML = `<img src="${archImg.getAttribute('src')}" alt="${archImg.getAttribute('alt') || ''}"><span><span lang="en">Open interactive architecture ↗</span><span lang="fr">Ouvrir l'architecture interactive ↗</span></span>`;
      quickArch.addEventListener('click', openZoom);
      sections.overview.appendChild(quickArch);

      const zoomBtn = document.createElement('button');
      zoomBtn.type = 'button';
      zoomBtn.className = 'btn btn-secondary modal-zoom-btn';
      zoomBtn.innerHTML = '<span lang="en">Fullscreen zoom &amp; pan ⊕</span><span lang="fr">Zoom &amp; exploration plein écran ⊕</span>';
      zoomBtn.addEventListener('click', openZoom);
      sections.arch.appendChild(zoomBtn);
    }

    // Make stack tokens interactive inside modal Stack tab
    const dStack = sections.stack.querySelector('.dialog-stack');
    if (dStack) {
      const toks = (dStack.textContent || '').split('·').map((t) => t.trim()).filter(Boolean);
      const wrap = document.createElement('div');
      wrap.className = 'modal-stack-grid';
      toks.forEach((tok) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'stack-chip stack-chip-lg';
        b.textContent = tok;
        b.addEventListener('click', () => applyTechFilter(tok, true));
        wrap.appendChild(b);
      });
      dStack.replaceWith(wrap);
      const hint = document.createElement('p');
      hint.className = 'modal-hint';
      hint.innerHTML = '<span lang="en">Click any technology to filter matching projects in the gallery.</span><span lang="fr">Cliquez sur une technologie pour filtrer les projets associés dans la galerie.</span>';
      wrap.after(hint);
    }

    // Add interactive Related Projects inside Stack tab
    const related = getRelatedCards(slug);
    if (related.length) {
      const relHeading = document.createElement('h4');
      relHeading.innerHTML = '<span lang="en">Related projects</span><span lang="fr">Projets associés</span>';
      const relGrid = document.createElement('div');
      relGrid.className = 'related-grid';
      related.forEach((rc) => {
        const rSlug = rc.dataset.slug;
        const rTitleEn = rc.querySelector('.card-title [lang="en"]')?.textContent || '';
        const rTitleFr = rc.querySelector('.card-title [lang="fr"]')?.textContent || '';
        const rCatEn = rc.querySelector('.card-meta .cat [lang="en"]')?.textContent || '';
        const rCatFr = rc.querySelector('.card-meta .cat [lang="fr"]')?.textContent || '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'related-card';
        btn.innerHTML = `<span class="related-cat"><span lang="en">${rCatEn}</span><span lang="fr">${rCatFr}</span></span><strong><span lang="en">${rTitleEn}</span><span lang="fr">${rTitleFr}</span></strong><span class="related-arrow" aria-hidden="true">→</span>`;
        btn.addEventListener('click', () => openProjectModal(rSlug));
        relGrid.appendChild(btn);
      });
      sections.stack.appendChild(relHeading);
      sections.stack.appendChild(relGrid);
    }

    // Build interactive tab bar
    const tabDefs = [
      { id: 'overview', en: 'Overview', fr: 'Synthèse' },
      { id: 'arch', en: 'Architecture', fr: 'Architecture' },
      { id: 'details', en: 'Contribution & Results', fr: 'Contribution & Résultats' },
      { id: 'stack', en: 'Stack & Related', fr: 'Stack & Liens' }
    ];

    const tabBar = document.createElement('div');
    tabBar.className = 'modal-tabs';
    tabBar.setAttribute('role', 'tablist');

    const activateTab = (tabId) => {
      activeModalTab = tabId;
      tabBar.querySelectorAll('.modal-tab').forEach((t) => {
        const on = t.dataset.tab === tabId;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      Object.entries(sections).forEach(([id, panel]) => {
        panel.hidden = id !== tabId;
      });
    };

    tabDefs.forEach((def) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-tab';
      btn.dataset.tab = def.id;
      btn.setAttribute('role', 'tab');
      btn.innerHTML = `<span lang="en">${def.en}</span><span lang="fr">${def.fr}</span>`;
      btn.addEventListener('click', () => activateTab(def.id));
      tabBar.appendChild(btn);
    });

    activateTab(sections[activeModalTab] ? activeModalTab : 'overview');

    rootFrag.appendChild(header);
    rootFrag.appendChild(tabBar);
    rootFrag.appendChild(sections.overview);
    rootFrag.appendChild(sections.arch);
    rootFrag.appendChild(sections.details);
    rootFrag.appendChild(sections.stack);
    return rootFrag;
  };

  function openProjectModal(slug, triggerEl = null) {
    const tpl = document.getElementById(`d-${slug}`);
    if (!tpl || !projectDlg || !projectDlgContent) return;

    activeSlug = slug;
    if (triggerEl) lastTriggerEl = triggerEl;
    if (hoverPreview) hoverPreview.classList.remove('is-shown');

    projectDlgContent.replaceChildren(buildInteractiveModal(tpl.content.cloneNode(true), slug));
    updateProjectNavLabels();
    syncSavedUI();

    if (!projectDlg.open) projectDlg.showModal();
    const scrollBox = projectDlg.querySelector('.dialog-scroll');
    if (scrollBox) scrollBox.scrollTop = 0;

    try {
      history.replaceState(null, '', `#${slug}`);
    } catch {
      // Ignore restricted history error
    }
  }

  if (modalSaveBtn) {
    modalSaveBtn.addEventListener('click', () => {
      if (activeSlug) toggleSaveSlug(activeSlug);
    });
  }

  if (modalCopyBtn) {
    let copyLinkTimer = null;
    modalCopyBtn.addEventListener('click', async () => {
      if (!activeSlug) return;
      const url = `${window.location.origin}${window.location.pathname}#${activeSlug}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        const tmp = document.createElement('input');
        tmp.value = url;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      const origEn = modalCopyBtn.querySelector('[lang="en"]');
      const origFr = modalCopyBtn.querySelector('[lang="fr"]');
      if (origEn) origEn.textContent = 'Copied ✓';
      if (origFr) origFr.textContent = 'Copié ✓';
      if (copyLinkTimer) clearTimeout(copyLinkTimer);
      copyLinkTimer = setTimeout(() => {
        if (origEn) origEn.textContent = 'Copy link';
        if (origFr) origFr.textContent = 'Copier le lien';
      }, 2000);
    });
  }

  const stepProject = (delta) => {
    if (!activeSlug) return;
    const list = getProjectList();
    const idx = list.findIndex((c) => c.dataset.slug === activeSlug);
    if (idx === -1) return;
    const nextIdx = (idx + delta + list.length) % list.length;
    const nextSlug = list[nextIdx].dataset.slug;
    if (nextSlug) openProjectModal(nextSlug);
  };

  document.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-open-project');
      if (slug) openProjectModal(slug, btn);
    });
  });

  if (projectPrevBtn) projectPrevBtn.addEventListener('click', () => stepProject(-1));
  if (projectNextBtn) projectNextBtn.addEventListener('click', () => stepProject(1));

  if (projectDlg) {
    projectDlg.querySelector('.dialog-close')?.addEventListener('click', () => projectDlg.close());
    projectDlg.addEventListener('click', (ev) => {
      if (ev.target === projectDlg) projectDlg.close();
    });
    projectDlg.addEventListener('close', () => {
      activeSlug = null;
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // Ignore history errors
      }
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
    });
  }

  if (lightboxDlg) {
    lightboxDlg.querySelector('.lightbox-close')?.addEventListener('click', () => lightboxDlg.close());
    lightboxDlg.addEventListener('click', (ev) => {
      if (ev.target === lightboxDlg) lightboxDlg.close();
    });
  }

  /* ------------------------------------------------------------------------
     11. Command Palette (Cmd/Ctrl + K)
     ------------------------------------------------------------------------ */
  let cmdItemsFiltered = [];
  let cmdSelectedIdx = 0;

  const buildCommandItems = () => {
    const lang = getLang();
    const items = [];

    // Navigation & quick actions
    const sections = [
      { id: 'projects', fr: 'Projets & Études de cas', en: 'Projects & Case Studies' },
      { id: 'experience', fr: 'Expérience professionnelle', en: 'Professional Experience' },
      { id: 'education', fr: 'Formation & Certifications', en: 'Education & Certifications' },
      { id: 'skills', fr: 'Compétences techniques', en: 'Technical Skills' },
      { id: 'contact', fr: 'Contact', en: 'Contact' }
    ];

    sections.forEach((s) => {
      items.push({
        group: lang === 'fr' ? 'NAVIGATION' : 'NAVIGATION',
        label: s[lang],
        hint: `#${s.id}`,
        keywords: `${s.fr} ${s.en} ${s.id}`,
        action: () => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' })
      });
    });

    // Projects
    curatedOrder.forEach((card) => {
      const slug = card.dataset.slug;
      const title = getCardText(card, '.card-title', lang);
      const cat = getCardText(card, '.card-meta .cat', lang);
      const stack = card.querySelector('.card-stack')?.textContent || '';
      items.push({
        group: lang === 'fr' ? 'PROJETS' : 'PROJECTS',
        label: title,
        hint: cat,
        keywords: `${title} ${cat} ${stack} ${slug}`,
        action: () => openProjectModal(slug)
      });
    });

    // Utility Actions
    items.push(
      {
        group: lang === 'fr' ? 'ACTIONS' : 'ACTIONS',
        label:
          lang === 'fr'
            ? root.dataset.theme === 'dark'
              ? 'Passer en mode clair'
              : 'Passer en mode sombre'
            : root.dataset.theme === 'dark'
              ? 'Switch to light mode'
              : 'Switch to dark mode',
        hint: lang === 'fr' ? 'Thème' : 'Theme',
        keywords: 'theme dark light sombre clair mode',
        action: () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')
      },
      {
        group: lang === 'fr' ? 'ACTIONS' : 'ACTIONS',
        label: lang === 'fr' ? 'Switch language to English' : 'Passer la langue en français',
        hint: 'FR / EN',
        keywords: 'language langue french english francais anglais',
        action: () => setLang(getLang() === 'fr' ? 'en' : 'fr')
      },
      {
        group: lang === 'fr' ? 'ACTIONS' : 'ACTIONS',
        label: lang === 'fr' ? 'Copier l’adresse e-mail' : 'Copy email address',
        hint: 'manelbenabdallah.pro@gmail.com',
        keywords: 'email mail contact copy copier',
        action: () => copyEmail()
      }
    );

    return items;
  };

  const renderCommandList = () => {
    if (!cmdList) return;
    const q = (cmdInput?.value || '').trim().toLowerCase();
    const all = buildCommandItems();
    cmdItemsFiltered = q
      ? all.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.hint.toLowerCase().includes(q) ||
            item.keywords.toLowerCase().includes(q)
        )
      : all;

    cmdSelectedIdx = Math.min(cmdSelectedIdx, Math.max(cmdItemsFiltered.length - 1, 0));

    if (!cmdItemsFiltered.length) {
      const li = document.createElement('li');
      li.className = 'cmd-empty';
      li.textContent = getLang() === 'fr' ? 'Aucun résultat trouvé.' : 'No matching results.';
      cmdList.replaceChildren(li);
      return;
    }

    const frag = document.createDocumentFragment();
    let lastGroup = '';
    cmdItemsFiltered.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        const g = document.createElement('li');
        g.className = 'cmd-group';
        g.textContent = item.group;
        frag.appendChild(g);
        lastGroup = item.group;
      }
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cmd-item ${idx === cmdSelectedIdx ? 'is-selected' : ''}`.trim();
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(idx === cmdSelectedIdx));

      const span = document.createElement('span');
      span.textContent = item.label;
      const small = document.createElement('small');
      small.textContent = item.hint;
      btn.append(span, small);

      btn.addEventListener('click', () => {
        cmdDlg?.close();
        item.action();
      });
      li.appendChild(btn);
      frag.appendChild(li);
    });

    cmdList.replaceChildren(frag);
    cmdList.querySelector('.cmd-item.is-selected')?.scrollIntoView({ block: 'nearest' });
  };

  const openCmdPalette = () => {
    if (!cmdDlg) return;
    cmdSelectedIdx = 0;
    if (cmdInput) cmdInput.value = '';
    renderCommandList();
    if (!cmdDlg.open) cmdDlg.showModal();
    setTimeout(() => cmdInput?.focus(), 20);
  };

  if (cmdOpenBtn) cmdOpenBtn.addEventListener('click', openCmdPalette);
  if (cmdClose) cmdClose.addEventListener('click', () => cmdDlg?.close());
  if (cmdDlg) {
    cmdDlg.addEventListener('click', (ev) => {
      if (ev.target === cmdDlg) cmdDlg.close();
    });
  }
  if (cmdInput) {
    cmdInput.addEventListener('input', () => {
      cmdSelectedIdx = 0;
      renderCommandList();
    });
    cmdInput.addEventListener('keydown', (ev) => {
      if (!cmdItemsFiltered.length) return;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        cmdSelectedIdx = (cmdSelectedIdx + 1) % cmdItemsFiltered.length;
        renderCommandList();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        cmdSelectedIdx = (cmdSelectedIdx - 1 + cmdItemsFiltered.length) % cmdItemsFiltered.length;
        renderCommandList();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        const chosen = cmdItemsFiltered[cmdSelectedIdx];
        cmdDlg?.close();
        if (chosen) chosen.action();
      }
    });
  }

  /* ------------------------------------------------------------------------
     12. One-Click Copy Email
     ------------------------------------------------------------------------ */
  let feedbackTimer = null;
  const copyEmail = async () => {
    const email = 'manelbenabdallah.pro@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = email;
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
    }
    if (copyFeedback) {
      copyFeedback.textContent =
        getLang() === 'fr' ? 'Adresse copiée dans le presse-papiers.' : 'Email copied to clipboard.';
      if (feedbackTimer) clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => {
        copyFeedback.textContent = '';
      }, 2800);
    }
  };

  if (copyEmailBtn) copyEmailBtn.addEventListener('click', copyEmail);

  /* ------------------------------------------------------------------------
     14. Global Keyboard Shortcuts
     ------------------------------------------------------------------------ */
  document.addEventListener('keydown', (ev) => {
    const tag = (ev.target?.tagName || '').toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      if (cmdDlg?.open) cmdDlg.close();
      else openCmdPalette();
      return;
    }

    if (ev.key === '/' && !isTyping && !cmdDlg?.open && !projectDlg?.open) {
      ev.preventDefault();
      openCmdPalette();
      return;
    }

    if (ev.key === 'Escape' && mobileNav?.classList.contains('is-open')) {
      closeMobileNav();
      return;
    }

    if (projectDlg?.open && !lightboxDlg?.open) {
      if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        stepProject(1);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        stepProject(-1);
      }
    }
  });

  /* ------------------------------------------------------------------------
     15. Progressive Scroll Reveal
     ------------------------------------------------------------------------ */
  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  if (!prefersReduced && 'IntersectionObserver' in window && revealItems.length) {
    body.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     16. Initialize State & Deep-Link Hash Handling
     ------------------------------------------------------------------------ */
  setLang(initialLang);
  applyProjectFilters();
  updateScrollUI();

  const initialHash = window.location.hash.slice(1);
  if (initialHash) {
    const matchedCard = cards.find((c) => c.dataset.slug === initialHash);
    if (matchedCard) {
      openProjectModal(initialHash, matchedCard);
    }
  }
  /* ------------------------------------------------------------------------
     17. Subtle Embedded PCB × AI Neural Constellation Canvas (Hero)
     ------------------------------------------------------------------------ */
  const initSignalCanvas = () => {
    const canvas = document.getElementById('signal-canvas');
    const heroEl = document.getElementById('top');
    if (!canvas || !heroEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let nodes = [];
    let edges = [];
    let pulses = [];
    let mouse = { x: -9999, y: -9999, active: false };
    let rafId = null;
    let heroVisible = true;
    let docVisible = !document.hidden;

    const getPalette = () => {
      const dark = root.dataset.theme === 'dark';
      return {
        trace: dark ? 'rgba(217, 167, 173, 0.22)' : 'rgba(117, 75, 88, 0.16)',
        neural: dark ? 'rgba(187, 170, 209, 0.2)' : 'rgba(193, 139, 145, 0.22)',
        node: dark ? 'rgba(217, 167, 173, 0.44)' : 'rgba(117, 75, 88, 0.34)',
        nodeGlow: dark ? 'rgba(187, 170, 209, 0.8)' : 'rgba(117, 75, 88, 0.65)',
        pulse: dark ? 'rgba(238, 202, 208, 0.9)' : 'rgba(117, 75, 88, 0.78)'
      };
    };

    const seed = (n) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    const buildGraph = () => {
      nodes = [];
      edges = [];
      pulses = [];
      const count = width < 700 ? 18 : 30;

      for (let i = 0; i < count; i++) {
        // Concentrate slightly more toward the right/upper half around the portrait frame
        const rx = seed(i * 3 + 1);
        const ry = seed(i * 3 + 2);
        const x = (0.06 + rx * 0.9) * width;
        const y = (0.08 + ry * 0.84) * height;
        const isVia = i % 4 === 0;
        nodes.push({ x, y, isVia, r: isVia ? 3.2 : 1.9 });
      }

      for (let i = 0; i < nodes.length; i++) {
        let links = 0;
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.hypot(dx, dy);
          if (dist < (width < 700 ? 140 : 210) && links < 2) {
            // Mix orthogonal-chamfered PCB routing with diagonal neural edges
            const kind = (i + j) % 3 === 0 ? 'neural' : 'pcb';
            edges.push({ a: i, b: j, kind });
            links++;
          }
        }
      }

      const pulseCount = Math.min(edges.length, width < 700 ? 4 : 7);
      for (let k = 0; k < pulseCount; k++) {
        pulses.push({
          edgeIdx: Math.floor((k / pulseCount) * edges.length),
          t: seed(k * 7 + 5),
          speed: 0.0018 + seed(k * 11 + 2) * 0.0016
        });
      }
    };

    const resize = () => {
      const rect = heroEl.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildGraph();
      drawFrame(false);
    };

    const getEdgePoint = (edge, t) => {
      const a = nodes[edge.a];
      const b = nodes[edge.b];
      if (edge.kind === 'neural') {
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      // 45° chamfered PCB routing elbow
      const midX = a.x + (b.x - a.x) * 0.55;
      const p1 = { x: midX, y: a.y };
      const p2 = { x: midX + (b.x > midX ? 1 : -1) * Math.min(Math.abs(b.x - midX), Math.abs(b.y - a.y) * 0.5), y: b.y };
      if (t < 0.45) {
        const u = t / 0.45;
        return { x: a.x + (p1.x - a.x) * u, y: a.y };
      }
      if (t < 0.72) {
        const u = (t - 0.45) / 0.27;
        return { x: p1.x + (p2.x - p1.x) * u, y: p1.y + (p2.y - p1.y) * u };
      }
      const u = (t - 0.72) / 0.28;
      return { x: p2.x + (b.x - p2.x) * u, y: b.y };
    };

    const drawEdge = (edge) => {
      const a = nodes[edge.a];
      const b = nodes[edge.b];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      if (edge.kind === 'neural') {
        ctx.lineTo(b.x, b.y);
      } else {
        const midX = a.x + (b.x - a.x) * 0.55;
        const p2x = midX + (b.x > midX ? 1 : -1) * Math.min(Math.abs(b.x - midX), Math.abs(b.y - a.y) * 0.5);
        ctx.lineTo(midX, a.y);
        ctx.lineTo(p2x, b.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    };

    const drawFrame = (advance) => {
      const pal = getPalette();
      ctx.clearRect(0, 0, width, height);

      // Draw edges (with delicate differential parallel line on select PCB routes)
      ctx.lineWidth = 0.95;
      edges.forEach((edge, idx) => {
        ctx.strokeStyle = edge.kind === 'neural' ? pal.neural : pal.trace;
        drawEdge(edge);
        if (edge.kind === 'pcb' && idx % 4 === 0) {
          ctx.save();
          ctx.translate(0, 4);
          ctx.globalAlpha = 0.52;
          drawEdge(edge);
          ctx.restore();
        }
      });

      // Draw delicate nodes & PCB hollow vias
      nodes.forEach((node) => {
        const near = mouse.active ? Math.max(0, 1 - Math.hypot(node.x - mouse.x, node.y - mouse.y) / 170) : 0;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r + near * 1.4, 0, Math.PI * 2);
        if (node.isVia) {
          ctx.strokeStyle = near > 0.1 ? pal.nodeGlow : pal.node;
          ctx.lineWidth = 1;
          ctx.stroke();
          if (near > 0.15) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, 1.3, 0, Math.PI * 2);
            ctx.fillStyle = pal.pulse;
            ctx.fill();
          }
        } else {
          ctx.fillStyle = near > 0.1 ? pal.nodeGlow : pal.node;
          ctx.fill();
        }
      });

      // Draw quiet signal pulses gliding along PCB/neural paths
      if (!prefersReduced) {
        pulses.forEach((p) => {
          const edge = edges[p.edgeIdx];
          if (!edge) return;
          if (advance) {
            p.t += p.speed;
            if (p.t >= 1) {
              p.t = 0;
              p.edgeIdx = (p.edgeIdx + 3) % edges.length;
            }
          }
          const pt = getEdgePoint(edge, p.t);
          const alpha = Math.sin(p.t * Math.PI);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = pal.pulse;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = pal.neural;
          ctx.fill();
          ctx.restore();
        });
      }
    };

    const tick = () => {
      if (!heroVisible || !docVisible || prefersReduced) {
        rafId = null;
        return;
      }
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (!rafId && heroVisible && docVisible && !prefersReduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (hasFinePointer && !prefersReduced) {
      heroEl.addEventListener('pointermove', (ev) => {
        const rect = heroEl.getBoundingClientRect();
        mouse.x = ev.clientX - rect.left;
        mouse.y = ev.clientY - rect.top;
        mouse.active = true;
      });
      heroEl.addEventListener('pointerleave', () => {
        mouse.active = false;
      });
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0]?.isIntersecting ?? true;
          if (heroVisible) start();
        },
        { threshold: 0.02 }
      );
      io.observe(heroEl);
    }

    document.addEventListener('visibilitychange', () => {
      docVisible = !document.hidden;
      if (docVisible) start();
    });

    const mo = new MutationObserver(() => drawFrame(false));
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    window.addEventListener('resize', resize, { passive: true });
    resize();
    start();
  };

  initSignalCanvas();
})();

