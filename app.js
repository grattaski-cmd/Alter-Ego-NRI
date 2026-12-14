// app.js — аккаунт, модальное окно входа, регистрация и комментарии
(function() {
    'use strict';

    window.__appJsLoaded = true;

    // Защита: превращает опасные символы (< > & " ') в безвредный текст,
    // чтобы чужой комментарий не мог превратиться в код на странице.
    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Сколько раз мы уже пробовали запуститься (чтобы не повторять вечно)
    let initAttempts = 0;
    const MAX_INIT_ATTEMPTS = 50; // 50 попыток × 0,2 с = 10 секунд

    function initApp() {
        if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
            initAttempts++;
            if (initAttempts >= MAX_INIT_ATTEMPTS) {
                console.error('[Alter-Ego] Supabase не загрузился. Вход и комментарии недоступны.');
                return;
            }
            setTimeout(initApp, 200);
            return;
        }

        const supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
        let currentUser = null;
        let isRegisterMode = false;

        function injectAuthModal() {
            if (document.getElementById('authModal')) return;
            const modalHTML = `
                <div class="auth-modal" id="authModal">
                    <div class="auth-modal-content">
                        <button class="auth-modal-close" id="authModalClose">&times;</button>
                        <h2 class="auth-modal-title" id="authModalTitle">Вход в систему</h2>
                        <p class="auth-modal-desc" id="authModalDesc">Войдите, чтобы создавать персонажей и оставлять комментарии.</p>
                        <form id="authForm">
                            <div class="auth-input-group">
                                <label>Email</label>
                                <input type="email" id="authEmail" placeholder="your@email.com" required>
                            </div>
                            <div class="auth-input-group">
                                <label>Пароль</label>
                                <input type="password" id="authPassword" placeholder="Минимум 6 символов" required>
                            </div>
                            <div class="auth-error" id="authError" style="display: none;"></div>
                            <button type="submit" class="auth-submit-btn" id="authSubmitBtn">Войти</button>
                        </form>
                        <div class="auth-switch">
                            <span id="authSwitchText">Нет аккаунта?</span>
                            <a href="#" id="authSwitchLink">Зарегистрироваться</a>
                        </div>
                    </div>
                </div>`;
            document.body.insertAdjacentHTML('beforeend', modalHTML);
        }
        injectAuthModal();

        const authModal = document.getElementById('authModal');
        const authModalClose = document.getElementById('authModalClose');
        const authForm = document.getElementById('authForm');
        const authModalTitle = document.getElementById('authModalTitle');
        const authModalDesc = document.getElementById('authModalDesc');
        const authSubmitBtn = document.getElementById('authSubmitBtn');
        const authSwitchText = document.getElementById('authSwitchText');
        const authSwitchLink = document.getElementById('authSwitchLink');
        const authError = document.getElementById('authError');

        function openAuthModal() {
            if (currentUser) { supabase.auth.signOut(); return; }
            authModal.classList.add('active');
            setAuthMode(false);
            authForm.reset();
            authError.style.display = 'none';
        }
        function closeAuthModal() { authModal.classList.remove('active'); }
        function setAuthMode(register) {
            isRegisterMode = register;
            if (register) {
                authModalTitle.textContent = 'Регистрация';
                authModalDesc.textContent = 'Создайте аккаунт, чтобы сохранять персонажей.';
                authSubmitBtn.textContent = 'Создать аккаунт';
                authSwitchText.textContent = 'Уже есть аккаунт?';
                authSwitchLink.textContent = 'Войти';
            } else {
                authModalTitle.textContent = 'Вход';
                authModalDesc.textContent = 'Войдите, чтобы продолжить.';
                authSubmitBtn.textContent = 'Войти';
                authSwitchText.textContent = 'Нет аккаунта?';
                authSwitchLink.textContent = 'Зарегистрироваться';
            }
            authError.style.display = 'none';
        }

        authModalClose?.addEventListener('click', closeAuthModal);
        authSwitchLink?.addEventListener('click', (e) => { e.preventDefault(); setAuthMode(!isRegisterMode); });
        authModal?.addEventListener('click', (e) => { if (e.target === authModal) closeAuthModal(); });

        authForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('authEmail').value;
            const password = document.getElementById('authPassword').value;
            authSubmitBtn.disabled = true;
            authSubmitBtn.textContent = 'Подождите...';
            authError.style.display = 'none';
            let errorMsg = '';

            if (isRegisterMode) {
                const currentPath = window.location.pathname;
                const dirPath = currentPath.substring(0, currentPath.lastIndexOf('/') + 1);
                const rootPath = dirPath.includes('/en/') ? dirPath.replace('en/', '') : dirPath;
                const rootUrl = window.location.origin + rootPath;
                const { error } = await supabase.auth.signUp({
                    email, password,
                    options: { emailRedirectTo: rootUrl + 'confirm.html' }
                });
                if (error) {
                    errorMsg = 'Ошибка: ' + error.message;
                } else {
                    authModalTitle.textContent = 'Письмо отправлено';
                    authModalDesc.style.display = 'none';
                    authForm.style.display = 'none';
                    authSwitchLink.parentElement.style.display = 'none';
                    const successHTML = `<div class="auth-success-state">
                        <h3>Проверьте вашу почту</h3>
                        <p>Мы отправили ссылку для подтверждения на адрес <strong>${email}</strong>.</p>
                        <button class="auth-submit-btn" id="closeSuccessBtn">Понятно</button>
                    </div>`;
                    authForm.insertAdjacentHTML('afterend', successHTML);
                    document.getElementById('closeSuccessBtn').onclick = () => {
                        closeAuthModal();
                        setTimeout(() => {
                            authForm.style.display = 'block';
                            authModalDesc.style.display = 'block';
                            authSwitchLink.parentElement.style.display = 'block';
                            document.querySelector('.auth-success-state')?.remove();
                            authSubmitBtn.disabled = false;
                            authSubmitBtn.textContent = 'Создать аккаунт';
                        }, 300);
                    };
                }
            } else {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) errorMsg = 'Ошибка: Неверный email или пароль.';
                else closeAuthModal();
            }
            if (errorMsg) {
                authError.textContent = errorMsg;
                authError.style.display = 'block';
                authSubmitBtn.disabled = false;
                authSubmitBtn.textContent = isRegisterMode ? 'Создать аккаунт' : 'Войти';
            }
        });

        document.addEventListener('click', (e) => {
            const authBtn = e.target.closest('#authBtn');
            const profileBtn = e.target.closest('#profileBtn');
            const desktopProfileBtn = e.target.closest('#desktopProfileBtn');
            if (authBtn) {
                e.preventDefault();
                if (currentUser) supabase.auth.signOut();
                else openAuthModal();
            }
            if (profileBtn || desktopProfileBtn) {
                e.preventDefault();
                if (!currentUser) openAuthModal();
                else {
                    const isEn = window.location.pathname.includes('/en/');
                    window.location.href = isEn ? '../profile.html' : 'profile.html';
                }
            }
        });

        function updateUI() {
            const authBtn = document.getElementById('authBtn');
            const desktopProfileBtn = document.getElementById('desktopProfileBtn');
            if (currentUser) {
                if (authBtn) authBtn.textContent = 'Выйти';
                if (desktopProfileBtn) desktopProfileBtn.style.visibility = 'visible';
            } else {
                if (authBtn) authBtn.textContent = 'Войти';
                if (desktopProfileBtn) desktopProfileBtn.style.visibility = 'hidden';
            }
        }

        supabase.auth.onAuthStateChange((_event, session) => {
            currentUser = session?.user || null;
            updateUI();
        });

        supabase.auth.getSession().then(({ data: { session } }) => {
            currentUser = session?.user || null;
            updateUI();
        }).catch(() => {});

        // Повторная проверка через 300мс — ловит гонку с localStorage
        setTimeout(() => {
            supabase.auth.getSession().then(({ data: { session } }) => {
                if (session?.user && !currentUser) {
                    currentUser = session.user;
                    updateUI();
                }
            }).catch(() => {});
        }, 300);

        async function loadComments() {
            const commentsList = document.getElementById('comments-list');
            if (!commentsList) return;
            const { data, error } = await supabase.from('comments').select('*').order('created_at', { ascending: false });
            if (error) { commentsList.innerHTML = '<p class="comment-empty">Ошибка загрузки.</p>'; return; }
            if (!data.length) { commentsList.innerHTML = '<p class="comment-empty">Пока нет комментариев. Будьте первым!</p>'; return; }
            commentsList.innerHTML = data.map(c => `
                <div class="comment-item">
                    <span class="comment-author">${escapeHtml(c.author_email || 'Аноним')}</span>
                    <span class="comment-date">${new Date(c.created_at).toLocaleString('ru-RU')}</span>
                    <p>${escapeHtml(c.content)}</p>
                </div>`).join('');
        }
        const commentForm = document.getElementById('comment-form');
        commentForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const content = document.getElementById('comment-text').value.trim();
            if (!content || !currentUser) return;
            const { error } = await supabase.from('comments').insert({
                content, author_email: currentUser.email, user_id: currentUser.id
            });
            if (error) alert('Ошибка: ' + error.message);
            else { document.getElementById('comment-text').value = ''; loadComments(); }
        });
        loadComments();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }
})();