window.__commentsLoaded = true;

// ═══════════════════════════════════════════════════════════════════
// COMMENTS — универсальный компонент комментариев
// Автоматически монтируется на всех страницах, кроме исключённых
// ═══════════════════════════════════════════════════════════════════
(function() {
'use strict';

if (!window.supabase) return;

const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

// ─── КОНФИГ ──────────────────────────────────────────────────────────
const EXCLUDED_PAGES = [
    'index', 'races', 'classes', 'alt-gestalt', 'true-gestalt',
    'lore', 'traits', 'backstories', 'alternative',
    'create-character', 'confirm'
];
const SKIP_PROFILE = true; // комментарии в профиль отложены

// ─── ОПРЕДЕЛЕНИЕ СТРАНИЦЫ ────────────────────────────────────────────
const fileName = (window.location.pathname.split('/').pop() || 'index.html').replace(/\.html$/i, '').toLowerCase();
if (EXCLUDED_PAGES.includes(fileName)) return;
if (fileName === 'profile' && SKIP_PROFILE) return;

// ─── SVG ИКОНКИ ──────────────────────────────────────────────────────
const I = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>',
    dislike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"/></svg>',
    reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    bold: '<b>B</b>', italic: '<i>I</i>', underline: '<u>U</u>',
    ul: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
    ol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><text x="4" y="7" font-size="6" fill="currentColor" stroke="none">1</text><text x="4" y="13" font-size="6" fill="currentColor" stroke="none">2</text><text x="4" y="19" font-size="6" fill="currentColor" stroke="none">3</text></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
};

// ─── CSS (инжектится один раз) ───────────────────────────────────────
const CSS = `
.comments-section{background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:1.2rem;margin:2rem 0;font-family:var(--font-body)}
.comments-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;padding-bottom:.6rem;border-bottom:1px solid var(--border)}
.comments-title{font-family:var(--font-heading);font-size:1rem;color:var(--accent);letter-spacing:.1em;text-transform:uppercase;display:flex;align-items:center;gap:.5rem}
.comments-title svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2}
.comments-count{font-size:.75rem;color:var(--text-muted);background:var(--bg-nav);padding:.15rem .6rem;border-radius:12px}
.comment-login-hint{padding:.8rem 1rem;background:var(--bg-nav);border-radius:8px;font-size:.85rem;color:var(--text-muted);text-align:center;margin-bottom:1rem}
.comment-login-hint button{background:transparent;border:none;color:var(--accent);font-weight:600;cursor:pointer;padding:0;text-decoration:underline;font-family:inherit;font-size:inherit}
.comment-editor{background:var(--bg-nav);border:1px solid var(--border);border-radius:8px;overflow:hidden;margin-bottom:1rem}
.comment-toolbar{display:flex;gap:.15rem;padding:.3rem .5rem;border-bottom:1px solid var(--border);background:rgba(0,0,0,.15)}
.comment-toolbar button{background:transparent;border:none;color:var(--text-muted);width:26px;height:26px;border-radius:4px;cursor:pointer;font-size:.8rem;display:flex;align-items:center;justify-content:center;transition:all .15s}
.comment-toolbar button:hover{background:var(--accent-glow);color:var(--accent)}
.comment-toolbar button svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2}
.comment-toolbar .sep{width:1px;background:var(--border);margin:0 .15rem}
.comment-content{min-height:60px;max-height:200px;overflow-y:auto;padding:.6rem .8rem;color:var(--text);font-size:.88rem;line-height:1.5;outline:none;word-break:break-word}
.comment-content:empty::before{content:attr(data-placeholder);color:var(--text-muted);opacity:.5;font-style:italic}
.comment-content a{color:var(--accent);text-decoration:underline}
.comment-content ul,.comment-content ol{padding-left:1.5rem;margin:.4rem 0}
.comment-form-footer{display:flex;justify-content:space-between;align-items:center;padding:.5rem .8rem;border-top:1px solid var(--border);background:rgba(0,0,0,.1)}
.comment-hint{font-size:.7rem;color:var(--text-muted);opacity:.7}
.comment-submit-btn{background:var(--accent);color:#fff;border:none;padding:.4rem 1.2rem;border-radius:20px;cursor:pointer;font-weight:600;font-size:.8rem;font-family:inherit;transition:all .2s}
.comment-submit-btn:hover{background:#9d6bb5}
.comment-submit-btn:disabled{opacity:.5;cursor:not-allowed}
.comments-empty{text-align:center;padding:2rem 1rem;color:var(--text-muted);font-size:.85rem;font-style:italic}
.comment-item{display:flex;gap:.7rem;padding:.7rem 0;border-bottom:1px solid rgba(180,138,217,.08)}
.comment-item:last-child{border-bottom:none}
.comment-avatar{width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#7a5a9d);display:flex;align-items:center;justify-content:center;font-family:var(--font-heading);font-size:.9rem;font-weight:700;color:#fff;flex-shrink:0;overflow:hidden;background-size:cover;background-position:center}
.comment-body{flex:1;min-width:0}
.comment-meta{display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap;margin-bottom:.3rem}
.comment-author{color:var(--accent);font-weight:600;font-size:.85rem}
.comment-author .disc{color:var(--text-muted);font-size:.75rem;font-weight:400;opacity:.7;margin-left:.2rem}
.comment-date{font-size:.7rem;color:var(--text-muted);opacity:.7}
.comment-text{font-size:.88rem;line-height:1.55;color:var(--text);word-break:break-word;margin-bottom:.4rem}
.comment-text.deleted-text{color:var(--text-muted);font-style:italic;opacity:.6}
.comment-text a{color:var(--accent);text-decoration:underline}
.comment-actions{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.comment-action-btn{background:transparent;border:none;color:var(--text-muted);cursor:pointer;padding:.15rem .4rem;border-radius:4px;font-size:.75rem;font-family:inherit;display:inline-flex;align-items:center;gap:.25rem;transition:all .15s;opacity:.75}
.comment-action-btn:hover{opacity:1;background:rgba(180,138,217,.1);color:var(--accent)}
.comment-action-btn svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.comment-action-btn.liked{color:#7bb98a;opacity:1}
.comment-action-btn.liked svg{fill:#7bb98a;stroke:#7bb98a}
.comment-action-btn.disliked{color:#e06c75;opacity:1}
.comment-action-btn.disliked svg{fill:#e06c75;stroke:#e06c75}
.comment-action-btn.danger:hover{color:#e06c75;background:rgba(224,108,117,.1)}
.comment-action-count{font-weight:600}
.comment-replies{margin-top:.6rem;padding-left:1rem;border-left:2px solid rgba(180,138,217,.15);display:flex;flex-direction:column;gap:.2rem}
.comment-reply{padding:.6rem 0;border-top:1px solid rgba(180,138,217,.05)}
.comment-reply:first-child{border-top:none;padding-top:.4rem}
.comment-reply .comment-avatar{width:28px;height:28px;font-size:.75rem}
.comment-reply .comment-text{font-size:.82rem}
.reply-form-wrap{margin-top:.6rem;padding:.6rem;background:rgba(180,138,217,.05);border-radius:8px;border:1px solid rgba(180,138,217,.15)}
.reply-form-wrap .comment-content{min-height:40px}
.reply-form-wrap .comment-submit-btn{font-size:.75rem;padding:.3rem 1rem}
.comments-error{padding:1rem;background:rgba(224,108,117,.1);border-left:3px solid #e06c75;border-radius:0 6px 6px 0;color:#d4a5a5;font-size:.85rem}
@media(max-width:500px){.comments-section{padding:.9rem}.comment-avatar{width:30px;height:30px;font-size:.85rem}.comment-reply .comment-avatar{width:24px;height:24px;font-size:.7rem}.comment-replies{padding-left:.6rem}.comment-text{font-size:.85rem}}
`;

// ─── СОСТОЯНИЕ ───────────────────────────────────────────────────────
let currentUser = null;
let profileCache = {}; // user_id → { display_name, discriminator, avatar_url }
let pageId = null;
let comments = [];
let reactions = {}; // comment_id → 'like'|'dislike' (моя реакция)

// ─── ИНИЦИАЛИЗАЦИЯ ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Определяем page_id
    if (fileName === 'view-character') {
        const id = new URLSearchParams(window.location.search).get('id');
        if (!id) return;
        const { data: c, error } = await sb.from('characters').select('is_public, comments_enabled').eq('id', id).single();
        if (error || !c) return;
        if (!c.is_public || c.comments_enabled === false) return;
        pageId = `character:${id}`;
    } else {
        pageId = fileName;
    }

    // 2. Текущий пользователь
    const { data: { session } } = await sb.auth.getSession();
    currentUser = session?.user || null;

    // 3. Инжектим CSS
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    // 4. Монтируем секцию
    const content = document.querySelector('.content') || document.querySelector('main') || document.body;
    if (!content) return;

    const section = document.createElement('section');
    section.className = 'comments-section';
    section.id = 'commentsSection';
    content.appendChild(section);

    renderSkeleton(section);

    // 5. Загружаем данные
    await loadData();
    render(section);
});

async function loadData() {
    const { data, error } = await sb.from('comments').select('*').eq('page_id', pageId).order('created_at', { ascending: true });
    if (error) {
        console.error('[comments] load error:', error);
        comments = [];
        return;
    }
    comments = data || [];

    // Загружаем профили авторов
    const userIds = [...new Set(comments.map(c => c.user_id))];
    if (userIds.length) {
        const { data: profiles } = await sb.from('profiles').select('id, display_name, discriminator, avatar_url').in('id', userIds);
        (profiles || []).forEach(p => profileCache[p.id] = p);
    }

    // Загружаем мои реакции
    reactions = {};
    if (currentUser && comments.length) {
        const ids = comments.map(c => c.id);
        const { data: myReacts } = await sb.from('comment_reactions').select('comment_id, reaction').in('comment_id', ids).eq('user_id', currentUser.id);
        (myReacts || []).forEach(r => reactions[r.comment_id] = r.reaction);
    }
}

function renderSkeleton(section) {
    section.innerHTML = `<div class="comments-empty">Загрузка комментариев…</div>`;
}

// ─── РЕНДЕР ──────────────────────────────────────────────────────────
function render(section) {
    const roots = comments.filter(c => !c.parent_id);
    const total = comments.filter(c => !c.deleted_at).length;

    section.innerHTML = `
        <div class="comments-header">
            <div class="comments-title">${I.chat} Обсуждение</div>
            <div class="comments-count">${total}</div>
        </div>
        <div id="commentFormMount"></div>
        <div class="comments-list" id="commentsList"></div>
    `;

    const formMount = section.querySelector('#commentFormMount');
    if (currentUser) {
        formMount.appendChild(buildForm(null));
    } else {
        formMount.innerHTML = `<div class="comment-login-hint">Войдите, чтобы оставить комментарий. <button onclick="document.getElementById('authBtn')?.click()">Войти</button></div>`;
    }

    const list = section.querySelector('#commentsList');
    if (!roots.length) {
        list.innerHTML = `<div class="comments-empty">Пока нет комментариев. Будьте первым!</div>`;
    } else {
        roots.forEach(root => list.appendChild(buildComment(root, 0)));
    }
}

function buildComment(c, depth) {
    const isDeleted = !!c.deleted_at;
    const author = profileCache[c.user_id] || { display_name: 'Аноним', discriminator: '0000', avatar_url: null };
    const isOwn = currentUser && currentUser.id === c.user_id;
    const myReaction = reactions[c.id];
    const replies = comments.filter(r => r.parent_id === c.id);

    const wrap = document.createElement('div');
    wrap.className = 'comment-item' + (depth > 0 ? ' comment-reply' : '') + (isDeleted ? ' deleted' : '');

    const avatarHtml = author.avatar_url
        ? `<div class="comment-avatar" style="background-image:url('${escapeAttr(author.avatar_url)}')"></div>`
        : `<div class="comment-avatar">${(author.display_name || '?').charAt(0).toUpperCase()}</div>`;

    const date = c.created_at ? formatDate(c.created_at) : '';

    wrap.innerHTML = `
        ${avatarHtml}
        <div class="comment-body">
            <div class="comment-meta">
                <span class="comment-author">${escapeHtml(author.display_name || 'Аноним')}<span class="disc">#${escapeHtml(author.discriminator || '0000')}</span></span>
                <span class="comment-date">${date}</span>
            </div>
            <div class="comment-text ${isDeleted ? 'deleted-text' : ''}">${isDeleted ? '[Комментарий удалён]' : c.content}</div>
            ${!isDeleted ? `
                <div class="comment-actions">
                    <button class="comment-action-btn ${myReaction === 'like' ? 'liked' : ''}" data-action="like" data-id="${c.id}">
                        ${I.like}<span class="comment-action-count">${c.likes_count || 0}</span>
                    </button>
                    <button class="comment-action-btn ${myReaction === 'dislike' ? 'disliked' : ''}" data-action="dislike" data-id="${c.id}">
                        ${I.dislike}<span class="comment-action-count">${c.dislikes_count || 0}</span>
                    </button>
                    ${currentUser && depth < 2 ? `<button class="comment-action-btn" data-action="reply" data-id="${c.id}">${I.reply} Ответить</button>` : ''}
                    ${isOwn ? `<button class="comment-action-btn danger" data-action="delete" data-id="${c.id}">${I.trash} Удалить</button>` : ''}
                </div>
                <div class="reply-mount" data-reply-to="${c.id}"></div>
            ` : ''}
        </div>
    `;

    // Вложенные
    if (replies.length) {
        const repliesBox = document.createElement('div');
        repliesBox.className = 'comment-replies';
        replies.forEach(r => repliesBox.appendChild(buildComment(r, depth + 1)));
        wrap.querySelector('.comment-body').appendChild(repliesBox);
    }

    return wrap;
}

// ─── ФОРМА ───────────────────────────────────────────────────────────
function buildForm(parentId) {
    const wrap = document.createElement('div');
    wrap.className = 'comment-editor' + (parentId ? ' reply-form-wrap' : '');

    const placeholder = parentId ? 'Ваш ответ...' : 'Напишите комментарий...';

    wrap.innerHTML = `
        <div class="comment-toolbar">
            <button type="button" data-cmd="bold" title="Жирный">${I.bold}</button>
            <button type="button" data-cmd="italic" title="Курсив">${I.italic}</button>
            <button type="button" data-cmd="underline" title="Подчёркнутый">${I.underline}</button>
            <div class="sep"></div>
            <button type="button" data-cmd="insertUnorderedList" title="Список">${I.ul}</button>
            <button type="button" data-cmd="insertOrderedList" title="Нумерация">${I.ol}</button>
            <div class="sep"></div>
            <button type="button" data-cmd="link" title="Ссылка">${I.link}</button>
        </div>
        <div class="comment-content" contenteditable="true" data-placeholder="${placeholder}"></div>
        <div class="comment-form-footer">
            <span class="comment-hint">Поддерживается форматирование</span>
            <button type="button" class="comment-submit-btn">Отправить</button>
        </div>
    `;

    const content = wrap.querySelector('.comment-content');
    const submitBtn = wrap.querySelector('.comment-submit-btn');

    // Toolbar
    wrap.querySelectorAll('.comment-toolbar button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const cmd = btn.dataset.cmd;
            content.focus();
            if (cmd === 'link') {
                const url = prompt('URL ссылки:');
                if (url) document.execCommand('createLink', false, url);
            } else {
                document.execCommand(cmd, false, null);
            }
        });
    });

    // Submit
    submitBtn.addEventListener('click', async () => {
        const html = sanitize(content.innerHTML);
        if (!html.trim() || html === '<br>') return;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';

        const { data, error } = await sb.from('comments').insert([{
            page_id: pageId,
            user_id: currentUser.id,
            parent_id: parentId,
            content: html
        }]).select().single();

        if (error) {
            console.error('[comments] insert error:', error);
            submitBtn.disabled = false;
            submitBtn.textContent = 'Отправить';
            alert('Ошибка: ' + error.message);
            return;
        }

        // Добавляем в локальный список
        comments.push(data);
        const section = document.getElementById('commentsSection');
        render(section);
    });

    return wrap;
}

// ─── ДЕЙСТВИЯ ────────────────────────────────────────────────────────
document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.comment-action-btn');
    if (!btn) return;

    const action = btn.dataset.action;
    const id = parseInt(btn.dataset.id);
    if (!id) return;

    if (action === 'like' || action === 'dislike') {
        await toggleReaction(id, action);
    } else if (action === 'delete') {
        await deleteComment(id);
    } else if (action === 'reply') {
        openReplyForm(id);
    }
});

async function toggleReaction(commentId, type) {
    if (!currentUser) return;

    const existing = reactions[commentId];
    const c = comments.find(x => x.id === commentId);
    if (!c) return;

    if (existing === type) {
        // Снимаем
        await sb.from('comment_reactions').delete().eq('comment_id', commentId).eq('user_id', currentUser.id);
        delete reactions[commentId];
        if (type === 'like') c.likes_count = Math.max(0, (c.likes_count || 0) - 1);
        else c.dislikes_count = Math.max(0, (c.dislikes_count || 0) - 1);
    } else if (existing && existing !== type) {
        // Меняем
        await sb.from('comment_reactions').update({ reaction: type }).eq('comment_id', commentId).eq('user_id', currentUser.id);
        reactions[commentId] = type;
        if (existing === 'like') { c.likes_count = Math.max(0, (c.likes_count || 0) - 1); c.dislikes_count = (c.dislikes_count || 0) + 1; }
        else { c.dislikes_count = Math.max(0, (c.dislikes_count || 0) - 1); c.likes_count = (c.likes_count || 0) + 1; }
    } else {
        // Ставим новую
        await sb.from('comment_reactions').insert([{ comment_id: commentId, user_id: currentUser.id, reaction: type }]);
        reactions[commentId] = type;
        if (type === 'like') c.likes_count = (c.likes_count || 0) + 1;
        else c.dislikes_count = (c.dislikes_count || 0) + 1;
    }

    const section = document.getElementById('commentsSection');
    render(section);
}

async function deleteComment(id) {
    if (!confirm('Удалить комментарий?')) return;

    const { error } = await sb.from('comments').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) {
        console.error('[comments] delete error:', error);
        alert('Ошибка: ' + error.message);
        return;
    }

    const c = comments.find(x => x.id === id);
    if (c) c.deleted_at = new Date().toISOString();

    const section = document.getElementById('commentsSection');
    render(section);
}

function openReplyForm(parentId) {
    // Закрываем существующие формы ответа
    document.querySelectorAll('.reply-mount').forEach(m => m.innerHTML = '');

    const mount = document.querySelector(`.reply-mount[data-reply-to="${parentId}"]`);
    if (!mount) return;
    mount.appendChild(buildForm(parentId));

    const content = mount.querySelector('.comment-content');
    if (content) content.focus();
}

// ─── УТИЛИТЫ ─────────────────────────────────────────────────────────
function sanitize(html) {
    // Удаляем <script>, on* атрибуты
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    tmp.querySelectorAll('script, style, iframe').forEach(el => el.remove());
    tmp.querySelectorAll('*').forEach(el => {
        [...el.attributes].forEach(attr => {
            const name = attr.name.toLowerCase();
            if (name.startsWith('on') || (name === 'href' && attr.value.toLowerCase().startsWith('javascript:'))) {
                el.removeAttribute(attr.name);
            }
        });
    });
    return tmp.innerHTML;
}

function escapeHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeAttr(s) {
    if (!s) return '';
    return String(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function formatDate(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = (now - d) / 1000;
    if (diff < 60) return 'только что';
    if (diff < 3600) return Math.floor(diff / 60) + ' мин назад';
    if (diff < 86400) return Math.floor(diff / 3600) + ' ч назад';
    if (diff < 604800) return Math.floor(diff / 86400) + ' дн назад';
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' });
}

})(); 