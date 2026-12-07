/* =========================
   MY JOURNAL — script.js
   内容来源：同目录下的 news_content.json
   ========================= */

// ===== 可修改的站点设置 =====
const SITE_CONFIG = {
  contentFile: "./news_content.json",
  // JSON 中没有 location 时使用此默认标签
  defaultLocation: "文章",
  // 是否把 location 显示为卡片标签
  showLocation: true
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const articleGrid = $("#articleGrid");
const searchOverlay = $("#searchOverlay");
const globalSearch = $("#globalSearch");
const searchResults = $("#searchResults");
const resultCount = $("#resultCount");
const emptyState = $("#emptyState");
const clearSearch = $("#clearSearch");
const toast = $("#toast");

let allItems = [];
let activeFilter = "全部";
let activeQuery = "";
let selectedCommand = 0;
let toastTimer;

// Example JSON item:
// {
//   "title": "后台管理系统入口",
//   "content": "点击下方 查看原文 进入",
//   "image": "",
//   "date": "03-06 18:10",
//   "author": "",
//   "link": "https://example.com/admin",
//   "location": "入口"
// }

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function getItemLocation(item) {
  return String(item.location || SITE_CONFIG.defaultLocation);
}

function getItemSearchText(item) {
  return [item.title, item.content, item.author, item.location, item.date]
    .filter(Boolean).join(" ").toLocaleLowerCase();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function renderCards(items) {
  articleGrid.innerHTML = "";
  if (!items.length) {
    emptyState.hidden = false;
    articleGrid.hidden = true;
    return;
  }
  emptyState.hidden = true;
  articleGrid.hidden = false;

  items.forEach((item, index) => {
    const title = safeText(item.title || "未命名内容");
    const content = safeText(item.content || "");
    const date = safeText(item.date || "");
    const author = safeText(item.author || "本站");
    const location = safeText(getItemLocation(item));
    const link = safeText(item.link || "#");
    const image = String(item.image || "").trim();

    const card = document.createElement("article");
    card.className = "article-card";
    card.style.animationDelay = `${Math.min(index * 55, 330)}ms`;

    const imageHTML = image
      ? `<img src="${safeText(image)}" alt="${title}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=&quot;image-placeholder&quot;>✳</div>'">`
      : `<div class="image-placeholder">✳</div>`;

    card.innerHTML = `
      <div class="article-image">${imageHTML}</div>
      <div class="article-body">
        <div class="article-meta">
          ${SITE_CONFIG.showLocation ? `<span class="location-tag">${location}</span>` : "<span></span>"}
          <time>${date}</time>
        </div>
        <h3>${title}</h3>
        <p>${content}</p>
        <div class="article-foot">
          <span>${author}</span>
          <a class="article-link" href="${link}" ${link !== "#" ? 'target="_blank" rel="noopener noreferrer"' : ""}>查看原文 ↗</a>
        </div>
      </div>`;
    articleGrid.appendChild(card);
  });
  resultCount.textContent = `显示 ${items.length} 条内容`;
}

function applyFilters() {
  const filtered = allItems.filter(item => {
    const matchesFilter = activeFilter === "全部" || getItemLocation(item) === activeFilter;
    const matchesQuery = !activeQuery || getItemSearchText(item).includes(activeQuery.toLocaleLowerCase());
    return matchesFilter && matchesQuery;
  });
  renderCards(filtered);
  clearSearch.hidden = !activeQuery;
}

async function loadContent() {
  try {
    const response = await fetch(SITE_CONFIG.contentFile, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("JSON 顶层必须是数组");
    allItems = data;
    buildFilters();
    applyFilters();
  } catch (error) {
    console.error("读取 news_content.json 失败：", error);
    articleGrid.innerHTML = `<div class="loading-card">无法读取 news_content.json。请确认文件与 index.html 位于同一目录，并通过本地服务器打开网页。</div>`;
    resultCount.textContent = "内容加载失败";
  }
}

function buildFilters() {
  const locations = [...new Set(allItems.map(getItemLocation).filter(Boolean))];
  const preferred = ["文章", "项目", "入口"];
  const categories = [...preferred.filter(x => locations.includes(x)), ...locations.filter(x => !preferred.includes(x))];
  const row = $("#filterRow");
  row.innerHTML = `<button class="filter-chip selected" data-filter="全部">全部</button>` +
    categories.map(category => `<button class="filter-chip" data-filter="${safeText(category)}">${safeText(category)}</button>`).join("");
}

function openSearch(prefill = "") {
  searchOverlay.classList.add("open");
  searchOverlay.setAttribute("aria-hidden", "false");
  $("#searchTrigger").setAttribute("aria-expanded", "true");
  globalSearch.value = prefill;
  updateSearchResults(prefill);
  setTimeout(() => globalSearch.focus(), 80);
  document.body.style.overflow = "hidden";
}
function closeSearch() {
  searchOverlay.classList.remove("open");
  searchOverlay.setAttribute("aria-hidden", "true");
  $("#searchTrigger").setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
  selectedCommand = 0;
}

function updateSearchResults(query) {
  const q = query.trim().toLocaleLowerCase();
  const articleMatches = allItems.filter(item => !q || getItemSearchText(item).includes(q)).slice(0, 8);
  const commands = [
    { title: "浏览全部文章", subtitle: "跳转到最新动态", icon: "▤", action: "articles" },
    { title: "关于本站", subtitle: "了解这个个人空间", icon: "✳", action: "about" }
  ];
  const commandMatches = commands.filter(c => !q || `${c.title} ${c.subtitle}`.toLocaleLowerCase().includes(q));
  const articleHTML = articleMatches.map((item, index) => `
    <button class="command-result" data-result-index="${index}">
      <span class="command-icon">↗</span>
      <span><b>${safeText(item.title || "未命名内容")}</b><small>${safeText(item.location || "文章")} · ${safeText(item.date || "")}</small></span>
      <kbd>↵</kbd>
    </button>`).join("");
  const commandHTML = commandMatches.map(command => `
    <button class="command-result" data-command="${command.action}">
      <span class="command-icon">${command.icon}</span>
      <span><b>${command.title}</b><small>${command.subtitle}</small></span><kbd>↵</kbd>
    </button>`).join("");
  searchResults.innerHTML = articleHTML + commandHTML ||
    `<div class="empty-state"><h3>没有匹配结果</h3><p>换一个关键词试试看。</p></div>`;
  searchResults.dataset.articleCount = String(articleMatches.length);
  selectedCommand = 0;
  updateSelectedResult();
}

function updateSelectedResult() {
  const buttons = $$(".command-result", searchResults);
  buttons.forEach((button, index) => button.classList.toggle("selected", index === selectedCommand));
}

function activateSearchSelection() {
  const buttons = $$(".command-result", searchResults);
  const button = buttons[selectedCommand];
  if (!button) return;
  if (button.dataset.resultIndex !== undefined) {
    const item = allItems.filter(item => !globalSearch.value.trim() || getItemSearchText(item).includes(globalSearch.value.trim().toLocaleLowerCase()))[Number(button.dataset.resultIndex)];
    if (item?.link) window.open(item.link, "_blank", "noopener");
    else showToast(item?.title || "该内容暂未设置链接");
    closeSearch();
  } else if (button.dataset.command) {
    runCommand(button.dataset.command);
  }
}

function runCommand(command) {
  closeSearch();
  if (command === "articles") document.querySelector("#articles").scrollIntoView({ behavior: "smooth" });
  if (command === "about") document.querySelector("#about").scrollIntoView({ behavior: "smooth" });
  if (command === "search") openSearch();
}

function initNavigation() {
  const header = $("#siteHeader");
  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");

  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuToggle.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  $$(".nav-link").forEach(link => link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    $$(".nav-link").forEach(x => x.classList.remove("active"));
    link.classList.add("active");
  }));

  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        $$(".nav-link").forEach(link => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));
      }
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  ["home", "articles", "about"].forEach(id => {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
  });
}

function initEvents() {
  $("#searchTrigger").addEventListener("click", () => openSearch());
  $("#heroSearch").addEventListener("click", () => openSearch());
  $("#quickItems").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (button) runCommand(button.dataset.action);
  });
  $("#filterRow").addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    activeFilter = button.dataset.filter;
    $$(".filter-chip").forEach(chip => chip.classList.toggle("selected", chip === button));
    applyFilters();
  });
  globalSearch.addEventListener("input", () => updateSearchResults(globalSearch.value));
  searchResults.addEventListener("click", event => {
    const button = event.target.closest(".command-result");
    if (!button) return;
    selectedCommand = $$(".command-result", searchResults).indexOf(button);
    activateSearchSelection();
  });
  searchOverlay.addEventListener("click", event => {
    if (event.target.matches("[data-close-search]")) closeSearch();
  });
  clearSearch.addEventListener("click", () => {
    activeQuery = ""; globalSearch.value = ""; applyFilters();
  });
  document.addEventListener("keydown", event => {
    const isMac = navigator.platform.toUpperCase().includes("MAC");
    if ((isMac ? event.metaKey : event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault(); searchOverlay.classList.contains("open") ? closeSearch() : openSearch();
    }
    if (event.key === "Escape" && searchOverlay.classList.contains("open")) closeSearch();
    if (searchOverlay.classList.contains("open")) {
      const buttons = $$(".command-result", searchResults);
      if (event.key === "ArrowDown") { event.preventDefault(); selectedCommand = (selectedCommand + 1) % Math.max(buttons.length, 1); updateSelectedResult(); }
      if (event.key === "ArrowUp") { event.preventDefault(); selectedCommand = (selectedCommand - 1 + buttons.length) % Math.max(buttons.length, 1); updateSelectedResult(); }
      if (event.key === "Enter") { event.preventDefault(); activateSearchSelection(); }
    }
  });
}

$("#year").textContent = new Date().getFullYear();
initNavigation();
initEvents();
loadContent();
