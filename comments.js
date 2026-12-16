window.__commentsLoaded = true;

// comments.js — комментарии для рас, классов, предысторий, черт и любых других страниц
(function () {
    'use strict';

    const isEn = (document.documentElement.lang || 'ru').toLowerCase().startsWith('en');

    const T = isEn ? {
        title: 'Comments',
        empty: 'No comments yet. Be the first.',
        placeholder: 'Your thoughts…',
        send: 'Send',
        sending: 'Sending…',
        login: 'Sign in to leave a comment.',
        del: 'Delete',
        confirmDel: 'Delete this comment?',
        error: 'Could not load comments.',
        guest: 'Player'
    } : {
        title: 'Комментарии',
        empty: 'Комментариев пока нет. Будьте первым.',
        placeholder: 'Ваше мнение…',
        send: 'Отправить',
        sending: 'Отправляем…',
        login: 'Войдите, чтобы оставить комментарий.',
        del: 'Удалить',
        confirmDel: 'Удалить комментарий?',
        error: 'Не удалось загрузить комментарии.',
        guest: 'Игрок'
    };

    function escapeHtml(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    document.addEventListener('DOMContentLoaded', function () {
        const root = document.getElementById('comments');
        if (!root) return;

        if (!window.supabase || !window.SUPABASE_URL) {
            root.innerHTML = '<p class="comments-empty">' + T.error + '</p>';
            return;
        }

        const client = window.supabaseClient || window.supabase.createClient(
            window.SUPABASE_URL, window.SUPABASE_ANON_KEY
        );

        // Ключ темы: атрибут data-page, иначе адрес страницы вместе с якорем (#dwarf)
        function pageKey() {
            return root.dataset.page || (window.location.pathname + window.location.hash);
        }

        let user = null;
        let isAdmin = false;

        root.innerHTML =
            '<h2 class="comments-title">' + T.title + '</h2>' +
            '<div id="commentsFormWrap"></div>' +
            '<div class="comments-list" id="commentsList"><p class="comments-empty">' + T.sending + '</p></div>';

        const list = root.querySelector('#commentsList');
        const formWrap = root.querySelector('#commentsFormWrap');

        function dateLabel(iso) {
            return new Date(iso).toLocaleString(isEn ? 'en-GB' : 'ru-RU', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
        }

        async function load() {
            const { data, error } = await client
                .from('comments')
                .select('id, user_id, author_name, body, created_at')
                .eq('page', pageKey())
                .order('created_at', { ascending: false })
                .limit(200);

            if (error) {
                list.innerHTML = '<p class="comments-empty">' + T.error + '</p>';
                return;
            }
            if (!data.length) {
                list.innerHTML = '<p class="comments-empty">' + T.empty + '</p>';
                return;
            }

            list.innerHTML = data.map(function (c) {
                const canDelete = isAdmin || (user && c.user_id === user.id);
                return '<div class="comment">' +
                    '<div class="comment-head">' +
                        '<span class="comment-author">' + escapeHtml(c.author_name || T.guest) + '</span>' +
                        '<span class="comment-date">' + dateLabel(c.created_at) + '</span>' +
                        (canDelete ? '<button class="comment-del" data-id="' + c.id + '">' + T.del + '</button>' : '') +
                    '</div>' +
                    '<div class="comment-body">' + escapeHtml(c.body).replace(/\n/g, '<br>') + '</div>' +
                '</div>';
            }).join('');

            list.querySelectorAll('.comment-del').forEach(function (btn) {
                btn.addEventListener('click', function () { removeComment(btn.dataset.id); });
            });
        }

        async function removeComment(id) {
            if (!window.confirm(T.confirmDel)) return;
            const { error } = await client.from('comments').delete().eq('id', id);
            if (error) { alert(error.message); return; }
            load();
        }

        function renderForm() {
            if (!user) {
                formWrap.innerHTML = '<p class="comments-login">' + T.login + '</p>';
                return;
            }

            formWrap.innerHTML =
                '<form class="comment-form" id="commentForm">' +
                    '<textarea id="commentBody" maxlength="2000" rows="3" placeholder="' + T.placeholder + '" required></textarea>' +
                    '<div class="comment-form-row">' +
                        '<span class="comment-count" id="commentCount">0 / 2000</span>' +
                        '<button type="submit" class="comment-submit">' + T.send + '</button>' +
                    '</div>' +
                '</form>';

            const form = formWrap.querySelector('#commentForm');
            const area = formWrap.querySelector('#commentBody');
            const count = formWrap.querySelector('#commentCount');

            area.addEventListener('input', function () {
                count.textContent = area.value.length + ' / 2000';
            });

            form.addEventListener('submit', async function (event) {
                event.preventDefault();
                const body = area.value.trim();
                if (!body) return;

                const meta = user.user_metadata || {};
                const name = (meta.name || meta.full_name || meta.username ||
                    (user.email || '').split('@')[0] || T.guest).toString().slice(0, 40);

                const btn = form.querySelector('.comment-submit');
                btn.disabled = true;
                btn.textContent = T.sending;

                const { error } = await client.from('comments').insert({
                    user_id: user.id,
                    page: pageKey(),
                    author_name: name,
                    body: body
                });

                btn.disabled = false;
                btn.textContent = T.send;

                if (error) { alert(error.message); return; }

                area.value = '';
                count.textContent = '0 / 2000';
                load();
            });
        }

        async function init() {
            const { data } = await client.auth.getSession();
            user = data.session ? data.session.user : null;

            if (user) {
                const { data: adminFlag } = await client.rpc('is_admin');
                isAdmin = adminFlag === true;
            }

            renderForm();
            load();
        }

        init();
        client.auth.onAuthStateChange(function () { init(); });
        window.addEventListener('hashchange', function () { load(); });
    });
})();
