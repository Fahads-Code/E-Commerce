/**
 * RIVAYAT — Storefront interactions
 * Handles navigation, search, filtering, cart, and UI helpers.
 */
(() => {
  'use strict';

  // ---------------------------
  // Utilities
  // ---------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const formatPKR = (amount) => {
    const n = Number(amount) || 0;
    return 'PKR ' + n.toLocaleString('en-PK');
  };

  const FREE_SHIPPING_THRESHOLD = 5000;

  // ---------------------------
  // Header scroll state
  // ---------------------------
  const header = $('#site-header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------------------------
  // Mobile navigation
  // ---------------------------
  const menuToggle = $('#mobile-menu-toggle');
  const mobileNavClose = $('#mobile-nav-close');
  const mainNav = $('#main-nav');
  const navBackdrop = $('#nav-backdrop');
  const navLinks = $$('.nav-link', mainNav ? mainNav : document);

  const openNav = () => {
    if (!mainNav) return;
    mainNav.classList.add('open');
    if (navBackdrop) {
      navBackdrop.classList.add('open');
      navBackdrop.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('nav-open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'true');
    if (mobileNavClose) mobileNavClose.focus({ preventScroll: true });
  };

  const closeNav = (restoreFocus = false) => {
    if (!mainNav) return;
    const wasOpen = mainNav.classList.contains('open');
    mainNav.classList.remove('open');
    if (navBackdrop) {
      navBackdrop.classList.remove('open');
      navBackdrop.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('nav-open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    if (restoreFocus && wasOpen && menuToggle) menuToggle.focus({ preventScroll: true });
  };

  if (menuToggle) menuToggle.addEventListener('click', openNav);
  if (mobileNavClose) mobileNavClose.addEventListener('click', () => closeNav(true));
  if (navBackdrop) navBackdrop.addEventListener('click', () => closeNav(true));

  // Close nav when clicking a nav link
  navLinks.forEach(link => {
    link.addEventListener('click', () => closeNav());
  });

  // Close nav when clicking outside on mobile
  document.addEventListener('click', (e) => {
    if (!mainNav || !mainNav.classList.contains('open')) return;
    const withinNav = mainNav.contains(e.target);
    const withinToggle = menuToggle && menuToggle.contains(e.target);
    if (!withinNav && !withinToggle) closeNav();
  });

  // Reset drawer when resizing back to desktop
  const desktopQuery = window.matchMedia('(min-width: 981px)');
  const handleDesktopResize = (e) => {
    if (e.matches) closeNav();
  };
  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', handleDesktopResize);
  } else if (typeof desktopQuery.addListener === 'function') {
    desktopQuery.addListener(handleDesktopResize);
  }

  // Highlight the nav link for the section in view
  const spySections = navLinks
    .map(link => {
      const href = link.getAttribute('href');
      return href && href.startsWith('#') ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  const setActiveNavLink = (id) => {
    navLinks.forEach(link => {
      const isActive = link.getAttribute('href') === '#' + id;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };

  if ('IntersectionObserver' in window && spySections.length) {
    const spyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActiveNavLink(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

    spySections.forEach(section => spyObserver.observe(section));
  }

  // ---------------------------
  // Search
  // ---------------------------
  const searchToggle = $('#search-toggle');
  const searchBar = $('#search-bar');
  const searchInput = $('#search-input');
  const searchClose = $('#search-close');

  const openSearch = () => {
    if (!searchBar) return;
    searchBar.classList.add('open');
    searchBar.setAttribute('aria-hidden', 'false');
    if (searchToggle) searchToggle.setAttribute('aria-expanded', 'true');
    if (searchInput) searchInput.focus();
  };

  const closeSearch = () => {
    if (!searchBar) return;
    searchBar.classList.remove('open');
    searchBar.setAttribute('aria-hidden', 'true');
    if (searchToggle) searchToggle.setAttribute('aria-expanded', 'false');
    if (searchInput) searchInput.value = '';
    applyFilters(activeFilter, '');
  };

  if (searchToggle) {
    searchToggle.addEventListener('click', () => {
      if (searchBar && searchBar.classList.contains('open')) closeSearch();
      else openSearch();
    });
  }
  if (searchClose) searchClose.addEventListener('click', closeSearch);

  // ---------------------------
  // Product filtering
  // ---------------------------
  const filterTabs = $$('.filter-tab');
  const productCards = $$('.product-card');
  let activeFilter = 'all';

  function applyFilters(category, query) {
    const q = (query || '').trim().toLowerCase();
    productCards.forEach(card => {
      const cardCategory = card.getAttribute('data-category');
      const name = (card.querySelector('.product-name')?.textContent || '').toLowerCase();
      const catLabel = (card.querySelector('.product-category')?.textContent || '').toLowerCase();
      const matchesCategory = category === 'all' || cardCategory === category;
      const matchesQuery = !q || name.includes(q) || catLabel.includes(q);
      card.classList.toggle('is-hidden', !(matchesCategory && matchesQuery));
    });
  }

  function setActiveFilter(category) {
    activeFilter = category;
    filterTabs.forEach(tab => {
      const isActive = tab.getAttribute('data-filter') === category;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    applyFilters(activeFilter, searchInput ? searchInput.value : '');
  }

  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const cat = tab.getAttribute('data-filter') || 'all';
      setActiveFilter(cat);
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      applyFilters(activeFilter, e.target.value);
      const productsSection = $('#new-arrivals');
      if (productsSection && e.target.value.trim().length > 0) {
        const rect = productsSection.getBoundingClientRect();
        if (rect.top > window.innerHeight || rect.bottom < 100) {
          productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  }

  // Collection cards & footer links that filter products
  $$('.collection-card[data-filter]').forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.getAttribute('data-filter') || 'all';
      setTimeout(() => setActiveFilter(cat), 60);
    });
  });

  $$('[data-filter-link]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const cat = link.getAttribute('data-filter-link') || 'all';
      setActiveFilter(cat);
      const target = $('#new-arrivals');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const viewAllBtn = $('#view-all-btn');
  if (viewAllBtn) {
    viewAllBtn.addEventListener('click', (e) => {
      e.preventDefault();
      setActiveFilter('all');
      if (searchInput) searchInput.value = '';
      const target = $('#new-arrivals');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // ---------------------------
  // Cart
  // ---------------------------
  const cartOverlay = $('#cart-overlay');
  const cartTrigger = $('#cart-trigger');
  const cartClose = $('#cart-close');
  const cartItemsEl = $('#cart-items');
  const cartEmptyEl = $('#cart-empty');
  const cartFooter = $('#cart-footer');
  const cartCountEl = $('#cart-count');
  const cartSubtotalEl = $('#cart-subtotal');
  const shippingNoteText = $('#shipping-note-text');
  const shippingBarFill = $('#shipping-bar-fill');
  const cartStartShopping = $('#cart-start-shopping');
  const checkoutBtn = $('#checkout-btn');

  let cart = [];

  function loadCart() {
    try {
      const raw = localStorage.getItem('rivayat_cart');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) cart = parsed.filter(item => item && item.id && item.name);
      }
    } catch (_) {
      cart = [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem('rivayat_cart', JSON.stringify(cart));
    } catch (_) {
      // ignore storage errors
    }
  }

  function cartItemCount() {
    return cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  }

  function cartSubtotal() {
    return cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.qty) || 0)), 0);
  }

  function openCart() {
    if (!cartOverlay) return;
    cartOverlay.classList.add('open');
    cartOverlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cart-open');
    renderCart();
  }

  function closeCart() {
    if (!cartOverlay) return;
    cartOverlay.classList.remove('open');
    cartOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderCart() {
    const count = cartItemCount();
    const subtotal = cartSubtotal();

    if (cartCountEl) {
      cartCountEl.textContent = String(count);
      cartCountEl.classList.toggle('show', count > 0);
    }

    if (cartSubtotalEl) cartSubtotalEl.textContent = formatPKR(subtotal);

    if (shippingBarFill) {
      const progress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD);
      shippingBarFill.style.width = (progress * 100) + '%';
    }
    if (shippingNoteText) {
      if (subtotal === 0) {
        shippingNoteText.textContent = 'Complimentary delivery on orders over PKR 5,000';
      } else if (subtotal >= FREE_SHIPPING_THRESHOLD) {
        shippingNoteText.textContent = 'Your order qualifies for complimentary delivery.';
      } else {
        const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
        shippingNoteText.textContent = 'Add ' + formatPKR(remaining) + ' more for complimentary delivery.';
      }
    }

    const isEmpty = cart.length === 0;
    if (cartEmptyEl) cartEmptyEl.style.display = isEmpty ? 'block' : 'none';
    if (cartItemsEl) cartItemsEl.style.display = isEmpty ? 'none' : 'flex';
    if (cartFooter) cartFooter.classList.toggle('hidden', isEmpty);

    if (!cartItemsEl) return;
    cartItemsEl.innerHTML = '';
    cart.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML =
        '<img class="cart-item-img" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '">' +
        '<div class="cart-item-info">' +
          '<div class="cart-item-top">' +
            '<p class="cart-item-name">' + escapeHtml(item.name) + '</p>' +
            '<button class="cart-item-remove" aria-label="Remove ' + escapeHtml(item.name) + '" data-remove-id="' + escapeHtml(item.id) + '">&times;</button>' +
          '</div>' +
          '<p class="cart-item-price">' + formatPKR(item.price) + '</p>' +
          '<div class="cart-item-bottom">' +
            '<div class="qty-control" aria-label="Quantity controls">' +
              '<button class="qty-btn" data-qty-action="decrease" data-id="' + escapeHtml(item.id) + '" aria-label="Decrease quantity">-</button>' +
              '<span class="qty-value">' + item.qty + '</span>' +
              '<button class="qty-btn" data-qty-action="increase" data-id="' + escapeHtml(item.id) + '" aria-label="Increase quantity">+</button>' +
            '</div>' +
            '<span class="cart-item-line-total">' + formatPKR(item.price * item.qty) + '</span>' +
          '</div>' +
        '</div>';
      cartItemsEl.appendChild(row);
    });
  }

  function addToCart(product) {
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        image: product.image,
        qty: 1
      });
    }
    saveCart();
    renderCart();
    openCart();
  }

  function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    renderCart();
  }

  function updateQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(i => i.id !== id);
    }
    saveCart();
    renderCart();
  }

  if (cartTrigger) cartTrigger.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);

  if (cartOverlay) {
    cartOverlay.addEventListener('click', (e) => {
      if (e.target === cartOverlay) closeCart();
    });
  }

  if (cartStartShopping) {
    cartStartShopping.addEventListener('click', () => {
      closeCart();
    });
  }

  if (cartItemsEl) {
    cartItemsEl.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-remove-id]');
      if (removeBtn) {
        removeFromCart(removeBtn.getAttribute('data-remove-id'));
        return;
      }
      const qtyBtn = e.target.closest('[data-qty-action]');
      if (qtyBtn) {
        const id = qtyBtn.getAttribute('data-id');
        const action = qtyBtn.getAttribute('data-qty-action');
        updateQty(id, action === 'increase' ? 1 : -1);
      }
    });
  }

  $$('.quick-add').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const product = {
        id: btn.getAttribute('data-id'),
        name: btn.getAttribute('data-name'),
        price: btn.getAttribute('data-price'),
        image: btn.getAttribute('data-image')
      };
      addToCart(product);
      const original = btn.textContent;
      btn.textContent = 'Added';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = original;
        btn.disabled = false;
      }, 900);
    });
  });

  // ---------------------------
  // Modal (placeholders / checkout)
  // ---------------------------
  const modalOverlay = $('#modal-overlay');
  const modalTitle = $('#modal-title');
  const modalMessage = $('#modal-message');
  const modalClose = $('#modal-close');
  const modalOk = $('#modal-ok');

  function openModal(title, message) {
    if (modalTitle) modalTitle.textContent = title;
    if (modalMessage) modalMessage.textContent = message;
    if (modalOverlay) {
      modalOverlay.classList.add('open');
      modalOverlay.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('modal-open');
  }

  function closeModal() {
    if (modalOverlay) {
      modalOverlay.classList.remove('open');
      modalOverlay.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('modal-open');
  }

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalOk) modalOk.addEventListener('click', closeModal);
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (cart.length === 0) return;
      const total = formatPKR(cartSubtotal());
      closeCart();
      openModal(
        'Checkout Coming Soon',
        'Your bag total is ' + total + '. Online checkout is being set up. To place your order, please contact us on WhatsApp or email and we will assist you personally.'
      );
    });
  }

  $$('.footer-placeholder-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.getAttribute('data-page') || 'This page';
      openModal(page, page + ' is being prepared for the full store launch. Please check back soon.');
    });
  });

  // ---------------------------
  // Newsletter
  // ---------------------------
  const newsletterForm = $('#newsletter-form');
  const newsletterEmail = $('#newsletter-email');
  const newsletterNote = $('#newsletter-note');

  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (newsletterEmail ? newsletterEmail.value : '').trim();
      const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!email) {
        if (newsletterNote) {
          newsletterNote.textContent = 'Please enter your email address.';
          newsletterNote.className = 'newsletter-note error';
        }
        if (newsletterEmail) newsletterEmail.focus();
        return;
      }

      if (!isValid) {
        if (newsletterNote) {
          newsletterNote.textContent = 'Please enter a valid email address.';
          newsletterNote.className = 'newsletter-note error';
        }
        if (newsletterEmail) newsletterEmail.focus();
        return;
      }

      if (newsletterNote) {
        newsletterNote.textContent = 'Thank you for subscribing. We\'ll be in touch with our latest arrivals and offers.';
        newsletterNote.className = 'newsletter-note success';
      }
      if (newsletterEmail) newsletterEmail.value = '';
    });
  }

  // ---------------------------
  // Back to top
  // ---------------------------
  const backToTop = $('#back-to-top');
  const toggleBackToTop = () => {
    if (!backToTop) return;
    backToTop.classList.toggle('show', window.scrollY > 700);
  };
  window.addEventListener('scroll', toggleBackToTop, { passive: true });
  toggleBackToTop();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Close mobile nav on in-page anchor click
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', () => {
      if (mainNav && mainNav.classList.contains('open')) closeNav();
    });
  });

  // Global escape handler
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeNav();
      closeSearch();
      closeCart();
      closeModal();
    }
  });

  // ---------------------------
  // Hero video rotation (clothing videos)
  // ---------------------------
  const heroVideo = $('#hero-video');
  const heroFallback = $('.hero-image-fallback');

  const heroVideoSources = [
    'https://www.pexels.com/download/video/19791641/', // Eastern dresses (Pakistani clothing ad style)
    'https://www.pexels.com/download/video/19791645/', // Eastern dresses 4K
    'https://www.pexels.com/download/video/19791644/'  // Eastern dresses 4K
  ];

  function initHeroVideoRotation() {
    if (!heroVideo) return;

    let currentIndex = 0;
    let timer = null;
    let isSwitching = false;

    const showFallback = () => {
      heroVideo.style.display = 'none';
      if (heroFallback) heroFallback.style.display = 'block';
    };

    const clearTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const scheduleNext = () => {
      clearTimer();
      timer = setTimeout(() => {
        goToNext();
      }, 8000);
    };

    const playCurrent = () => {
      heroVideo.muted = true;
      heroVideo.playsInline = true;
      const p = heroVideo.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Autoplay might be blocked; keep trying on next switch.
        });
      }
    };

    const setAndPlay = (index) => {
      if (!heroVideoSources.length) {
        showFallback();
        return;
      }
      currentIndex = index % heroVideoSources.length;
      const src = heroVideoSources[currentIndex];
      isSwitching = true;

      // preload next source, swap when ready (no image flash)
      heroVideo.src = src;
      heroVideo.load();

      const onCanPlay = () => {
        heroVideo.removeEventListener('canplay', onCanPlay);
        playCurrent();
        isSwitching = false;
        scheduleNext();
      };

      const onError = () => {
        heroVideo.removeEventListener('error', onError);
        heroVideo.removeEventListener('canplay', onCanPlay);
        // remove bad source and try next
        const badIndex = heroVideoSources.indexOf(src);
        if (badIndex > -1) heroVideoSources.splice(badIndex, 1);
        isSwitching = false;
        if (!heroVideoSources.length) {
          showFallback();
          return;
        }
        if (currentIndex >= heroVideoSources.length) currentIndex = 0;
        setAndPlay(currentIndex);
      };

      heroVideo.addEventListener('canplay', onCanPlay, { once: true });
      heroVideo.addEventListener('error', onError, { once: true });
    };

    const goToNext = () => {
      if (isSwitching || !heroVideoSources.length) return;
      const next = (currentIndex + 1) % heroVideoSources.length;
      setAndPlay(next);
    };

    // Make sure first video plays
    heroVideo.muted = true;
    heroVideo.playsInline = true;
    heroVideo.loop = false; // we handle rotation manually
    heroVideo.addEventListener('ended', () => {
      // If a video ends before timer, move to next
      if (!isSwitching) goToNext();
    });

    // Start playback for the initial source already in HTML
    playCurrent();
    scheduleNext();
  }

  initHeroVideoRotation();

  // ---------------------------
  // Init
  // ---------------------------
  loadCart();
  renderCart();
})();
