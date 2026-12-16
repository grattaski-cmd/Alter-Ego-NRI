window.__newsPageLoaded = true;

// news-page.js — страница «Новости»: список с подгрузкой, публикация (только админ), RU/EN
(function () {
    'use strict';

    const PAGE_SIZE = 10;
    const prefix = window.location.pathname.includes('/en/') ? '../' : '';

    function detectLang() {
        const q = new URLSearchParams(window.location.search).get('lang');
        if (q === 'en' || q === 'ru') return q;
        return (document.documentElement.lang || 'ru').toLowerCase().startsWith('en') ? 'en' : 'ru';
    }

    const isEn = detectLang() === 'en';

    const T = isEn ? {
        more: 'Show more',
        empty: 'No news yet. The first post will appear here.',
        error: 'Could not load news.',
        sending: 'Sending…',
        published: 'Published.',
        failed: 'Could not publish: ',
        tagDefault: 'News'
    } : {
        more: 'Показать ещё',
        empty: 'Пока новостей нет. Первая появится здесь.',
        error: 'Ошибка загрузки новостей.',
        sending: 'Отправляем…',
        published: 'Опубликовано.',
        failed: 'Не удалось опубликовать: ',
        tagDefault: 'Новость'
    };

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Английский вариант, если он заполнен; иначе русский
    function pick(row, field) {
        if (isEn) {
            const en = row[field + '_en'];
            if (typeof en === 'string' && en.trim() !== '') return en.trim();
        }
        return (row[field] || '').toString();
    }

    function paragraphs(text) {
        return escapeHtml(text)
            .split(/\n\s*\n/)
            .map(part => '<p>' + part.replace(/\n/g, '<br>') + '</p>')
            .join('');
    }

    document.addEventListener('DOMContentLoaded', function () {
        const list = document.getElementById('news-list');
        if (!list) return;

        if (!window.supabase || !window.SUPABASE_URL) {
            list.innerHTML = '<p class="news-loading">' + T.error + '</p>';
            return;
        }

        const client = window.supabaseClient || window.supabase.createClient(
            window.SUPABASE_URL, window.SUPABASE_ANON_KEY
        );

        const moreBtn = document.getElementById('newsMore');
        const crumbs = document.getElementById('breadcrumbs');
        if (crumbs) {
            crumbs.innerHTML =
                '<a href="' + prefix + 'index.html">' + (isEn ? 'Home' : 'Главная') + '</a>' +
                ' <span>/</span> <span>' + (isEn ? 'News' : 'Новости') + '</span>';
        }
        if (moreBtn) moreBtn.textContent = T.more;

        const BASE = 'id, title, content, tag, created_at';
        const WITH_EN = BASE + ', title_en, content_en, tag_en';

        let offset = 0;
        let busy = false;

        function cardHtml(item) {
            const date = new Date(item.created_at).toLocaleDateString(
                isEn ? 'en-GB' : 'ru-RU',
                { day: '2-digit', month: '2-digit', year: 'numeric' }
            );
            return '<article class="news-card">' +
                '<div class="news-meta">' +
                    '<span class="news-date">' + date + '</span>' +
                    '<span class="news-tag">' + escapeHtml(pick(item, 'tag') || T.tagDefault) + '</span>' +
                '</div>' +
                '<h2 class="news-title">' + escapeHtml(pick(item, 'title')) + '</h2>' +
                '<div class="news-body">' + paragraphs(pick(item, 'content')) + '</div>' +
            '</article>';
        }

        async function fetchPage(from) {
            let res = await client.from('news').select(WITH_EN)
                .order('created_at', { ascending: false })
                .range(from, from + PAGE_SIZE - 1);

            // Если английских столбцов ещё нет — читаем без них
            if (res.error) {
                res = await client.from('news').select(BASE)
                    .order('created_at', { ascending: false })
                    .range(from, from + PAGE_SIZE - 1);
            }
            return { data: res.data || [], error: res.error };
        }

        async function loadMore() {
            if (busy) return;
            busy = true;
            if (moreBtn) moreBtn.disabled = true;

            const { data, error } = await fetchPage(offset);
            busy = false;
            if (moreBtn) moreBtn.disabled = false;

            if (error) {
                list.innerHTML = '<p class="news-loading">' + T.error + '</p>';
                if (moreBtn) moreBtn.hidden = true;
                return;
            }

            if (offset === 0 && data.length === 0) {
                list.innerHTML = '<div class="news-empty">' +
                    '<p>' + T.empty + '</p></div>';
                if (moreBtn) moreBtn.hidden = true;
                return;
            }

            if (offset === 0) list.innerHTML = '';
            offset += data.length;
            list.insertAdjacentHTML('beforeend', data.map(cardHtml).join(''));
            if (moreBtn) moreBtn.hidden = data.length < PAGE_SIZE;
        }

        async function reload() {
            offset = 0;
            list.innerHTML = '';
            await loadMore();
        }

        if (moreBtn) {
            moreBtn.addEventListener('click', function () { loadMore(); });
        }

        reload();

        // Новая новость в базе — список обновляется сам
        client.channel('news-page')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'news' }, reload)
            .subscribe();

        // --- Форма админа ---
        const adminBox = document.getElementById('newsAdmin');
        const form = document.getElementById('newsForm');
        const status = document.getElementById('newsStatus');
        const submitBtn = document.getElementById('newsSubmit');

        async function refreshAdmin() {
            if (!adminBox) return;
            let allowed = false;
            const { data, error } = await client.rpc('is_admin');
            if (!error) allowed = data === true;
            adminBox.hidden = !allowed;
        }

        refreshAdmin();
        client.auth.onAuthStateChange(refreshAdmin);

        if (form) {
            form.addEventListener('submit', async function (event) {
                event.preventDefault();

                const payload = {
                    title: document.getElementById('newsTitle').value.trim(),
                    tag: document.getElementById('newsTag').value.trim() || T.tagDefault,
                    content: document.getElementById('newsContent').value.trim()
                };
                if (!payload.title || !payload.content) return;

                const titleEn = document.getElementById('newsTitleEn').value.trim();
                const tagEn = document.getElementById('newsTagEn').value.trim();
                const contentEn = document.getElementById('newsContentEn').value.trim();
                if (titleEn) payload.title_en = titleEn;
                if (tagEn) payload.tag_en = tagEn;
                if (contentEn) payload.content_en = contentEn;

                if (submitBtn) submitBtn.disabled = true;
                if (status) status.textContent = T.sending;

                const { error } = await client.from('news').insert(payload);

                if (submitBtn) submitBtn.disabled = false;
                if (error) {
                    if (status) status.textContent = T.failed + error.message;
                    return;
                }

                form.reset();
                if (status) status.textContent = T.published;
                reload();
            });
        }
    });
})();
