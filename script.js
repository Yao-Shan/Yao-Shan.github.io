'use strict';

document.documentElement.classList.add('js');

const translations = [...document.querySelectorAll('[data-zh]')].map(element => ({
  element,
  en: element.textContent,
  zh: element.dataset.zh
}));
const languageButtons = [...document.querySelectorAll('[data-language]')];
const navigation = document.querySelector('#site-navigation');
const menuToggle = document.querySelector('.menu-toggle');
const siteHeader = document.querySelector('.site-header');
const sections = [...document.querySelectorAll('main > section[id]')];
const navigationLinks = [...document.querySelectorAll('nav a[href^="#"]')];
const desktopQuery = window.matchMedia('(min-width: 1000px)');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentLanguage = 'en';
let menuOpen = false;
let pendingFrame = false;

function updateMenuLabel() {
  if (!menuToggle) return;
  const label = currentLanguage === 'zh'
    ? (menuOpen ? '关闭导航' : '打开导航')
    : (menuOpen ? 'Close navigation' : 'Open navigation');
  menuToggle.setAttribute('aria-label', label);
}

function setMenuOpen(open, restoreFocus = false) {
  menuOpen = Boolean(open && navigation && menuToggle && !desktopQuery.matches);
  document.body.classList.toggle('menu-open', menuOpen);
  if (menuToggle) menuToggle.setAttribute('aria-expanded', String(menuOpen));
  updateMenuLabel();
  if (restoreFocus && menuToggle) menuToggle.focus();
}

function updateNavigation() {
  pendingFrame = false;
  const guide = window.innerHeight * 0.32;
  let current = sections.length ? sections[0].id : '';
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= guide) current = section.id;
  });
  navigationLinks.forEach(link => {
    const active = Boolean(current) && link.hash === `#${current}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const scrolled = window.scrollY > 24;
  document.body.classList.toggle('is-scrolled', scrolled);
  if (siteHeader) siteHeader.classList.toggle('is-scrolled', scrolled);
}

function scheduleNavigationUpdate() {
  if (pendingFrame) return;
  pendingFrame = true;
  window.requestAnimationFrame(updateNavigation);
}

function setLanguage(language) {
  currentLanguage = language === 'zh' ? 'zh' : 'en';
  translations.forEach(({ element, en, zh }) => {
    element.textContent = currentLanguage === 'zh' ? zh : en;
  });
  document.documentElement.lang = currentLanguage === 'zh' ? 'zh-CN' : 'en';
  document.title = currentLanguage === 'zh' ? 'Shanyao Li · 个人学术主页' : 'Shanyao Li · Statistics & Mathematics';
  if (navigation) navigation.setAttribute('aria-label', currentLanguage === 'zh' ? '主导航' : 'Main navigation');
  languageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === currentLanguage)));
  updateMenuLabel();
  scheduleNavigationUpdate();
  try { localStorage.setItem('shanyao-site-language', currentLanguage); } catch (_) { /* The page also works with storage disabled. */ }
}

languageButtons.forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.language)));
if (menuToggle && navigation) {
  menuToggle.setAttribute('aria-controls', navigation.id);
  menuToggle.addEventListener('click', () => setMenuOpen(!menuOpen));
  navigation.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a')) setMenuOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuOpen) {
      event.preventDefault();
      setMenuOpen(false, true);
    }
  });
  document.addEventListener('click', event => {
    if (menuOpen && !navigation.contains(event.target) && !menuToggle.contains(event.target)) setMenuOpen(false);
  });
}
setMenuOpen(false);

window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', () => {
  if (desktopQuery.matches) setMenuOpen(false);
  scheduleNavigationUpdate();
});

const revealElements = [...document.querySelectorAll('.section-heading, .interest-item, .research-row, .timeline-row, .awards-list li, .more-grid > div, .contact-section')];
revealElements.forEach(element => element.classList.add('reveal'));
let revealObserver = null;

function showAllReveals() {
  if (revealObserver) revealObserver.disconnect();
  revealElements.forEach(element => {
    element.classList.remove('reveal-pending');
    element.classList.add('is-visible');
  });
}

if ('IntersectionObserver' in window && !reducedMotionQuery.matches) {
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -32px 0px' });
  revealElements.forEach(element => {
    element.classList.add('reveal-pending');
    revealObserver.observe(element);
  });
} else {
  showAllReveals();
}

function onReducedMotionChange(event) {
  // Revealed content stays visible if the preference is changed again later.
  if (event.matches) showAllReveals();
}
if (typeof reducedMotionQuery.addEventListener === 'function') {
  reducedMotionQuery.addEventListener('change', onReducedMotionChange);
} else if (typeof reducedMotionQuery.addListener === 'function') {
  reducedMotionQuery.addListener(onReducedMotionChange);
}

try {
  if (localStorage.getItem('shanyao-site-language') === 'zh') setLanguage('zh');
} catch (_) { /* Keep the readable English default. */ }
updateNavigation();
