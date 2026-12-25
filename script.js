import {
  PRIMARY_CTA,
  CTA_COPY,
  TALLY_FORM_ID,
  TALLY_SCRIPT_SRC,
  tallyCtaUrl,
  tallyHiddenFields,
  appCtaUrl,
  TALLY_FALLBACK_URL,
} from './src/config/cta.ts';

(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var root = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var prefersReduced = function () { return !!(reduceQuery && reduceQuery.matches); };

  /* ---------- Theme ---------- */
  var themeToggle = $('#themeToggle');
  function syncThemeUI() {
    if (!themeToggle) return;
    var dark = root.getAttribute('data-theme') === 'dark';
    var label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }
  syncThemeUI();
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('vouch-theme', next); } catch (e) {}
      syncThemeUI();
    });
  }
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (darkQuery && darkQuery.addEventListener) {
    darkQuery.addEventListener('change', function (e) {
      var stored = null;
      try { stored = localStorage.getItem('vouch-theme'); } catch (err) {}
      if (stored !== 'light' && stored !== 'dark') {
        root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
        syncThemeUI();
      }
    });
  }

  /* ---------- Header: scrolled state + scroll progress ---------- */
  var header = $('#siteHeader');
  var scrollBar = $('#scrollBar');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.pageYOffset || window.scrollY || 0;
      if (header) header.classList.toggle('is-scrolled', y > 8);
      if (scrollBar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        scrollBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Mobile menu ---------- */
  var menuToggle = $('#menuToggle');
  var mobileMenu = $('#mobileMenu');
  function closeMenu() {
    if (!mobileMenu || !menuToggle) return;
    mobileMenu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      var open = mobileMenu.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('a', mobileMenu).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    document.addEventListener('click', function (e) {
      if (mobileMenu.classList.contains('is-open') && header && !header.contains(e.target)) closeMenu();
    });
    var wideQuery = window.matchMedia ? window.matchMedia('(min-width: 901px)') : null;
    if (wideQuery && wideQuery.addEventListener) wideQuery.addEventListener('change', function (e) { if (e.matches) closeMenu(); });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReduced()) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Scroll spy for nav ---------- */
  var spySections = ['features', 'disputes', 'tiers', 'community', 'faq'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if ('IntersectionObserver' in window && spySections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var hash = '#' + entry.target.id;
        $$('[data-nav]').forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === hash); });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    spySections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Helpers ---------- */
  function swapText(el) {
    if (!el) return;
    el.classList.remove('swap-in');
    void el.offsetWidth;
    el.classList.add('swap-in');
  }

  function animateNumber(el, from, to, format, duration) {
    if (!el) return;
    if (el._raf) { window.cancelAnimationFrame(el._raf); el._raf = 0; }
    var total = typeof duration === 'number' ? duration : 350;
    if (prefersReduced() || total <= 0) { el.textContent = format(to, true); return; }
    var start = window.performance && performance.now ? performance.now() : Date.now();
    function tick(now) {
      var p = Math.min(1, (now - start) / total);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = format(from + (to - from) * e, false);
      if (p < 1) {
        el._raf = window.requestAnimationFrame(tick);
      } else {
        el._raf = 0;
        el.textContent = format(to, true);
      }
    }
    el._raf = window.requestAnimationFrame(tick);
  }

  function bindTabKeys(tabs, onSelect) {
    tabs.forEach(function (tab, i) {
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        tabs[next].focus();
        onSelect(next);
      });
    });
  }

  /* ---------- Seller lookup ---------- */
  var SELLERS = [
    { handle: '@loomandlane', tier: 'Gold', tierBg: '#FFE08A', deliveries: 214, deliveriesBar: 86, indie: 86, indieBar: 86, rate: 1.4, open: '0', status: 'Verified seller', state: 'ok', note: '14 months active. Every delivery confirmed against courier tracking.' },
    { handle: '@pixelbazaar.in', tier: 'Silver', tierBg: '#D9DEE8', deliveries: 48, deliveriesBar: 19, indie: 71, indieBar: 71, rate: 3.1, open: '0', status: 'Verified seller', state: 'ok', note: '5 months active. A steady record with a small share of resolved disputes.' },
    { handle: '@glowshelf.co', tier: 'Verified, no tier yet', tierBg: '#E4E4E9', deliveries: 12, deliveriesBar: 5, indie: 42, indieBar: 42, rate: 16.7, open: '2 under review', status: 'Dispute open', state: 'warn', note: '2 months active. Two buyers reported non-delivery and the seller is replying. Wait for the outcome before paying.' }
  ];
  var NO_RECORD = {
    tier: 'No record', tierBg: '#E4E4E9', deliveries: 0, deliveriesBar: 0, indie: null, indieBar: 0, rate: null, open: 'n/a',
    status: 'No record yet', state: 'none',
    note: 'This seller has no verified deliveries here. Ask for a video of the item and pay in a way you can reverse.'
  };

  var searchInput = $('#sellerInput');
  var searchClear = $('#searchClear');
  var searchKbd = $('#searchKbd');
  var lookupEls = {
    dot: $('#statusDot'), status: $('#statusText'), handle: $('#sellerHandle'), tier: $('#sellerTier'), note: $('#sellerNote'),
    deliveries: $('#statDeliveries'), indie: $('#statInd'), rate: $('#statRate'), open: $('#statOpen'),
    barDeliveries: $('#barDeliveries'), barInd: $('#barInd')
  };
  var sampleChips = $$('.sample-chip');
  var lookupCurrent = null;
  var lookupShown = { deliveries: 214, indie: 86, rate: 1.4 };

  function updateSearchAffordances() {
    var hasValue = searchInput && searchInput.value.trim().length > 0;
    if (searchClear) searchClear.hidden = !hasValue;
    if (searchKbd) searchKbd.style.display = hasValue ? 'none' : '';
  }

  function renderLookup() {
    if (!searchInput || !lookupEls.dot) return;
    var raw = searchInput.value.trim().toLowerCase().replace(/^@+/, '');
    var match = raw.length >= 3 ? SELLERS.filter(function (s) { return s.handle.slice(1).indexOf(raw) === 0; })[0] : null;
    var d = match || Object.assign({}, NO_RECORD, { handle: raw ? '@' + raw : 'Type a handle', key: 'none:' + raw });
    if (match) d.key = match.handle;
    if (lookupCurrent && lookupCurrent.key === d.key) return;

    var state = d.state || 'none';
    var stateClass = state === 'ok' ? ' is-ok' : state === 'warn' ? ' is-warn' : '';

    sampleChips.forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-handle') === d.handle); });

    var noRecordNext = $('#noRecordNext');
    if (noRecordNext) noRecordNext.hidden = !match;

    lookupEls.dot.className = 'status-dot' + stateClass;
    lookupEls.status.className = 'status-text' + stateClass;
    lookupEls.status.textContent = d.status;
    swapText(lookupEls.status);

    lookupEls.handle.textContent = d.handle;
    swapText(lookupEls.handle);
    lookupEls.note.textContent = d.note;
    swapText(lookupEls.note);
    lookupEls.tier.textContent = d.tier;
    lookupEls.tier.style.background = d.tierBg;

    if (lookupShown.deliveries !== d.deliveries) {
      animateNumber(lookupEls.deliveries, lookupShown.deliveries, d.deliveries, function (v, final) { return String(Math.round(v)); });
    } else {
      lookupEls.deliveries.textContent = String(d.deliveries);
    }

    if (d.indie === null) {
      if (lookupEls.indie._raf) { window.cancelAnimationFrame(lookupEls.indie._raf); lookupEls.indie._raf = 0; }
      lookupEls.indie.textContent = 'n/a';
    } else if (lookupShown.indie !== d.indie) {
      animateNumber(lookupEls.indie, lookupShown.indie === null ? 0 : lookupShown.indie, d.indie, function (v) { return Math.round(v) + '%'; });
    } else {
      lookupEls.indie.textContent = d.indie + '%';
    }

    if (d.rate === null) {
      if (lookupEls.rate._raf) { window.cancelAnimationFrame(lookupEls.rate._raf); lookupEls.rate._raf = 0; }
      lookupEls.rate.textContent = 'n/a';
    } else if (lookupShown.rate !== d.rate) {
      animateNumber(lookupEls.rate, lookupShown.rate === null ? 0 : lookupShown.rate, d.rate, function (v) { return v.toFixed(1) + '%'; });
    } else {
      lookupEls.rate.textContent = d.rate.toFixed(1) + '%';
    }

    lookupEls.open.textContent = d.open;
    lookupEls.barDeliveries.style.width = d.deliveriesBar + '%';
    lookupEls.barInd.style.width = d.indieBar + '%';

    lookupShown = { deliveries: d.deliveries, indie: d.indie, rate: d.rate };
    lookupCurrent = d;
  }

  var inviteSellerBtn = $('#inviteSellerBtn');
  if (inviteSellerBtn) {
    inviteSellerBtn.addEventListener('click', function () {
      var url = new URL(window.location.origin + '/');
      url.searchParams.set('utm_source', 'invite');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url.toString()).catch(function () {});
      }
      inviteSellerBtn.textContent = 'Link copied';
      window.setTimeout(function () { inviteSellerBtn.textContent = 'Know this seller? Share Vouch with them'; }, 1500);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () { updateSearchAffordances(); renderLookup(); });
    if (searchClear) {
      searchClear.addEventListener('click', function () {
        searchInput.value = '';
        updateSearchAffordances();
        renderLookup();
        searchInput.focus({ preventScroll: true });
      });
    }
    sampleChips.forEach(function (c) {
      c.addEventListener('click', function () {
        searchInput.value = c.getAttribute('data-handle');
        updateSearchAffordances();
        renderLookup();
        searchInput.focus({ preventScroll: true });
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target || {};
      var tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    });
    updateSearchAffordances();
    renderLookup();
  }

  /* ---------- Dispute stepper ---------- */
  var STAGES = [
    { name: 'Report', body: 'A buyer files a report with the payment’s transaction ID. It has to match a payment detail on the seller’s profile. No match, no report.', see: 'Nothing yet.' },
    { name: 'Notice', body: 'The seller is told what was reported and gets 72 hours to reply.', see: 'At most a count of open disputes. Never the word scammer.' },
    { name: 'Reply', body: 'The seller answers with tracking proof, chats, supplier invoices or a refund receipt.', see: 'At most a count of open disputes.' },
    { name: 'Review', body: 'A person checks the evidence against a written rubric and records the reasons for the decision.', see: 'At most a count of open disputes.' },
    { name: 'Outcome', body: 'Dismissed, resolved between buyer and seller, or confirmed. Vouch reviews the evidence and records the outcome; the buyer and seller settle it between themselves, for example with a refund. Vouch does not hold or move money. Confirmed needs hard evidence or several independent victims. Either side can appeal once to a different reviewer.', see: 'Confirmed entries read “Reported by buyers, evidence reviewed”. Dismissed reports are never shown.' }
  ];
  var stageTabs = $$('#stageTabs [role="tab"]');
  var stagePanel = $('#stagePanel');
  var stageFill = $('#stageFill');
  var stageIndex = 0;
  var stageTimer = 0;

  function paintStage(i) {
    $('#stageCount').textContent = 'Stage ' + (i + 1) + ' of ' + STAGES.length;
    $('#stageName').textContent = STAGES[i].name;
    $('#stageBody').textContent = STAGES[i].body;
    $('#stageSee').textContent = STAGES[i].see;
    if (stagePanel && stageTabs[i]) stagePanel.setAttribute('aria-labelledby', stageTabs[i].id);
  }

  function setStage(i, instant) {
    if (!stageTabs.length || !stagePanel) return;
    i = Math.max(0, Math.min(STAGES.length - 1, i));
    if (i === stageIndex && !instant) return;
    var changed = i !== stageIndex;
    stageIndex = i;
    stageTabs.forEach(function (tab, j) {
      tab.classList.toggle('is-active', j === i);
      tab.setAttribute('aria-selected', String(j === i));
      tab.tabIndex = j === i ? 0 : -1;
    });
    if (stageFill) stageFill.style.width = (i * 25) + '%';
    window.clearTimeout(stageTimer);
    if (instant || !changed || prefersReduced()) { paintStage(i); stagePanel.classList.remove('is-fading'); return; }
    stagePanel.classList.add('is-fading');
    stageTimer = window.setTimeout(function () {
      paintStage(i);
      stagePanel.classList.remove('is-fading');
    }, 170);
  }

  if (stageTabs.length) {
    stageTabs.forEach(function (tab, i) { tab.addEventListener('click', function () { setStage(i); }); });
    bindTabKeys(stageTabs, function (i) { stageTabs[i].focus(); setStage(i); });
    paintStage(0);
  }

  /* ---------- Trust tiers ---------- */
  var TIERS = [
    { name: 'Verified', bg: '#E4E4E9', blurb: 'ID, video call and payment details checked. A starting point, not a record.', vals: [0, 0, 0], dispute: 'No open hard-evidence disputes', max: '₹3,000', color: '#6E7BFF' },
    { name: 'Bronze', bg: '#F7DCC8', blurb: 'Your first confirmed deliveries from different buyers.', vals: [10, 8, 30], dispute: 'No open hard-evidence disputes', max: '₹5,000', color: '#D97A3A' },
    { name: 'Silver', bg: '#D9DEE8', blurb: 'A steady record over months, with few disputes.', vals: [30, 20, 90], dispute: 'Under 5% disputed', max: '₹15,000', color: '#7C8AA5' },
    { name: 'Gold', bg: '#FFE08A', blurb: 'A long, clean record that has held up. Re-verified every year.', vals: [100, 60, 180], dispute: 'Under 3% disputed', max: 'No cap', color: '#E0A100' }
  ];
  var tierTabs = $$('#tierSeg [role="tab"]');
  var tierPill = $('#tierPill');
  var tierVals = [0, 1, 2].map(function (i) { return $('#tierVal' + i); });
  var tierBars = [0, 1, 2].map(function (i) { return $('#tierBar' + i); });
  var tierIndex = -1;
  var tierShown = [0, 0, 0];

  function setTier(i, animate) {
    if (!tierTabs.length) return;
    i = Math.max(0, Math.min(TIERS.length - 1, i));
    var isChange = tierIndex !== -1 && tierIndex !== i;
    var doAnimate = animate !== false && isChange && !prefersReduced();
    tierIndex = i;
    var t = TIERS[i];
    tierTabs.forEach(function (tab, j) {
      tab.classList.toggle('is-active', j === i);
      tab.setAttribute('aria-selected', String(j === i));
      tab.tabIndex = j === i ? 0 : -1;
    });
    if (tierPill) tierPill.style.transform = 'translateX(' + (i * 100) + '%)';
    var tag = $('#tierTag');
    if (tag) { tag.textContent = t.name; tag.style.background = t.bg; }
    var blurb = $('#tierBlurb');
    if (blurb) { if (doAnimate) swapText(blurb); blurb.textContent = t.blurb; }
    var widths = [t.vals[0], t.vals[1] / 60 * 100, t.vals[2] / 180 * 100];
    t.vals.forEach(function (v, j) {
      var el = tierVals[j];
      var bar = tierBars[j];
      if (!el || !bar) return;
      var prev = tierShown[j];
      var fmt = function (val) { return String(Math.round(val)); };
      if (doAnimate && prev !== v) {
        animateNumber(el, prev, v, fmt, 300);
      } else {
        if (el._raf) { window.cancelAnimationFrame(el._raf); el._raf = 0; }
        el.textContent = fmt(v);
      }
      bar.style.width = Math.max(0, Math.min(100, widths[j])) + '%';
      bar.style.background = t.color;
    });
    var d3 = $('#tierVal3'); if (d3) d3.textContent = t.dispute;
    var d4 = $('#tierVal4'); if (d4) d4.textContent = t.max;
    tierShown = t.vals.slice();
  }

  if (tierTabs.length) {
    tierTabs.forEach(function (tab, i) { tab.addEventListener('click', function () { setTier(i); }); });
    bindTabKeys(tierTabs, function (i) { tierTabs[i].focus(); setTier(i); });
    setTier(2, false);
  }

  /* ---------- Community lanes ---------- */
  var laneTabs = $$('#laneSeg [role="tab"]');
  var lanePill = $('#lanePill');
  var lanes = [$('#laneDiscussion'), $('#laneVerified')];
  var laneIndex = 0;

  function setLane(i, animate) {
    if (!laneTabs.length) return;
    i = Math.max(0, Math.min(1, i));
    var isChange = i !== laneIndex;
    laneTabs.forEach(function (tab, j) {
      tab.classList.toggle('is-active', j === i);
      tab.setAttribute('aria-selected', String(j === i));
      tab.tabIndex = j === i ? 0 : -1;
    });
    if (lanePill) lanePill.style.transform = 'translateX(' + (i * 100) + '%)';
    if (!isChange) return;
    laneIndex = i;
    lanes.forEach(function (lane, j) {
      if (!lane) return;
      if (j === i) {
        lane.hidden = false;
        lane.classList.remove('is-entering');
        if (animate !== false && !prefersReduced()) { void lane.offsetWidth; lane.classList.add('is-entering'); }
      } else {
        lane.hidden = true;
      }
    });
  }

  if (laneTabs.length) {
    laneTabs.forEach(function (tab, i) { tab.addEventListener('click', function () { setLane(i); }); });
    bindTabKeys(laneTabs, function (i) { laneTabs[i].focus(); setLane(i); });
    lanes.forEach(function (lane, j) { if (lane) lane.hidden = j !== 0; });
  }

  /* ---------- FAQ ---------- */
  $$('.faq-item').forEach(function (item) {
    var btn = $('.faq-q', item);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Primary CTA and Tally popup (src/config/cta.ts) ---------- */
  var ctaLinks = $$('a[data-waitlist]');
  var copy = CTA_COPY[PRIMARY_CTA];
  var tallyHidden = tallyHiddenFields(window.location.search);
  var taggedFallback = tallyCtaUrl(window.location.search);
  var appHref = appCtaUrl(window.location.search);
  var waitlistLinks = [];

  ctaLinks.forEach(function (a) {
    if (PRIMARY_CTA === 'app') {
      a.href = appHref;
      a.textContent = copy.primaryLabel;
    } else {
      a.href = taggedFallback;
      var intent = a.getAttribute('data-intent') || 'buyer';
      a.textContent = copy.waitlistLabel + ' as a ' + (intent === 'seller' ? 'seller' : 'buyer');
    }
  });

  if (PRIMARY_CTA === 'app') {
    /* The header CTA is the nav "Sign in". Add the small secondary waitlist
       link under the main CTA in the landing join section. */
    var joinCta = $('.waitlist a[data-waitlist]');
    if (joinCta && copy.showSecondaryWaitlist) {
      var secondary = document.createElement('a');
      secondary.className = 'waitlist-secondary';
      secondary.setAttribute('data-waitlist-secondary', '');
      secondary.href = taggedFallback;
      secondary.textContent = copy.secondaryWaitlistLabel;
      joinCta.insertAdjacentElement('afterend', secondary);
      waitlistLinks.push(secondary);
    }
  } else {
    waitlistLinks = ctaLinks.slice();
  }

  if (waitlistLinks.length) {
    var pageParams = new URLSearchParams(window.location.search);
    var utmSource = pageParams.get('utm_source');
    var utmCampaign = pageParams.get('utm_campaign');
    var tallyHidden = {};
    if (utmSource) tallyHidden.source = utmSource;
    if (utmCampaign) tallyHidden.campaign = utmCampaign;

    /* Keep the same tags on the no-JavaScript fallback link. */
    waitlistLinks.forEach(function (a) {
      var intent = a.getAttribute('data-intent') || 'buyer';
      var tallyQuery = [];
      if (utmSource) tallyQuery.push('source=' + encodeURIComponent(utmSource));
      if (utmCampaign) tallyQuery.push('campaign=' + encodeURIComponent(utmCampaign));
      tallyQuery.push('intent=' + encodeURIComponent(intent));
      if (tallyQuery.length) a.href = TALLY_FALLBACK_URL + '?' + tallyQuery.join('&');
    });

    var tallyState = 'idle'; /* idle | loading | ready | failed */
    var tallyWaiters = [];

    function tallyIsReady() {
      return !!(window.Tally && typeof window.Tally.openPopup === 'function');
    }

    function flushTally(ok) {
      var list = tallyWaiters;
      tallyWaiters = [];
      list.forEach(function (fn) { try { fn(ok); } catch (e) {} });
    }

    /* Add the Tally script once, asynchronously, on first interaction. */
    function loadTally(cb) {
      if (tallyIsReady()) { cb(true); return; }
      if (cb) tallyWaiters.push(cb);
      if (tallyState === 'loading') return;
      if (tallyState === 'failed') { flushTally(false); return; }
      tallyState = 'loading';
      var script = $('script[src*="tally.so/widgets/embed.js"]');
      if (!script) {
        script = document.createElement('script');
        script.src = TALLY_SCRIPT_SRC;
        script.async = true;
        script.setAttribute('data-tally-embed', '');
        document.head.appendChild(script);
      }
      script.addEventListener('load', function () {
        if (tallyIsReady()) { tallyState = 'ready'; flushTally(true); }
        else { tallyState = 'failed'; flushTally(false); }
      });
      script.addEventListener('error', function () {
        tallyState = 'failed';
        flushTally(false);
      });
      window.setTimeout(function () {
        if (tallyState === 'loading') { tallyState = 'failed'; flushTally(false); }
      }, 4000);
    }

    function openTally(link, fallbackUrl) {
      var options = { layout: 'modal', width: 480, overlay: true };
      var intent = link && link.getAttribute ? (link.getAttribute('data-intent') || 'buyer') : 'buyer';
      var hidden = {};
      if (tallyHidden.source) hidden.source = tallyHidden.source;
      if (tallyHidden.campaign) hidden.campaign = tallyHidden.campaign;
      hidden.intent = intent;
      options.hiddenFields = hidden;
      options.onClose = function () {
        /* Give focus back to the button that opened the popup.
           The menu closes on click, so use the menu button if the link is hidden. */
        window.setTimeout(function () {
          var linkVisible = link.getClientRects().length > 0 && window.getComputedStyle(link).visibility !== 'hidden';
          var target = linkVisible ? link : (menuToggle || link);
          try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
        }, 0);
      };
      try {
        window.Tally.openPopup(TALLY_FORM_ID, options);
      } catch (err) {
        window.location.href = fallbackUrl;
      }
    }

    waitlistLinks.forEach(function (link) {
      var preload = function () { loadTally(function () {}); };
      link.addEventListener('pointerenter', preload, { once: true });
      link.addEventListener('focus', preload, { once: true });
      link.addEventListener('touchstart', preload, { once: true, passive: true });

      link.addEventListener('click', function (e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var fallbackUrl = link.href;
        e.preventDefault();
        loadTally(function (ok) {
          if (!ok) { window.location.href = fallbackUrl; return; }
          openTally(link, fallbackUrl);
        });
      });
    });
  }
})();
