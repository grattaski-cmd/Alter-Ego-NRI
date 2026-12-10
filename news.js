// news.js — автоматическая загрузка и обновление новостей в реальном времени
(function () {
    'use strict';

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
                container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">Пока нет новостей.</p>';
                return;
            }

            container.innerHTML = data.map(item => {
                const date = new Date(item.created_at).toLocaleDateString('ru-RU', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                });
                const tag = item.tag || 'Новость';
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