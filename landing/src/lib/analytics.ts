// Visits, counted by Vercel Web Analytics (no cookies), and how far each one
// got. It only runs on the deployed site, and counts nothing until Web
// Analytics is switched on for the project in Vercel.

/** The parts of the page whose first sight is recorded, in the order a visit reaches them. */
const PARTS = ['work', 'more-work', 'github', 'experience', 'skills', 'education', 'achievements', 'contact'];

export function startAnalytics() {
  if (!import.meta.env.PROD || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  void import('@vercel/analytics').then(({ inject, track }) => {
    inject();

    // How far down a visit got: each part once, when it first comes into view.
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          seen.unobserve(e.target);
          track('reached', { part: e.target.id });
        }
      },
      { rootMargin: '0px 0px -35% 0px' },
    );
    const watch = () => {
      for (const id of PARTS) {
        const el = document.getElementById(id);
        if (el && !el.dataset.watched) {
          el.dataset.watched = 'on';
          seen.observe(el);
        }
      }
    };
    watch();
    // The sections arrive after the opening has loaded.
    const late = new MutationObserver(watch);
    late.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => late.disconnect(), 60_000);

    // What a visit pressed: the skip, the résumé, an email link, a case study.
    document.addEventListener(
      'click',
      (e) => {
        const el = (e.target as Element | null)?.closest?.('a, button');
        if (!el) return;
        const href = el.getAttribute('href') ?? '';
        if (el.classList.contains('skip')) track('skip to work');
        else if (href.endsWith('/resume.pdf')) track('résumé');
        else if (href.startsWith('mailto:')) track('email');
        else if (href.startsWith('#case/')) track('case study', { study: href.slice(6) });
      },
      { capture: true, passive: true },
    );
  });
}
