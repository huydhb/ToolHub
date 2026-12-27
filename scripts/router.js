// The catalog keeps its filter and search state while a tool is open.
const categories = [
  ['all', 'Tất cả công cụ', 'layout-grid'],
  ['generate', 'Tạo nội dung', 'sparkles'],
  ['security', 'Bảo mật', 'shield-check'],
  ['dev', 'Dev Tools', 'code-xml'],
  ['text', 'Văn bản', 'type'],
  ['image', 'Hình ảnh', 'image'],
];

function searchKey(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim();
}

export function initRouter(appEl, tools) {
  const state = { category: 'all', query: '' };

  function dispatch() {
    const match = location.hash.match(/^#\/tools\/(.+)$/);
    if (match) {
      window.scrollTo({top: 0, behavior: 'instant'});
      const tool = tools.find(t => t.id === match[1]);
      document.title = tool ? `${tool.name} · ToolHub` : 'ToolHub';
      renderTool(appEl, match[1]);
    } else {
      document.title = 'ToolHub — Thư viện công cụ';
      if (!appEl.querySelector('.catalog')) renderHome(appEl, tools, state);
      if (location.hash === '#contribute') {
        document.getElementById('contribute').scrollIntoView();
      } else if (location.hash === '#/') {
        window.scrollTo(0, 0);
      }
    }
  }

  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey) return;
    const field = appEl.querySelector('#search-input');
    if (field && event.target !== field && !event.target.isContentEditable) {
      event.preventDefault();
      field.focus();
      field.select();
    }
  });
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('main').focus();
  });
  window.addEventListener('hashchange', dispatch);
  dispatch();
}

function buildRow(tool) {
  const sample = Array.isArray(tool.example)
    ? tool.example.map(color => `<span style="background:${color}"></span>`).join('')
    : tool.example;
  return `
    <li class="tool-card" style="--accent:${tool.accent}">
      <a class="tool-link" href="#/tools/${tool.id}" aria-labelledby="title-${tool.id}" aria-describedby="summary-${tool.id}">
        <span class="tool-summary">
          <span class="catalog-icon" aria-hidden="true"><i data-lucide="${tool.icon}"></i></span>
          <span>
            <strong id="title-${tool.id}">${tool.name}</strong>
            <span id="summary-${tool.id}" class="tool-description">${tool.summary || tool.description}</span>
          </span>
        </span>
        <span class="example" aria-hidden="true">${sample || ''}</span>
        <i data-lucide="arrow-up-right" aria-hidden="true" class="open-arrow"></i>
      </a>
    </li>`;
}

function renderHome(appEl, tools, state) {
  const filters = categories.map(([id, label, icon]) => {
    const count = tools.filter(t => id === 'all' || t.category === id).length;
    return { id, label, icon, count };
  });
  appEl.innerHTML = `
    <div class="catalog">
      <div class="library-top">
        <div>
          <h1>Thư viện công cụ</h1>
          <p>Miễn phí, chạy ngay trên trình duyệt của bạn.</p>
        </div>
        <label class="catalog-search">
          <i data-lucide="search" aria-hidden="true"></i>
          <input id="search-input" type="search" aria-label="Tìm công cụ" aria-keyshortcuts="/"
            placeholder="Tìm công cụ, ví dụ JSON…" autocomplete="off" />
          <kbd aria-hidden="true">/</kbd>
        </label>
      </div>
      <div class="directory">
        <section class="filters" aria-label="Lọc công cụ">
          <h2>Danh mục</h2>
          <div class="filter-buttons">
            ${filters.map(f => `
              <button type="button" data-filter="${f.id}">
                <i data-lucide="${f.icon}" aria-hidden="true"></i>
                ${f.label}<span>${f.count}</span>
              </button>`).join('')}
          </div>
          <label class="category-select">
            <i data-lucide="list-filter" aria-hidden="true"></i>
            <select aria-label="Danh mục">
              ${filters.map(f => `<option value="${f.id}">${f.label}</option>`).join('')}
            </select>
            <i data-lucide="chevron-down" aria-hidden="true"></i>
          </label>
        </section>
        <section class="results" aria-label="Danh sách công cụ">
          <div class="list-head">
            <span id="tool-count" role="status"></span>
            <span aria-hidden="true">Ví dụ</span>
          </div>
          <ul role="list">${tools.map(buildRow).join('')}</ul>
          <div id="empty-state" hidden>
            <h2>Không tìm thấy công cụ</h2>
            <p>Thử từ khóa khác hoặc tìm trong tất cả danh mục.</p>
            <button class="btn-primary" type="button">Xóa bộ lọc và tìm kiếm</button>
          </div>
        </section>
      </div>
      <section id="contribute">
        <h2>Đóng góp cho ToolHub</h2>
        <a href="https://github.com/huydhb/ToolHub/issues" target="_blank" rel="noopener noreferrer">Đề xuất công cụ <i data-lucide="arrow-up-right" aria-hidden="true"></i></a>
        <a href="https://github.com/huydhb/ToolHub/pulls" target="_blank" rel="noopener noreferrer">Pull requests <i data-lucide="arrow-up-right" aria-hidden="true"></i></a>
      </section>
    </div>`;

  window.lucide?.createIcons();
  const input = appEl.querySelector('#search-input');
  const select = appEl.querySelector('.category-select select');
  const buttons = appEl.querySelectorAll('[data-filter]');
  const rows = appEl.querySelectorAll('.tool-card');
  const empty = appEl.querySelector('#empty-state');
  const terms = tools.map(t => searchKey([t.name, t.summary, t.description, t.badge, ...t.tags].join(' ')));

  function filterAndSearch() {
    const query = searchKey(state.query);
    let visible = 0;
    tools.forEach((tool, index) => {
      const match = state.category === 'all' || state.category === tool.category;
      rows[index].hidden = !match || !terms[index].includes(query);
      if (!rows[index].hidden) visible++;
    });
    const count = query ? `${visible} kết quả` : `${visible} công cụ`;
    appEl.querySelector('#tool-count').textContent = count;
    empty.hidden = visible > 0;
  }

  function setCategory(category) {
    state.category = category;
    select.value = category;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === category));
    filterAndSearch();
  }

  input.value = state.query;
  input.addEventListener('input', () => {
    state.query = input.value;
    filterAndSearch();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      appEl.querySelector('.tool-card:not([hidden]) a')?.click();
    }
  });
  buttons.forEach(button => button.addEventListener('click', () => setCategory(button.dataset.filter)));
  select.addEventListener('change', () => setCategory(select.value));
  empty.querySelector('button').addEventListener('click', () => {
    state.query = input.value = '';
    setCategory('all');
    input.focus();
  });
  setCategory(state.category);
}

// ─── TOOL VIEW ────────────────────────────────────────────────────────────────

/**
 * Render a specific tool by dynamically importing its module.
 * @param {HTMLElement} appEl
 * @param {string}      id    - Tool id (kebab-case)
 */
async function renderTool(appEl, id) {
  // Show loading skeleton immediately
  appEl.innerHTML = `
    <div class="tool-view">
      <div class="tool-header">
        <a href="#/" class="back-btn">← Về trang chủ</a>
      </div>
      <div class="tool-body" style="padding:var(--space-20) 0;text-align:center;color:var(--color-text-muted)">
        Đang tải...
      </div>
    </div>
  `;

  try {
    const mod = await import('../tools/' + id + '/index.js');
    if (location.hash !== '#/tools/' + id) return;
    mod.mount(appEl);

    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  } catch (err) {
    if (location.hash !== '#/tools/' + id) return;
    console.error('[router] Failed to load tool:', id, err);
    appEl.innerHTML = `
      <div class="tool-view">
        <div class="tool-header">
          <a href="#/" class="back-btn">← Về trang chủ</a>
        </div>
        <div class="tool-body" style="padding:var(--space-20) 0;text-align:center;">
          <p style="color:var(--color-text-muted);margin-bottom:var(--space-4);">
            Công cụ không tìm thấy.
          </p>
          <a href="#/" class="btn-primary" style="display:inline-flex;align-items:center;gap:var(--space-2);">
            Về trang chủ
          </a>
        </div>
      </div>
    `;
  }
}
