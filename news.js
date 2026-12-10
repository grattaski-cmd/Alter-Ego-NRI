// news.js — автоматическая загрузка новостей из Supabase
(function () {
    'use strict';

    // Ждём, пока загрузится страница
    document.addEventListener('DOMContentLoaded', async function () {
        const container = document.getElementById('news-container');
        if (!container) return; // если блока нет — выходим

        // Проверяем, что Supabase загрузился (из config.js)
        if (!window.supabase || !window.SUPABASE_URL) {
            container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">Не удалось загрузить новости.</p>';
            return;
        }

        // Создаём клиент (если он ещё не создан в app.js — используем свой)
        const supabaseClient = window.supabase.createClient(
            window.SUPABASE_URL,
            window.SUPABASE_ANON_KEY
        );

        // Запрашиваем 3 последние новости
        const { data, error } = await supabaseClient
            .from('news')
            .select('id, title, content, tag, created_at')
            .order('created_at', { ascending: false })
            .limit(3);

        if (error) {
            console.error(error);
            container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">Ошибка загрузки новостей.</p>';
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">Пока нет новостей.</p>';
            return;
        }

        // Формируем HTML для каждой новости
        container.innerHTML = data.map(item => {
            const date = new Date(item.created_at).toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
            const tag = item.tag || 'Новость';
            // Обрезаем текст до 120 символов для карточки (можно настроить)
            const preview = item.content.length > 120
                ? item.content.substring(0, 120) + '…'
                : item.content;

            return `
                <a href="news.html" class="news-card">
                    <div class="news-meta">
                        <span class="news-date">${date}</span>
                        <span class="news-tag">${tag}</span>
                    </div>
                    <h3>${item.title}</h3>
                    <p>${preview}</p>
                </a>
            `;
        }).join('');
    });
})();