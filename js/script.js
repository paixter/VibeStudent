/**
 * VibeStudent — каталог ИИ-инструментов.
 * Практическая работа № 6: карточки загружаются из data/data.json через fetch()
 * и отрисовываются динамически; поиск и фильтрация работают по загруженным данным.
 */

(() => {
    'use strict';

    const DATA_URL = 'data/data.json';
    const PLACEHOLDER_IMAGE = 'assets/images/logo.png';
    const ALL_FILTER = 'all';

    /** Текущее состояние каталога */
    const state = {
        tools: [],
        activeFilter: ALL_FILTER,
        query: '',
    };

    /** Ссылки на элементы страницы */
    const dom = {};

    // ---------------------------------------------------------------- утилиты

    /** Создаёт элемент с классом и текстом (без innerHTML — данные приходят из JSON). */
    function createElement(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
    }

    /** Возвращает непустую строку или значение по умолчанию. */
    function asText(value, fallback) {
        return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
    }

    /** Приводит поле к массиву строк. */
    function asList(value) {
        return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
    }

    /** Приводит объект из JSON к одной структуре, чтобы рендер не падал на неполных данных. */
    function normalizeTool(raw, index) {
        if (!raw || typeof raw !== 'object') return null;

        return {
            id: Number(raw.id) || index + 1,
            title: asText(raw.title, 'Без названия'),
            category: asText(raw.category, 'Без категории'),
            categories: asList(raw.categories),
            description: asText(raw.description, 'Описание пока не добавлено.'),
            tags: asList(raw.tags),
            image: asText(raw.image, PLACEHOLDER_IMAGE),
            link: asText(raw.link, '#'),
            rating: Number(raw.rating) || 0,
        };
    }

    // --------------------------------------------------------------- загрузка

    /** Загружает карточки из data/data.json и проверяет ответ сервера. */
    async function loadTools(url = DATA_URL) {
        const response = await fetch(url, { cache: 'no-store' });

        if (!response.ok) {
            throw new Error('сервер вернул ' + response.status + ' ' + response.statusText);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error('в файле ожидался массив карточек');
        }

        return data.map(normalizeTool).filter(Boolean);
    }

    // --------------------------------------------------------------- отрисовка

    /** Создаёт DOM-элемент карточки ИИ-инструмента. */
    function createCardElement(tool) {
        const card = createElement('article', 'ai-card');
        card.dataset.id = String(tool.id);
        card.dataset.category = tool.categories.join(' ');

        const top = createElement('div', 'card-top');

        const icon = createElement('img', 'card-icon');
        icon.src = tool.image;
        icon.alt = '';
        icon.loading = 'lazy';
        icon.addEventListener('error', () => {
            icon.src = PLACEHOLDER_IMAGE;
        });

        top.append(icon);

        if (tool.rating > 0) {
            top.append(createElement('div', 'card-rating', '★ ' + tool.rating.toFixed(1)));
        }

        const title = createElement('h3', 'card-title', tool.title);
        const category = createElement('p', 'card-category-label', tool.category);
        const description = createElement('p', 'card-desc', tool.description);

        const link = createElement('a', 'btn-card', 'Перейти к ИИ ↗');
        link.href = tool.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.dataset.tool = tool.title;

        card.append(top, title, category, description, link);
        return card;
    }

    /** Выводит карточки в контейнер каталога. */
    function renderCards(tools) {
        dom.grid.innerHTML = '';

        if (tools.length === 0) {
            renderMessage(
                'empty',
                'Ничего не найдено',
                'Попробуйте изменить запрос или выбрать другую категорию.',
                { label: 'Сбросить фильтры', onClick: resetFilters }
            );
            return;
        }

        const fragment = document.createDocumentFragment();
        tools.forEach((tool) => fragment.append(createCardElement(tool)));

        dom.grid.append(fragment);
        dom.grid.setAttribute('aria-busy', 'false');
    }

    /** Показывает служебное сообщение вместо сетки карточек: загрузка, ошибка, пустой результат. */
    function renderMessage(kind, title, text, action) {
        const box = createElement('div', 'catalog-state catalog-state--' + kind);

        if (kind === 'loading') {
            box.append(createElement('div', 'catalog-state__spinner'));
        }

        box.append(createElement('p', 'catalog-state__title', title));

        if (text) {
            box.append(createElement('p', 'catalog-state__text', text));
        }

        if (action && action.label && typeof action.onClick === 'function') {
            const button = createElement('button', 'retry-btn', action.label);
            button.type = 'button';
            button.addEventListener('click', action.onClick);
            box.append(button);
        }

        dom.grid.innerHTML = '';
        dom.grid.append(box);
        dom.grid.setAttribute('aria-busy', 'false');
    }

    // ------------------------------------------------------- поиск и фильтрация

    /** Возвращает карточки, подходящие под выбранный фильтр и строку поиска. */
    function getVisibleTools() {
        const query = state.query.trim().toLowerCase();

        return state.tools.filter((tool) => {
            const matchesFilter =
                state.activeFilter === ALL_FILTER || tool.categories.includes(state.activeFilter);

            if (!matchesFilter) return false;
            if (!query) return true;

            const haystack = [tool.title, tool.category, tool.description, tool.tags.join(' ')]
                .join(' ')
                .toLowerCase();

            return haystack.includes(query);
        });
    }

    /** Применяет активный фильтр и поисковый запрос к каталогу. */
    function applyFilters() {
        if (state.tools.length === 0) return;
        renderCards(getVisibleTools());
    }

    /** Сбрасывает поиск и фильтры на исходное состояние. */
    function resetFilters() {
        state.query = '';
        state.activeFilter = ALL_FILTER;

        if (dom.search) dom.search.value = '';
        dom.filterButtons.forEach((button) => {
            button.classList.toggle('active', button.dataset.filter === ALL_FILTER);
        });

        applyFilters();
    }

    // ------------------------------------------------------------------ события

    /** Вешает обработчики на элементы страницы. */
    function bindEvents() {
        // Мобильное меню (гамбургер)
        if (dom.burgerBtn && dom.navMenu) {
            dom.burgerBtn.addEventListener('click', () => {
                dom.navMenu.classList.toggle('active');
            });
        }

        // Фильтрация по категориям
        dom.filterButtons.forEach((button) => {
            button.addEventListener('click', () => {
                dom.filterButtons.forEach((item) => item.classList.remove('active'));
                button.classList.add('active');

                state.activeFilter = button.dataset.filter || ALL_FILTER;
                applyFilters();
            });
        });

        // Живой поиск
        if (dom.search) {
            dom.search.addEventListener('input', (event) => {
                state.query = event.target.value;
                applyFilters();
            });
        }

        // Кнопки входа
        dom.loginButtons.forEach((button) => {
            button.addEventListener('click', () => {
                alert('Открытие формы авторизации VibeStudent');
                if (dom.navMenu) dom.navMenu.classList.remove('active');
            });
        });
    }

    /** Загружает каталог и показывает состояния загрузки/ошибки. */
    async function loadCatalog() {
        dom.grid.setAttribute('aria-busy', 'true');
        renderMessage('loading', 'Загружаем каталог…', 'Данные берём из data/data.json');

        try {
            state.tools = await loadTools();

            if (state.tools.length === 0) {
                renderMessage('empty', 'Каталог пуст', 'В файле data/data.json пока нет ни одной карточки.');
                return;
            }

            applyFilters();
            console.info('VibeStudent: карточек загружено — ' + state.tools.length);
        } catch (error) {
            console.error('VibeStudent: не удалось загрузить ' + DATA_URL, error);

            const reason =
                error instanceof TypeError
                    ? 'браузер не смог прочитать файл data/data.json'
                    : error.message;

            renderMessage(
                'error',
                'Не удалось загрузить каталог',
                reason +
                    '. Откройте сайт через локальный сервер: запустите файл «открыть-сайт.cmd» из папки проекта (окно сервера должно оставаться открытым) и обновите страницу. Если открыть index.html двойным щелчком, браузер не даст прочитать JSON.',
                { label: 'Повторить', onClick: loadCatalog }
            );
        }
    }

    /** Кэширует элементы и запускает приложение. */
    function init() {
        dom.grid = document.getElementById('cards-grid');
        dom.search = document.getElementById('search-input');
        dom.filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
        dom.burgerBtn = document.getElementById('burger-btn');
        dom.navMenu = document.getElementById('nav-menu');
        dom.loginButtons = Array.from(document.querySelectorAll('#login-btn, #nav-login-btn'));

        if (!dom.grid) return;

        bindEvents();
        loadCatalog();
    }

    document.addEventListener('DOMContentLoaded', init);
})();