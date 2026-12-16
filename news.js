window.__newsJsLoaded = true;

// news.js — автоматическая загрузка и обновление новостей в реальном времени
(function () {
    'use strict';

    // Безопасный вывод текста (см. пояснение в app.js)
    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    document.addEventListener('DOMContentLoaded', async function () {
        const container = document.getElementById('news-container');
        if (!container) return;

        if (!window.supabase || !window.SUPABASE_URL) {
            container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">Не удалось загрузить новости.</p>';
            return;
        }

        const supabaseClient = window.supabase.createClient(
            window.SUPABASE_URL,
            window.SUPABASE_ANON_KEY
        );

        // Из папки en/ ссылка ведёт на страницу новостей уровнем выше
        const newsPageUrl = window.location.pathname.includes('/en/') ? '../news.html' : 'news.html';

        // --- 1. ФУНКЦИЯ ЗАГРУЗКИ НОВОСТЕЙ ---
        async function loadNews() {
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
    container.innerHTML = `
        <div class="news-empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"></path>
            </svg>
            <p>Архивы пока пусты. Как только появятся новые записи, они сразу отобразятся здесь.</p>
        </div>
    `;
    return;
}

            container.innerHTML = data.map(item => {
                const date = new Date(item.created_at).toLocaleDateString('ru-RU', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                });
                const tag = escapeHtml(item.tag || 'Новость');
                const rawContent = item.content || '';
                const preview = escapeHtml(rawContent.length > 120
                    ? rawContent.substring(0, 120) + '…'
                    : rawContent);

                return `
                    <a href="${newsPageUrl}" class="news-card">
                        <div class="news-meta">
                            <span class="news-date">${date}</span>
                            <span class="news-tag">${tag}</span>
                        </div>
                        <h3>${escapeHtml(item.title)}</h3>
                        <p>${preview}</p>
                    </a>
                `;
            }).join('');
        }

        // --- 2. ПЕРВИЧНАЯ ЗАГРУЗКА ---
        loadNews();

        // --- 3. МАГИЯ: СЛУШАЕМ БАЗУ ДАННЫХ ---
        supabaseClient
            .channel('news-updates')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'news' },
                (payload) => {
                    console.log('Появилась новая новость!', payload);
                    loadNews(); // Просто вызываем функцию загрузки еще раз
                }
            )
            .subscribe();
    });
})();