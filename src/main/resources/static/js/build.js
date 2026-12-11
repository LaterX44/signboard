export function initBuilds(layoutManager) {
    const btnBuilds = document.getElementById('btn-builds');
    const panel = document.getElementById('builds-panel');
    const list = document.getElementById('builds-list');
    const btnCreate = document.getElementById('btn-create-build');
    const nameInput = document.getElementById('new-build-name');
    const activeInfo = document.getElementById('active-build-info');
    const btnPublishActive = document.getElementById('btn-publish-active');

    if (!btnBuilds || !panel) {
        console.warn('build.js: btn-builds или panel не найдены');
        return {};
    }

    let builds = [];
    let activeBuildId = null;

    function openPanel() { panel.style.display = 'block'; loadBuilds(); }
    function closePanel() { panel.style.display = 'none'; }

    btnBuilds.addEventListener('click', openPanel);

    panel.addEventListener('click', (e) => {
        if (e.target.id === 'btn-close-builds' || e.target.closest('#btn-close-builds')) closePanel();
    });

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

    document.addEventListener('click', (e) => {
        if (panel.style.display === 'block' &&
        !panel.contains(e.target) &&
        e.target !== btnBuilds &&
        !e.target.closest('[data-a]')) {
            closePanel();
        }
    });

    async function loadBuilds() {
        try {
            const res = await fetch('/api/builds');
            builds = await res.json();
            render();
        } catch (e) { console.error('Сборки не загрузились', e); }
    }

    function render() {
        list.innerHTML = '';
        if (!builds.length) { list.innerHTML = '<p style="color:#888">Нет сборок</p>'; return; }
        builds.forEach(b => {
            const div = document.createElement('div');
            div.style.cssText = 'padding:12px;border:1px solid #ddd;border-radius:4px;margin-bottom:8px;'
            + (b.id === activeBuildId ? 'background:#e3f2fd;border-color:#007bff;' : '');
            div.innerHTML = `
                <div style="font-weight:bold">${b.name}</div>
                <div style="font-size:12px;color:#888">${new Date(b.updatedAt).toLocaleString('ru-RU')}</div>
                <div style="margin-top:8px;display:flex;gap:4px">
                    <button data-a="save" style="padding:4px 8px;background:#28a745;color:#fff;border:none;border-radius:3px;cursor:pointer">Сохранить</button>
                    <button data-a="sel" style="padding:4px 8px;background:#007bff;color:#fff;border:none;border-radius:3px;cursor:pointer">Выбрать</button>
                    <button data-a="del" style="padding:4px 8px;background:#dc3545;color:#fff;border:none;border-radius:3px;cursor:pointer">Удалить</button>
                </div>`;
            div.querySelector('[data-a=save]').onclick = () => saveToBuild(b.id);
            div.querySelector('[data-a=sel]').onclick = () => {
                activeBuildId = b.id;
                render();
                updateActive();
                loadBuildScreens(b.id);
            };
            div.querySelector('[data-a=del]').onclick = async () => {
                if (!confirm('Удалить сборку?')) return;
                await fetch(`/api/builds/${b.id}`, { method: 'DELETE' });
                if (activeBuildId === b.id) activeBuildId = null;
                loadBuilds(); updateActive();
            };
            list.appendChild(div);
        });
    }

    async function loadBuildScreens(buildId) {
        try {
            const res = await fetch(`/api/builds/${buildId}/screens`);
            const list = await res.json();
            if (!list || !list.length) { console.error('Сборка пустая'); return; }

            const ip = window._activeDisplayIp;
            const ds = list.find(x => x.ip === ip) || list[0];
            const pages = ds.screens || [];
            if (!pages.length) { console.error('В сборке нет экранов'); return; }

            const newLayouts = pages.map((p, idx) => ({
                id: Date.now() + idx,
                name: p.name || `Экран ${idx + 1}`,
                duration: p.duration || 30,
                items: p.items || []
            }));

            layoutManager.loadBuildScreens(newLayouts);
        } catch (e) {
            console.error('Ошибка загрузки сборки:', e);
        }
    }

    if (btnCreate) {
        btnCreate.addEventListener('click', async () => {
            const name = nameInput.value.trim();
            if (!name) { console.error('Введите название'); return; }
            const fd = new FormData();
            fd.append('name', name);
            await fetch('/api/builds', { method: 'POST', body: fd });
            nameInput.value = '';
            loadBuilds();
        });
    }

    async function saveToBuild(buildId) {
        const data = layoutManager.getPublishData();
        if (!data || !data.length) { console.error('Нет экранов'); return; }
        const ip = window._activeDisplayIp || '127.0.0.1';

        const saved = localStorage.getItem('displaySettings');
        const settings = saved ? JSON.parse(saved) : { navY: 50 };
        const body = { ip, width: 1920, height: 1080, screens: data, settings: settings };
        const r = await fetch(`/api/builds/${buildId}/screens/${ip}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (r.ok) alert('Сборка сохранена');
        else console.error('Ошибка сохранения сборки');
    }

    function updateActive() {
        const b = builds.find(x => x.id === activeBuildId);
        if (activeInfo) activeInfo.innerHTML = b ? `<strong>${b.name}</strong>` : 'Не выбрана';
    }

    if (btnPublishActive) {
        btnPublishActive.addEventListener('click', async () => {
            if (!activeBuildId) { console.error('Выберите сборку'); return; }
            const r = await fetch(`/api/publish/${activeBuildId}`, { method: 'POST' });
            if (r.ok) alert('Опубликовано на дисплеи');
            else console.error('Ошибка публикации');
        });
    }

    return { loadBuilds, closePanel };
}