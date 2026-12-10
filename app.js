// app.js — аккаунт, модальное окно входа и комментарии
(function() {
    'use strict';

    // 1. Защита, если Supabase не загрузился
    if (!window.supabase) {
        console.error('[Alter-Ego] Supabase не загрузился.');
        return;
    }

    // 2. Инициализация клиента
    const supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    let currentUser = null;
    let isRegisterMode = false;

    // ============================================================
    // АВТОМАТИЧЕСКАЯ ВСТАВКА МОДАЛЬНОГО ОКНА В HTML
    // ============================================================
    function injectAuthModal() {
        if (document.getElementById('authModal')) return; // Если уже есть — выходим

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
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    // Вызываем вставку сразу при загрузке
    injectAuthModal();

    // ============================================================
    // ЛОГИКА МОДАЛЬНОГО ОКНА
    // ============================================================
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
        if (currentUser) {
            // Если уже вошли — кнопка работает как "Выйти"
            supabase.auth.signOut();
            return;
        }
        authModal.classList.add('active');
        setAuthMode(false);
        authForm.reset();
        authError.style.display = 'none';
    }

    function closeAuthModal() {
        authModal.classList.remove('active');
    }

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

    // Обработчики кнопок окна
    authModalClose?.addEventListener('click', closeAuthModal);
    authSwitchLink?.addEventListener('click', (e) => {
        e.preventDefault();
        setAuthMode(!isRegisterMode);
    });

    // Закрытие по клику на темный фон
    authModal?.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
    });

    // Обработка отправки формы
    authForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('authEmail').value;
        const password = document.getElementById('authPassword').value;
        
        authSubmitBtn.disabled = true;
        authSubmitBtn.textContent = 'Подождите...';
        authError.style.display = 'none';

        let errorMsg = '';

        if (isRegisterMode) {
            const { error } = await supabase.auth.signUp({ email, password });
            if (error) errorMsg = 'Ошибка: ' + error.message;
            else {
                alert('Аккаунт создан! Добро пожаловать.');
                closeAuthModal();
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

    // ============================================================
    // ОТСЛЕЖИВАНИЕ КЛИКОВ ПО КНОПКАМ ВХОДА (ДЕЛЕГИРОВАНИЕ)
    // ============================================================
    // Мы ловим клик по всему документу. Если нажата кнопка #authBtn (в шапке или меню)
    // или #profileBtn (в нижней панели), мы открываем окно.
    document.addEventListener('click', (e) => {
        const authBtn = e.target.closest('#authBtn');
        const profileBtn = e.target.closest('#profileBtn');
        
        if (authBtn) {
            e.preventDefault();
            openAuthModal();
        }
        
        if (profileBtn) {
            e.preventDefault();
            if (!currentUser) {
                openAuthModal(); // Если не вошли, просим войти
            } else {
                window.location.href = 'profile.html'; // Позже создадим эту страницу
            }
        }
    });

    // ============================================================
    // СОСТОЯНИЕ ПОЛЬЗОВАТЕЛЯ (ОБНОВЛЕНИЕ ИНТЕРФЕЙСА)
    // ============================================================
    supabase.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;
        updateUI();
    });

    function updateUI() {
        const authBtn = document.getElementById('authBtn');
        
        if (currentUser) {
            if (authBtn) {
                authBtn.textContent = 'Выйти';
                authBtn.classList.add('signed-in');
            }
        } else {
            if (authBtn) {
                authBtn.textContent = 'Войти';
                authBtn.classList.remove('signed-in');
            }
        }
    }

    // Проверяем сессию при загрузке
    supabase.auth.getSession().then(({ data: { session } }) => {
        currentUser = session?.user || null;
        updateUI();
    });

    // ============================================================
    // КОММЕНТАРИИ (если они есть на странице)
    // ============================================================
    async function loadComments() {
        const commentsList = document.getElementById('comments-list');
        if (!commentsList) return;

        const { data, error } = await supabase
            .from('comments')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            commentsList.innerHTML = '<p class="comment-empty">Ошибка загрузки.</p>';
            return;
        }
        if (!data.length) {
            commentsList.innerHTML = '<p class="comment-empty">Пока нет комментариев. Будьте первым!</p>';
            return;
        }
        commentsList.innerHTML = data.map(c => `
            <div class="comment-item">
                <span class="comment-author">${c.author_email || 'Аноним'}</span>
                <span class="comment-date">${new Date(c.created_at).toLocaleString('ru-RU')}</span>
                <p>${c.content}</p>
            </div>
        `).join('');
    }

    const commentForm = document.getElementById('comment-form');
    commentForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const content = document.getElementById('comment-text').value.trim();
        if (!content || !currentUser) return;

        const { error } = await supabase.from('comments').insert({
            content,
            author_email: currentUser.email,
            user_id: currentUser.id
        });
        if (error) alert('Ошибка: ' + error.message);
        else {
            document.getElementById('comment-text').value = '';
            loadComments();
        }
    });

    loadComments();

})();