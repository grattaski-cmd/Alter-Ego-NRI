window.__appJsLoaded = true;

// app.js — аккаунт, модальное окно входа, регистрация и комментарии
(function() {
    'use strict';

    if (!window.supabase) return;

    const supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    let currentUser = null;
    let isRegisterMode = false;

    // ============================================================
    // ОПРЕДЕЛЯЕМ БАЗОВЫЙ ПУТЬ (чтобы работало и в корне, и в папке /en/)
    // ============================================================
    let currentPath = window.location.pathname;
    let dirPath = currentPath.substring(0, currentPath.lastIndexOf('/') + 1);
    // Если мы в папке en, возвращаемся на уровень выше, чтобы найти confirm.html и profile.html
    let rootPath = dirPath.includes('/en/') ? dirPath.replace('en/', '') : dirPath;
    let rootUrl = window.location.origin + rootPath;

    // ============================================================
    // АВТОМАТИЧЕСКАЯ ВСТАВКА МОДАЛЬНОГО ОКНА
    // ============================================================
    function injectAuthModal() {
        if (document.getElementById('authModal')) return;

        const modalHTML = `
            <div class="auth-modal" id="authModal">
                <div class="auth-modal-content">
                    <button class="auth-modal-close" id="authModalClose">&times;</button>
                    
                    <h2 class="auth-modal-title" id="authModalTitle">Вход в систему</h2>
                    <p class="auth-modal-desc" id="authModalDesc">Войдите, чтобы создавать персонажей.</p>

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
        if (currentUser) {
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

    authModalClose?.addEventListener('click', closeAuthModal);
    authSwitchLink?.addEventListener('click', (e) => {
        e.preventDefault();
        setAuthMode(!isRegisterMode);
    });
    authModal?.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
    });

    // ============================================================
    // ОТПРАВКА ФОРМЫ (ВХОД / РЕГИСТРАЦИЯ)
    // ============================================================
    authForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('authEmail').value;
        const password = document.getElementById('authPassword').value;
        
        authSubmitBtn.disabled = true;
        authSubmitBtn.textContent = 'Подождите...';
        authError.style.display = 'none';

        let errorMsg = '';

        if (isRegisterMode) {
            const { error } = await supabase.auth.signUp({ 
                email, 
                password,
                options: {
                    // Ссылка для подтверждения теперь всегда ведет в корень сайта
                    emailRedirectTo: rootUrl + 'confirm.html'
                }
            });
            
            if (error) {
                errorMsg = 'Ошибка: ' + error.message;
            } else {
                authModalTitle.textContent = 'Письмо отправлено';
                authModalDesc.style.display = 'none';
                authForm.style.display = 'none';
                authSwitchLink.parentElement.style.display = 'none';
                
                const successHTML = `
                    <div class="auth-success-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke-width="1.5">
                            <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"></path>
                        </svg>
                        <h3>Проверьте вашу почту</h3>
                        <p>Мы отправили ссылку для подтверждения на адрес <strong>${email}</strong>. Перейдите по ней, чтобы активировать аккаунт.</p>
                        <button class="auth-submit-btn" id="closeSuccessBtn">Понятно</button>
                    </div>
                `;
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

    // ============================================================
// ОТСЛЕЖИВАНИЕ КЛИКОВ ПО КНОПКАМ
// ============================================================
document.addEventListener('click', (e) => {
    const authBtn = e.target.closest('#authBtn');
    const profileBtn = e.target.closest('#profileBtn');
    
    if (authBtn) {
        e.preventDefault();
        if (currentUser) {
            supabase.auth.signOut(); // Если вошли — выходим
        } else {
            openAuthModal(); // Если нет — открываем окно входа
        }
    }
    
    if (profileBtn) {
        e.preventDefault();
        if (!currentUser) {
            openAuthModal();
        } else {
            window.location.href = 'profile.html';
        }
    }
});
    // ============================================================
    // СОСТОЯНИЕ ПОЛЬЗОВАТЕЛЯ
    // ============================================================
    supabase.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;
        updateUI();
    });

    function updateUI() {
    const authBtn = document.getElementById('authBtn');
    const desktopProfileBtn = document.getElementById('desktopProfileBtn');
    const nav = document.getElementById('mainNav');

    if (currentUser) {
        if (authBtn) {
            authBtn.textContent = 'Выйти';
            authBtn.classList.add('signed-in');
        }
        // На ПК показываем ссылку на профиль
        if (desktopProfileBtn) {
            desktopProfileBtn.style.display = 'inline-block';
        }
    } else {
        if (authBtn) {
            authBtn.textContent = 'Войти';
            authBtn.classList.remove('signed-in');
        }
        // На ПК скрываем ссылку на профиль, если не вошли
        if (desktopProfileBtn) {
            desktopProfileBtn.style.display = 'none';
        }
    }
}