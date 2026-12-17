(() => {
  'use strict';

  const siteHeader = document.getElementById('siteHeader');
  const navScrim = document.getElementById('navScrim');
  const navLinksWrap = document.getElementById('navLinks');
  const navIndicator = document.getElementById('navIndicator');
  const desktopLinks = Array.from(document.querySelectorAll('.nav-link'));
  const mobileLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));

  const searchToggle = document.getElementById('searchToggle');
  const searchDropdown = document.getElementById('searchDropdown');
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const searchChips = Array.from(document.querySelectorAll('.chip'));
  const searchStatus = document.getElementById('searchStatus');
  const searchResults = document.getElementById('searchResults');

  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  // 与当前顶栏条目对应的可搜索导航数据
  const searchIndex = [
    { title: 'Services', desc: '服务方案与核心能力', href: '#services', key: 'services', keywords: '服务 方案 业务' },
    { title: 'Industries', desc: '覆盖行业与场景解决方案', href: '#industries', key: 'industries', keywords: '行业 领域 场景' },
    { title: 'News', desc: '最新动态与公告资讯', href: '#news', key: 'news', keywords: '新闻 动态 资讯' },
    { title: 'Contact', desc: '联系团队与商务合作', href: '#contact', key: 'contact', keywords: '联系 合作 咨询' },
    { title: 'Get Started', desc: '立即开启体验', href: '#get-started', key: 'get-started', keywords: '开始 注册 体验' },
  ];

  let activeNavKey = 'services';
  let highlightedIndex = -1;
  let currentMatches = [];
  let focusTimer = null;

  /* ---------- 1. 滑动导航胶囊指示器 ---------- */
  function moveIndicator(targetEl) {
    if (!navLinksWrap || !navIndicator || window.innerWidth <= 768 || !targetEl) {
      if (navIndicator) navIndicator.style.opacity = '0';
      return;
    }

    const wrapRect = navLinksWrap.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const offsetX = targetRect.left - wrapRect.left;

    navIndicator.style.width = `${targetRect.width}px`;
    navIndicator.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    navIndicator.style.opacity = '1';
  }

  function getActiveDesktopLink() {
    return desktopLinks.find((link) => link.dataset.nav === activeNavKey) || null;
  }

  function setActiveNav(key) {
    activeNavKey = key;
    desktopLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === key);
    });
    mobileLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === key);
    });
    moveIndicator(getActiveDesktopLink());
  }

  desktopLinks.forEach((link) => {
    link.addEventListener('mouseenter', () => moveIndicator(link));
    link.addEventListener('focus', () => moveIndicator(link));
    link.addEventListener('click', () => {
      setActiveNav(link.dataset.nav);
    });
  });

  navLinksWrap.addEventListener('mouseleave', () => {
    moveIndicator(getActiveDesktopLink());
  });

  mobileLinks.forEach((link) => {
    link.addEventListener('click', () => {
      setActiveNav(link.dataset.nav);
      closeAllPanels();
    });
  });

  /* ---------- 2. 面板状态控制（互斥展开 + 遮罩） ---------- */
  function syncScrim() {
    const anyOpen =
      searchDropdown.classList.contains('is-open') ||
      mobileMenu.classList.contains('is-open');
    navScrim.classList.toggle('is-visible', anyOpen);
  }

  function setSearchOpen(open) {
    clearTimeout(focusTimer);

    if (open) {
      setMenuOpen(false, false);
      renderResults(searchInput.value);
    }

    searchToggle.setAttribute('aria-expanded', String(open));
    searchToggle.setAttribute('aria-label', open ? '关闭搜索' : '展开搜索');
    searchDropdown.classList.toggle('is-open', open);
    searchDropdown.setAttribute('aria-hidden', String(!open));

    if (open) {
      focusTimer = setTimeout(() => searchInput.focus({ preventScroll: true }), 120);
    } else {
      highlightedIndex = -1;
    }

    syncScrim();
  }

  function setMenuOpen(open, updateScrim = true) {
    if (open) {
      setSearchOpen(false);
    }

    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));

    if (updateScrim) {
      syncScrim();
    }
  }

  function closeAllPanels() {
    setSearchOpen(false);
    setMenuOpen(false);
  }

  searchToggle.addEventListener('click', () => {
    const isOpen = searchDropdown.classList.contains('is-open');
    setSearchOpen(!isOpen);
  });

  menuToggle.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.contains('is-open');
    setMenuOpen(!isOpen);
  });

  navScrim.addEventListener('click', closeAllPanels);

  /* ---------- 3. 搜索实时筛选与键盘导航 ---------- */
  function renderResults(rawQuery) {
    const query = rawQuery.trim().toLowerCase();
    searchClear.hidden = rawQuery.length === 0;

    searchChips.forEach((chip) => {
      const chipQuery = chip.dataset.query.toLowerCase();
      chip.classList.toggle('is-selected', query !== '' && query === chipQuery);
    });

    currentMatches = query
      ? searchIndex.filter((item) => {
          const haystack = `${item.title} ${item.desc} ${item.keywords}`.toLowerCase();
          return haystack.includes(query);
        })
      : searchIndex;

    searchStatus.textContent = query
      ? `匹配结果（${currentMatches.length}）`
      : '快捷跳转';

    searchResults.textContent = '';
    highlightedIndex = -1;

    if (currentMatches.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'search-empty';
      emptyLi.textContent = `未找到与“${rawQuery.trim()}”相关的条目`;
      searchResults.appendChild(emptyLi);
      return;
    }

    currentMatches.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'search-result-item';
      li.style.transitionDelay = `${Math.min(idx * 35, 175)}ms`;

      const link = document.createElement('a');
      link.className = 'search-result-link';
      link.href = item.href;
      link.setAttribute('role', 'option');
      link.setAttribute('aria-selected', 'false');

      const meta = document.createElement('span');
      meta.className = 'search-result-meta';

      const title = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = item.title;

      const desc = document.createElement('span');
      desc.className = 'search-result-desc';
      desc.textContent = item.desc;

      const arrow = document.createElement('span');
      arrow.className = 'search-result-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';

      meta.append(title, desc);
      link.append(meta, arrow);
      li.appendChild(link);

      link.addEventListener('click', () => {
        if (item.key !== 'get-started') {
          setActiveNav(item.key);
        }
        closeAllPanels();
      });

      searchResults.appendChild(li);
    });
  }

  function updateHighlight(nextIndex) {
    const links = Array.from(searchResults.querySelectorAll('.search-result-link'));
    if (links.length === 0) return;

    highlightedIndex = (nextIndex + links.length) % links.length;
    links.forEach((el, idx) => {
      const isCurrent = idx === highlightedIndex;
      el.classList.toggle('is-highlighted', isCurrent);
      el.setAttribute('aria-selected', String(isCurrent));
    });
    links[highlightedIndex].scrollIntoView({ block: 'nearest' });
  }

  searchInput.addEventListener('input', (event) => {
    renderResults(event.target.value);
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateHighlight(highlightedIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateHighlight(highlightedIndex - 1);
    } else if (event.key === 'Enter' && currentMatches.length > 0) {
      event.preventDefault();
      const targetIdx = highlightedIndex >= 0 ? highlightedIndex : 0;
      const links = searchResults.querySelectorAll('.search-result-link');
      links[targetIdx]?.click();
    }
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    renderResults('');
    searchInput.focus();
  });

  searchChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.dataset.query;
      searchInput.value = value;
      renderResults(value);
      searchInput.focus();
    });
  });

  /* ---------- 4. 全局快捷键 ---------- */
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const isOpen = searchDropdown.classList.contains('is-open');
      setSearchOpen(!isOpen);
      return;
    }

    if (event.key === 'Escape') {
      if (searchDropdown.classList.contains('is-open')) {
        setSearchOpen(false);
        searchToggle.focus();
      } else if (mobileMenu.classList.contains('is-open')) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    }
  });

  /* ---------- 5. MD3 按压涟漪动效 ---------- */
  document.querySelectorAll('.ripple-host').forEach((host) => {
    host.addEventListener('pointerdown', (event) => {
      const rect = host.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      host.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    });
  });

  /* ---------- 6. 滚动与窗口自适应同步 ---------- */
  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        siteHeader.classList.toggle('is-scrolled', window.scrollY > 12);
        scrollTicking = false;
      });
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && mobileMenu.classList.contains('is-open')) {
      setMenuOpen(false);
    }
    moveIndicator(getActiveDesktopLink());
  });

  // 初始化
  renderResults('');
  moveIndicator(getActiveDesktopLink());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => moveIndicator(getActiveDesktopLink()));
  }
})();
