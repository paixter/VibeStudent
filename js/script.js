/**
 * VibeStudent — каталог ИИ-инструментов.
 * Практическая работа № 6: карточки загружаются из data/data.json через fetch()
 * и отрисовываются динамически; поиск и фильтрация работают по загруженным данным.
 */

(() => {
    'use strict';

    const DATA_URL = 'data/data.json';
    const ALL_FILTER = 'all';

    /** Текущее состояние каталога */
    const state = {
        tools: [],
        activeFilter: ALL_FILTER,
        query: '',
    };

    /** Ссылки на элементы страницы */
    const dom = {};

    /** Создаёт элемент с классом и текстом. */
    function createElement(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    /** Создаёт DOM-элемент карточки ИИ-инструмента. */
    function createCardElement(tool) {
        const card = createElement('article', 'ai-card');
        card.dataset.id = tool.id;
        card.dataset.category = tool.categories.join(' ');

        const top = createElement('div', 'card-top');

        const icon = createElement('img', 'card-icon');
        icon.src = tool.image;
        icon.alt = '';
        icon.loading = 'lazy';

        top.append(icon, createElement('div', 'card-rating', '★ ' + tool.rating.toFixed(1)));

        const link = createElement('a', 'btn-card', 'Перейти к ИИ ↗');
        link.href = tool.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.dataset.tool = tool.title;

        card.append(
            top,
            createElement('h3', 'card-title', tool.title),
            createElement('p', 'card-category-label', tool.category),
            createElement('p', 'card-desc', tool.description),
            link
        );

        return card;
    }

    /** Выводит карточки в контейнер каталога. */
    function renderCards(tools) {
        dom.grid.replaceChildren();

        if (tools.length === 0) {
            const empty = createElement('div', 'catalog-state catalog-state--empty');
            empty.append(createElement('p', 'catalog-state__title', 'Ничего не найдено'));
            dom.grid.append(empty);
            return;
        }

        tools.forEach((tool) => dom.grid.append(createCardElement(tool)));
    }

    /** Возвращает карточки, подходящие под выбранный фильтр и строку поиска. */
    function getVisibleTools() {
        const query = state.query.trim().toLowerCase();

        return state.tools.filter((tool) => {
            const matchesFilter =
                state.activeFilter === ALL_FILTER || tool.categories.includes(state.activeFilter);

            if (!matchesFilter) return false;
            if (!query) return true;

            return [tool.title, tool.category, tool.description, ...tool.tags]
                .join(' ')
                .toLowerCase()
                .includes(query);
        });
    }

    /** Применяет активный фильтр и поисковый запрос к каталогу. */
    function applyFilters() {
        renderCards(getVisibleTools());
    }

    /** Вешает обработчики на элементы страницы. */
    function bindEvents() {
        dom.burgerBtn.addEventListener('click', () => {
            dom.navMenu.classList.toggle('active');
        });

        dom.filterButtons.forEach((button) => {
            button.addEventListener('click', () => {
                dom.filterButtons.forEach((item) => item.classList.remove('active'));
                button.classList.add('active');

                state.activeFilter = button.dataset.filter;
                applyFilters();
            });
        });

        dom.search.addEventListener('input', (event) => {
            state.query = event.target.value;
            applyFilters();
        });

        dom.loginButtons.forEach((button) => {
            button.addEventListener('click', () => {
                alert('Открытие формы авторизации VibeStudent');
                dom.navMenu.classList.remove('active');
            });
        });
    }

    /** Загружает каталог и отрисовывает карточки. */
    async function init() {
        dom.grid = document.getElementById('cards-grid');
        dom.search = document.getElementById('search-input');
        dom.filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
        dom.burgerBtn = document.getElementById('burger-btn');
        dom.navMenu = document.getElementById('nav-menu');
        dom.loginButtons = Array.from(document.querySelectorAll('#login-btn, #nav-login-btn'));

        bindEvents();

        try {
            const response = await fetch(DATA_URL, { cache: 'no-store' });
            state.tools = await response.json();
        } catch {
            // JSON не найден — оставляем каталог пустым.
            return;
        }

        dom.grid.setAttribute('aria-busy', 'false');
        applyFilters();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
