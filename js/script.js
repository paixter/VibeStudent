/**
 * VibeStudent — каталог ИИ-инструментов.
 * Практическая работа № 7: по клику на карточку (но не на кнопку «Перейти к ИИ»)
 * открывается модальное окно с подробной информацией об инструменте.
 * Данные для окна берутся из того же data/data.json, что и для карточек.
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
        lastFocusedCard: null,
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

        // Карточка кликабельна и открывает модальное окно с подробностями.
        // tabIndex и role нужны, чтобы карточку можно было открыть с клавиатуры.
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-haspopup', 'dialog');
        card.setAttribute('aria-label', 'Подробнее: ' + tool.title);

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

    /** Собирает содержимое модального окна для выбранного инструмента. */
    function createModalContent(tool) {
        const details = tool.details || {};
        const content = document.createDocumentFragment();

        // Шапка окна: иконка, название, категория и рейтинг — как в карточке.
        const head = createElement('div', 'modal-head');

        const icon = createElement('img', 'modal-icon');
        icon.src = tool.image;
        icon.alt = '';

        const title = createElement('h2', 'modal-title', tool.title);
        title.id = 'modal-title';

        // Иконка, название, категория и рейтинг — раскладываются сеткой (grid-area).
        head.append(
            icon,
            title,
            createElement('p', 'modal-category', tool.category),
            createElement('div', 'modal-rating', '★ ' + tool.rating.toFixed(1))
        );

        // Короткое описание: подробное из data.json или обычное из карточки.
        const about = createElement('p', 'modal-about', details.about || tool.description);
        content.append(head, about);

        // Список «Что умеет».
        const strengths = details.strengths || [];
        if (strengths.length > 0) {
            const list = createElement('ul', 'modal-list');

            strengths.forEach((text) => {
                list.append(createElement('li', 'modal-list-item', text));
            });

            content.append(createElement('h3', 'modal-subtitle', 'Что умеет'), list);
        }

        // Кнопка внизу окна: переход на сайт сервиса.
        const actions = createElement('div', 'modal-actions');

        const link = createElement('a', 'btn-card', 'Перейти к ИИ ↗');
        link.href = tool.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        actions.append(link);
        content.append(actions);

        return content;
    }

    /** Открывает модальное окно с подробной информацией об инструменте. */
    function openModal(tool, card) {
        dom.modalBody.replaceChildren(createModalContent(tool));

        // Запоминаем карточку, чтобы вернуть на неё фокус после закрытия.
        state.lastFocusedCard = card || document.activeElement;

        dom.modal.classList.add('modal--open');
        dom.modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('no-scroll');
        dom.modalClose.focus();
    }

    /** Закрывает модальное окно. */
    function closeModal() {
        if (!dom.modal.classList.contains('modal--open')) return;

        dom.modal.classList.remove('modal--open');
        dom.modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('no-scroll');

        if (state.lastFocusedCard && state.lastFocusedCard.focus) {
            state.lastFocusedCard.focus();
        }
        state.lastFocusedCard = null;

        dom.modalBody.replaceChildren();
    }

    /** Ищет инструмент по id карточки. */
    function findToolById(id) {
        return state.tools.find((tool) => String(tool.id) === id);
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

        // Клик по карточке открывает модальное окно.
        // Клик по ссылке «Перейти к ИИ» пропускаем — она должна вести на сайт сервиса.
        dom.grid.addEventListener('click', (event) => {
            if (event.target.closest('.btn-card')) return;

            const card = event.target.closest('.ai-card');
            if (!card) return;

            const tool = findToolById(card.dataset.id);
            if (tool) openModal(tool, card);
        });

        // То же самое с клавиатуры: Enter или пробел на карточке.
        dom.grid.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            if (event.target.closest('.btn-card')) return;

            const card = event.target.closest('.ai-card');
            if (!card) return;

            event.preventDefault();

            const tool = findToolById(card.dataset.id);
            if (tool) openModal(tool, card);
        });

        // Закрытие окна: крестик в правом верхнем углу.
        dom.modalClose.addEventListener('click', closeModal);

        // Закрытие по клику на затемнённый фон вокруг окна.
        dom.modal.addEventListener('click', (event) => {
            if (event.target.hasAttribute('data-modal-close')) closeModal();
        });

        // Закрытие по клавише Esc.
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closeModal();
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

        dom.modal = document.getElementById('tool-modal');
        dom.modalBody = document.getElementById('modal-body');
        dom.modalClose = document.getElementById('modal-close');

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
