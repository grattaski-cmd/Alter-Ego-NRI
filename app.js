// app.js — аккаунт и комментарии
const supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

let currentUser = null;

const authStatus  = document.getElementById('auth-status');
const commentForm = document.getElementById('comment-form');
const commentsList = document.getElementById('comments-list');
const authBtn     = document.getElementById('authBtn');
const profileBtn  = document.getElementById('profileBtn');

// --- Вход / регистрация через prompt (позже заменим на модалку) ---
async function handleAuth() {
    if (currentUser) {
        await supabase.auth.signOut();
        return;
    }
    const email = prompt('Email:');
    if (!email) return;
    const password = prompt('Пароль (минимум 6 символов):');
    if (!password) return;

    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) alert('Ошибка: ' + signInError.message);
    } else {
        alert('Проверьте почту (если подтверждение включено в Supabase).');
    }
}

// --- Обновление UI под состояние сессии ---
supabase.auth.onAuthStateChange((_e, session) => {
    currentUser = session?.user || null;
    updateUI();
});

function updateUI() {
    if (!authStatus) return;
    if (currentUser) {
        authStatus.innerHTML = `Вы вошли как <strong>${currentUser.email}</strong>. <a href="#" id="logout-link">Выйти</a>`;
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

authBtn?.addEventListener('click', handleAuth);
profileBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    if (currentUser) {
        alert('Профиль: ' + currentUser.email); // здесь позже будет список персонажей
    } else {
        handleAuth();
    }
});

// --- Комментарии ---
async function loadComments() {
    if (!commentsList) return;
    const { data, error } = await supabase
        .from('comments')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        commentsList.innerHTML = '<p class="comment-empty">Ошибка загрузки.</p>';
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
        alert('Ошибка: ' + error.message);
    } else {
        document.getElementById('comment-text').value = '';
        loadComments();
    }
});

loadComments();
supabase.auth.getSession().then(({ data: { session } }) => {
    currentUser = session?.user || null;
    updateUI();
});