(() => {
  const root = document.documentElement;
  const themeButton = document.getElementById('theme-toggle');
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* The page also works without browser storage. */ } };
  function updateThemeLabel() {
    const dark = root.dataset.theme === 'dark';
    themeButton.querySelector('.button-label').textContent = dark ? 'Light mode' : 'Dark mode';
    themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeButton.querySelector('.moon-icon').toggleAttribute('hidden', dark);
    themeButton.querySelector('.sun-icon').toggleAttribute('hidden', !dark);
    document.querySelector('meta[name="theme-color"]').content = dark ? '#161c21' : '#fafaf9';
  }
  updateThemeLabel();
  themeButton.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('zg-theme', root.dataset.theme);
    updateThemeLabel();
  });
  media.addEventListener('change', (event) => {
    if (!['light', 'dark'].includes(read('zg-theme'))) {
      root.dataset.theme = event.matches ? 'dark' : 'light';
      updateThemeLabel();
    }
  });
  const sectionLinks = [...document.querySelectorAll('.section-nav a, .mobile-section-nav nav a')];
  const sections = [...document.querySelectorAll('main > section, .research-area')];
  const mobileMenu = document.querySelector('.mobile-section-nav details');
  let navPending = false;
  const updateSection = () => {
    let current = sections[0].id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= 86) current = section.id === 'cyclone-lifelines' ? 'healthcare-risk' : section.id;
    }
    if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) current = sections.at(-1).id;
    sectionLinks.forEach(link => {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    navPending = false;
  };
  window.addEventListener('scroll', () => {
    if (!navPending) { navPending = true; requestAnimationFrame(updateSection); }
  }, {passive: true});
  window.addEventListener('resize', updateSection);
  sectionLinks.forEach(link => link.addEventListener('click', () => { mobileMenu.open = false; }));
  document.addEventListener('click', event => {
    if (!mobileMenu.contains(event.target)) mobileMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });
  updateSection();

  const viewer = document.getElementById('figure-viewer');
  const viewerImage = document.getElementById('viewer-image');
  const viewerStage = viewer.querySelector('.viewer-stage');
  const zoomButton = document.getElementById('viewer-zoom');
  const viewerAnimation = document.getElementById('viewer-animation');
  let viewerSlide = null;
  const setZoom = zoomed => {
    viewerStage.classList.toggle('is-zoomed', zoomed);
    zoomButton.textContent = zoomed ? 'Fit to screen' : 'Zoom in';
    zoomButton.setAttribute('aria-pressed', String(zoomed));
    viewerStage.scrollTo(0, 0);
  };
  if (typeof viewer.showModal === 'function') {
    document.querySelectorAll('.figure-open, .figure-enlarge').forEach(link => {
      link.addEventListener('click', event => {
        if (link.classList.contains('figure-enlarge') && link.pathname.endsWith('.pdf')) return;
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        const slide = link.closest('.gallery-slide');
        const source = slide.querySelector('img');
        viewerSlide = source.dataset.animationSrc ? slide : null;
        viewerAnimation.hidden = !viewerSlide;
        const playing = viewerSlide?.querySelector('.animation-toggle').getAttribute('aria-pressed') === 'true';
        viewerAnimation.textContent = playing ? 'Pause animation' : 'Play animation';
        viewerAnimation.setAttribute('aria-pressed', String(playing));
        viewerImage.src = source.currentSrc || source.src;
        const key = slide.querySelector('.map-key');
        document.getElementById('viewer-key').replaceChildren(...(key ? [key.cloneNode(true)] : []));
        viewerImage.alt = source.alt;
        viewerStage.style.setProperty('--figure-width', `${source.naturalWidth || source.getAttribute('width')}px`);
        document.getElementById('viewer-caption').textContent = slide.querySelector('figcaption').textContent;
        document.getElementById('viewer-original').href = link.href;
        setZoom(false);
        viewer.showModal();
      });
    });
    viewerImage.addEventListener('click', () => zoomButton.click());
    zoomButton.addEventListener('click', () => setZoom(!viewerStage.classList.contains('is-zoomed')));
    document.getElementById('viewer-close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const box = viewer.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
    });
  }
  const setAnimation = (slide, playing) => {
    const img = slide.querySelector('[data-animation-src]');
    if (!img) return;
    img.src = playing ? img.dataset.animationSrc : img.dataset.posterSrc;
    const button = slide.querySelector('.animation-toggle');
    button.textContent = playing ? 'Pause animation' : 'Play animation';
    button.setAttribute('aria-pressed', String(playing));
    if (viewerSlide === slide) {
      viewerImage.src = img.src;
      viewerAnimation.textContent = button.textContent;
      viewerAnimation.setAttribute('aria-pressed', String(playing));
    }
  };
  const pauseAnimation = slide => setAnimation(slide, false);
  viewerAnimation.addEventListener('click', () => {
    if (viewerSlide) setAnimation(viewerSlide, viewerAnimation.getAttribute('aria-pressed') !== 'true');
  });
  viewer.addEventListener('close', () => {
    if (viewerSlide) pauseAnimation(viewerSlide);
    viewerSlide = null;
    viewerImage.removeAttribute('src');
  });
  document.querySelectorAll('.animation-toggle').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      const slide = button.closest('.gallery-slide');
      setAnimation(slide, button.getAttribute('aria-pressed') !== 'true');
    });
  });
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', event => {
    if (event.matches) document.querySelectorAll('.gallery-slide').forEach(pauseAnimation);
  });
  document.querySelectorAll('[data-gallery]').forEach(gallery => {
    const slides = [...gallery.querySelectorAll('.gallery-slide')];
    if (slides.length < 2) return;
    let current = 0;
    let gesture = null;
    let suppressClick = false;
    const stage = gallery.querySelector('.gallery-stage');
    const strip = gallery.querySelector('.map-switch');
    const buttons = [...gallery.querySelectorAll('[data-index]')];
    const show = next => {
      const hadSlideFocus = slides.some(slide => slide.contains(document.activeElement));
      slides.forEach(pauseAnimation);
      current = (next + slides.length) % slides.length;
      slides.forEach((slide, index) => slide.hidden = index !== current);
      gallery.querySelector('.gallery-count').textContent = `${current + 1} / ${slides.length}`;
      gallery.querySelector('.gallery-select').value = String(current);
      buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i===current)));
      if (hadSlideFocus) slides[current].querySelector('.figure-open').focus({preventScroll: true});
    };
    if (strip) {
      strip.hidden = false;
      buttons.forEach(button => button.addEventListener('click', () => show(Number(button.dataset.index))));
    }
    // A citation or bookmark selects its own result before scrolling the page.
    const follow = hash => {
      const index = slides.findIndex(slide => '#'+slide.id === hash);
      if (index < 0) return;
      show(index);
      const target = (hash === '#healthcare-risk' && gallery.closest('article')) || gallery;
      target.scrollIntoView({block: 'start'});
    };
    const restore = () => follow(location.hash);
    window.addEventListener('hashchange', restore);
    window.addEventListener('load', () => requestAnimationFrame(restore), {once: true});
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      if (slides.some(slide => '#' + slide.id === link.hash)) {
        link.addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          if (location.hash !== link.hash) history.pushState(null, '', link.hash);
          follow(link.hash);
          const control = strip && strip.clientWidth ? buttons[current] : gallery.querySelector('select');
          control.focus({preventScroll: true});
        });
      }
    });
    gallery.querySelector('.gallery-toolbar').hidden = false;
    gallery.querySelector('.gallery-controls').hidden = false;
    gallery.querySelector('.gallery-select').addEventListener('change', event => show(Number(event.target.value)));
    gallery.querySelector('.gallery-prev').addEventListener('click', () => show(current - 1));
    gallery.querySelector('.gallery-next').addEventListener('click', () => show(current + 1));
    gallery.addEventListener('keydown', event => {
      if (event.target.matches('select')) return;
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
      if (event.target.hasAttribute('data-index')) buttons[current].focus({preventScroll:true});
    });
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
      gesture = {x: event.clientX, y: event.clientY};
      suppressClick = false;
    });
    stage.addEventListener('pointerup', event => {
      if (!gesture) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      gesture = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        suppressClick = true;
        show(current + (dx < 0 ? 1 : -1));
      }
    });
    stage.addEventListener('pointercancel', () => { gesture = null; });
    stage.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) gesture = null;
    }, {passive: true});
    stage.addEventListener('dragstart', event => event.preventDefault());
    stage.addEventListener('click', event => {
      if (suppressClick) {
        event.preventDefault();
        suppressClick = false;
      }
    }, true);
  });
})();
