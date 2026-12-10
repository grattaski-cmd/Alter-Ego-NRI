// ============================================================
// app.js — аккаунт и комментарии для Alter-Ego
// Зависимости: config.js (до этого файла), Supabase CDN (в <head>)
// ============================================================

// --- 1. Защита: если CDN Supabase не загрузился ---
if (!window.supabase) {
    console.error('[Alter-Ego] Supabase не загрузился. Проверьте интернет или блокировщик.');
    const statusEl = document.getElementById('auth-status');
    if (statusEl) statusEl.textContent = 'Сервис временно недоступен. Комментарии не работают.';
    // Прерываем выполнение, чтобы не было каскада ошибок в консоли
    throw new Error('Supabase library missing');
}

// --- 2. Инициализация клиента ---
const supabase = window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_ANON_KEY
);

// --- 3. Состояние ---
let currentUser = null;

// --- 4. Ссылки на DOM-элементы ---
const authStatus   = document.getElementById('auth-status');
const commentForm  = document.getElementById('comment-form');
const commentsList = document.getElementById('comments-list');
const authBtn      = document.getElementById('authBtn');
const profileBtn   = document.getElementById('profileBtn');

// --- 5. Вход / регистрация (пока через prompt) ---
async function handleAuth() {
    // Если уже вошли — это выход
    if (currentUser) {
        await supabase.auth.signOut();
        return;
    }

    const email = prompt('Email:');
    if (!email) return;

    const password = prompt('Пароль (минимум 6 символов):');
    if (!password) return;

    // Пробуем зарегистрироваться
    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
        // Если регистрация не удалась (например, email уже занят) — пробуем войти
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
            alert('Ошибка входа: ' + signInError.message);
        }
    } else {
        alert('Регистрация успешна. Проверьте почту, если подтверждение включено в Supabase.');
    }
}

// --- 6. Реакция на изменение состояния авторизации ---
supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    updateUI();
});

// --- 7. Обновление UI под состояние сессии ---
function updateUI() {
    if (!authStatus) return;

    if (currentUser) {
        authStatus.innerHTML =
            `Вы вошли как <strong>${currentUser.email}</strong>. ` +
            `<a href="#" id="logout-link">Выйти</a>`;

        if (commentForm) commentForm.style.display = 'flex';

        if (authBtn) {
            authBtn.textContent = 'Выйти';
            authBtn.classList.add('signed-in');
        }

        document.getElementById('logout-link')?.addEventListener('click', (e) => {
            e.preventDefault();
            supabase.auth.signOut();
        });
    } else {
        authStatus.innerHTML = 'Войдите, чтобы оставить комментарий.';

        if (commentForm) commentForm.style.display = 'none';

        if (authBtn) {
            authBtn.textContent = 'Войти';
            authBtn.classList.remove('signed-in');
        }
    }
}

// --- 8. Кнопки входа ---
authBtn?.addEventListener('click', handleAuth);

profileBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    if (currentUser) {
        // Позже здесь будет список персонажей пользователя
        alert('Профиль: ' + currentUser.email);
    } else {
        handleAuth();
    }
});

// --- 9. Загрузка комментариев ---
async function loadComments() {
    if (!commentsList) return;

    const { data, error } = await supabase
        .from('comments')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        commentsList.innerHTML = '<p class="comment-empty">Ошибка загрузки комментариев.</p>';
        console.error(error);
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

// --- 10. Отправка комментария ---
commentForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const content = document.getElementById('comment-text').value.trim();
    if (!content || !currentUser) return;

    const { error } = await supabase.from('comments').insert({
        content,
        author_email: currentUser.email,
        user_id: currentUser.id
    });

    if (error) {
        alert('Ошибка при отправке: ' + error.message);
    } else {
        document.getElementById('comment-text').value = '';
        loadComments();
    }
});

// --- 11. Первичная инициализация ---
loadComments();

supabase.auth.getSession().then(({ data: { session } }) => {
    currentUser = session?.user || null;
    updateUI();
});