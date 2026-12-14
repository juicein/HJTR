(() => {
  const root = document.documentElement;
  const searchToggle = document.getElementById('searchToggle');
  const searchPanel = document.getElementById('searchPanel');
  const searchInput = document.getElementById('siteSearch');
  const themeToggle = document.getElementById('themeToggle');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  const openSearch = () => {
    closeMenu();
    searchPanel.classList.add('is-open');
    searchToggle.setAttribute('aria-expanded', 'true');
    searchToggle.setAttribute('aria-label', '关闭搜索');
    window.setTimeout(() => searchInput.focus(), 180);
  };
  const closeSearch = () => {
    searchPanel.classList.remove('is-open');
    searchToggle.setAttribute('aria-expanded', 'false');
    searchToggle.setAttribute('aria-label', '打开搜索');
  };
  const closeMenu = () => {
    navLinks.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '打开菜单');
  };

  searchToggle.addEventListener('click', () => {
    searchPanel.classList.contains('is-open') ? closeSearch() : openSearch();
  });

  menuToggle.addEventListener('click', () => {
    const willOpen = !navLinks.classList.contains('is-open');
    closeSearch();
    navLinks.classList.toggle('is-open', willOpen);
    menuToggle.setAttribute('aria-expanded', String(willOpen));
    menuToggle.setAttribute('aria-label', willOpen ? '关闭菜单' : '打开菜单');
  });

  navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));

  document.addEventListener('click', event => {
    if (!searchPanel.contains(event.target) && !searchToggle.contains(event.target)) closeSearch();
    if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeSearch();
      closeMenu();
      searchToggle.focus();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });

  // 初始状态跟随系统；点击后切换为手动主题
  themeToggle.addEventListener('click', () => {
    const current = root.dataset.theme ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    themeToggle.setAttribute('aria-label', next === 'dark' ? '切换到浅色主题' : '切换到深色主题');
  });

  // 搜索框为前端交互入口，接入实际站内搜索时可在此处添加检索逻辑
  searchPanel.addEventListener('submit', event => {
    event.preventDefault();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 680) closeMenu();
  });
})();
