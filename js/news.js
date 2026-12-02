'use strict';

(() => {
  const { $, $$, esc, path, toDate, today, WEEK, arrow, getJSON, watch, fail } = window.site;
  const list = $('.js-news');
  if (!list) return;
  const tabs = $('.js-news-tabs');
  const pager = $('.js-news-pager');
  const limit = Number(list.dataset.limit) || 0;
  const perPage = Number(list.dataset.perPage) || 0;

  const href = n => {
    if (n.body) return { url: path(`news/detail/?id=${n.id}`), blank: false };
    if (n.url) return { url: n.url, blank: true };
    if (n.link) return { url: path(n.link), blank: false };
    return null;
  };

  const row = (n, i) => {
    const d = toDate(n.date);
    const fresh = (today - d) / 86400000 <= 14 && d <= today;
    const inner = `<span class="news-date">${esc(n.date)}<small>[${WEEK[d.getDay()].slice(0, 3)}]</small>${fresh ? '<span class="badge">New</span>' : ''}</span><span class="news-title">${esc(n.title)}</span><span class="news-cat">${esc(n.category || 'Info')}</span><svg class="news-arrow"><use href="#i-arrow"/></svg>`;
    const h = href(n);
    const el = h
      ? `<a class="news-link" href="${esc(h.url)}"${h.blank ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`
      : `<div class="news-link">${inner}</div>`;
    return `<li class="news-item" style="--i:${i % 10}">${el}</li>`;
  };

  const init = items => {
    const sorted = [...items].sort((a, b) => toDate(b.date) - toDate(a.date) || (b.id || 0) - (a.id || 0));
    const cats = [...new Set(sorted.map(n => n.category || 'Info'))];
    const state = { cat: 'All', page: 1 };

    const read = () => {
      const q = new URLSearchParams(location.search);
      state.cat = cats.includes(q.get('cat')) ? q.get('cat') : 'All';
      state.page = Math.max(1, Math.floor(Number(q.get('page'))) || 1);
    };

    const query = () => {
      const q = new URLSearchParams();
      if (state.cat !== 'All') q.set('cat', state.cat);
      if (state.page > 1) q.set('page', state.page);
      const s = q.toString();
      return s ? `?${s}` : location.pathname;
    };

    const pageNav = total => {
      if (total < 2) return '';
      const nums = Array.from({ length: total }, (_, i) => i + 1).map(p => p === state.page
        ? `<span class="pagination-num is-current" aria-current="page">${p}</span>`
        : `<button type="button" class="pagination-num" data-page="${p}">${p}</button>`).join('');
      return `<button type="button" class="arrow-btn is-prev" data-page="${state.page - 1}" aria-label="前のページ"${state.page === 1 ? ' disabled' : ''}>${arrow}</button>
        <span class="pagination-nums">${nums}</span>
        <button type="button" class="arrow-btn" data-page="${state.page + 1}" aria-label="次のページ"${state.page === total ? ' disabled' : ''}>${arrow}</button>`;
    };

    const render = () => {
      let shown = sorted.filter(n => state.cat === 'All' || (n.category || 'Info') === state.cat);
      if (perPage) {
        const total = Math.ceil(shown.length / perPage);
        state.page = Math.min(state.page, total || 1);
        shown = shown.slice((state.page - 1) * perPage, state.page * perPage);
        pager.innerHTML = pageNav(total);
      } else if (limit) {
        shown = shown.slice(0, limit);
      }
      list.innerHTML = shown.length ? shown.map(row).join('') : '<li class="empty">No news.</li>';
      watch($$('.news-item', list));
      $$('button', tabs).forEach(b => b.classList.toggle('is-active', b.dataset.cat === state.cat));
    };

    const go = (cat, page) => {
      state.cat = cat;
      state.page = page;
      if (perPage) {
        history.pushState(null, '', query());
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      render();
    };

    tabs.innerHTML = ['All', ...cats].map(c => `<button type="button" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
    tabs.addEventListener('click', e => {
      const b = e.target.closest('[data-cat]');
      if (b) go(b.dataset.cat, 1);
    });

    if (perPage) {
      read();
      pager.addEventListener('click', e => {
        const b = e.target.closest('[data-page]');
        if (b) go(state.cat, Number(b.dataset.page));
      });
      addEventListener('popstate', () => {
        read();
        render();
      });
    }

    render();
  };

  getJSON('data/news.json').then(init).catch(() => fail(list, 'Failed to load.'));
})();
