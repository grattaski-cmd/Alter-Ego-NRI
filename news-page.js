// news-page.js — страница «Все новости»:
//  1) показывает новости порциями по 10 штук (кнопка «Показать ещё»);
//  2) если вошёл администратор — показывает форму публикации.
(function () {
    'use strict';

    var PAGE_SIZE = 10;

    // Безопасный вывод текста: чужой текст нельзя вставлять в страницу «как есть».
    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    document.addEventListener('DOMContentLoaded', function () {
        var list = document.getElementById('news-list');
        var moreBtn = document.getElementById('newsMore');
        if (!list) return;

        // Ждём, пока загрузятся Supabase и config.js (скрипты идут с defer)
        var attempts = 0;
        (function waitForSupabase() {
            if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
                start();
            } else if (++attempts < 50) {
                setTimeout(waitForSupabase, 200);
            } else {
                list.innerHTML = '<p class="news-loading">Не удалось загрузить новости.</p>';
            }
        })();

        function start() {
            var db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
            var loaded = 0;

            async function loadMore(reset) {
                if (reset) { loaded = 0; list.innerHTML = ''; }
                var res = await db.from('news')
                    .select('id, title, content, tag, created_at')
                    .order('created_at', { ascending: false })
                    .range(loaded, loaded + PAGE_SIZE - 1);

                if (res.error) {
                    console.error(res.error);
                    list.innerHTML = '<p class="news-loading">Ошибка загрузки новостей.</p>';
                    return;
                }
                var rows = res.data || [];
                if (loaded === 0 && rows.length === 0) {
                    list.innerHTML = '<p class="news-loading">Архивы пока пусты. Как только появятся новые записи, они сразу отобразятся здесь.</p>';
                    moreBtn.hidden = true;
                    return;
                }
                list.insertAdjacentHTML('beforeend', rows.map(function (item) {
                    var date = new Date(item.created_at).toLocaleDateString('ru-RU', {
                        day: '2-digit', month: '2-digit', year: 'numeric'
                    });
                    return '<article class="news-post">' +
                        '<div class="news-meta">' +
                            '<span class="news-date">' + date + '</span>' +
                            '<span class="news-tag">' + escapeHtml(item.tag || 'Новость') + '</span>' +
                        '</div>' +
                        '<h2>' + escapeHtml(item.title) + '</h2>' +
                        '<p>' + escapeHtml(item.content) + '</p>' +
                    '</article>';
                }).join(''));
                loaded += rows.length;
                // Если пришло ровно PAGE_SIZE — возможно, есть ещё
                moreBtn.hidden = rows.length < PAGE_SIZE;
            }

            moreBtn.addEventListener('click', function () { loadMore(false); });
            loadMore(true);

            // ---------- Форма для админа ----------
            var adminBox = document.getElementById('newsAdmin');
            var form = document.getElementById('newsForm');
            var status = document.getElementById('newsStatus');
            var submit = document.getElementById('newsSubmit');

            async function checkAdmin() {
                // is_admin() — функция в базе, отвечает true/false.
                // Даже если кто-то покажет форму вручную, база всё равно не даст записать новость не-админу.
                var res = await db.rpc('is_admin');
                adminBox.hidden = !(res && res.data === true);
            }
            db.auth.onAuthStateChange(function () { checkAdmin(); });
            checkAdmin();

            form.addEventListener('submit', async function (e) {
                e.preventDefault();
                submit.disabled = true;
                status.textContent = 'Публикуем...';
                var res = await db.from('news').insert({
                    title: document.getElementById('newsTitle').value.trim(),
                    content: document.getElementById('newsContent').value.trim(),
                    tag: document.getElementById('newsTag').value.trim() || null
                });
                submit.disabled = false;
                if (res.error) {
                    status.textContent = 'Ошибка: ' + res.error.message;
                    return;
                }
                status.textContent = 'Опубликовано!';
                form.reset();
                loadMore(true);
            });
        }
    });
})();
