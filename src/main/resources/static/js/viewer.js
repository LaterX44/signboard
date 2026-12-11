// Полноэкранный просмотр элемента по двойному клику
export function initViewer() {
    let overlay = null;
    let inactivityTimer = null;
    const INACTIVITY_MS = 30000; // 30 секунд

    function createOverlay() {
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.id = 'fullscreen-viewer';
        overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 9999;
            background: rgba(0,0,0,0.92);
            display: flex; align-items: center; justify-content: center;
            cursor: default;
        `;
        document.body.appendChild(overlay);
        return overlay;
    }

    function destroyOverlay() {
        if (!overlay) return;
        // Остановить видео если есть
        const video = overlay.querySelector('video');
        if (video) { video.pause(); video.src = ''; }
        overlay.remove();
        overlay = null;
        clearTimeout(inactivityTimer);
    }

    function resetInactivity(onClose) {
        clearTimeout(inactivityTimer);
        inactivityTimer = setTimeout(onClose, INACTIVITY_MS);
    }

    function showViewer(item) {
        const ov = createOverlay();
        ov.innerHTML = '';

        // Крестик закрытия
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '✕';
        closeBtn.style.cssText = `
            position: absolute; top: 20px; right: 20px;
            width: 50px; height: 50px; border-radius: 50%;
            background: rgba(255,255,255,0.2); border: none;
            color: #fff; font-size: 24px; cursor: pointer; z-index: 10000;
        `;
        ov.appendChild(closeBtn);

        const ds = item.dataset || {};
        let contentEl;

        if (item.type === 'image') {
            contentEl = document.createElement('img');
            contentEl.src = ds.src;
            contentEl.style.cssText = 'max-width: 95vw; max-height: 90vh; object-fit: contain;';
        }
        else if (item.type === 'video') {
            const wrapper = document.createElement('div');
            wrapper.style.cssText = 'position: relative; display: flex; flex-direction: column; align-items: center;';

            contentEl = document.createElement('video');
            contentEl.src = ds.src;
            contentEl.autoplay = true;
            contentEl.controls = true;
            contentEl.style.cssText = 'max-width: 95vw; max-height: 80vh;';
            wrapper.appendChild(contentEl);

            // Кнопка "Досмотреть до конца"
            const watchBtn = document.createElement('button');
            watchBtn.innerHTML = '▶ Досмотреть до конца';
            watchBtn.style.cssText = `
                margin-top: 20px; padding: 12px 24px;
                background: #006fff; color: #fff; border: none;
                border-radius: 8px; font-size: 16px; cursor: pointer;
            `;
            let watchingToEnd = false;

            watchBtn.onclick = () => {
                watchingToEnd = true;
                clearTimeout(inactivityTimer); // отключаем таймер
                watchBtn.style.display = 'none';
                contentEl.requestFullscreen?.();
            };

            contentEl.addEventListener('ended', () => {
                if (watchingToEnd) {
                    setTimeout(destroyOverlay, 1500); // закрываем через 1.5 сек после конца
                }
            });

            wrapper.appendChild(watchBtn);
            ov.appendChild(wrapper);

            // Активируем таймер только если НЕ смотрим до конца
            const startTimer = () => {
                if (!watchingToEnd) resetInactivity(destroyOverlay);
            };
            ov.addEventListener('mousemove', startTimer);
            ov.addEventListener('click', startTimer);
            ov.addEventListener('touchstart', startTimer);

            closeBtn.onclick = destroyOverlay;
            resetInactivity(destroyOverlay);
            return; // выходим, т.к. структура видео особая
        }
        else if (item.type === 'pdf') {
            const pages = JSON.parse(ds.pages || '[]');
            if (!pages.length) return;
            let currentPage = parseInt(ds.page) || 0;

            const wrapper = document.createElement('div');
            wrapper.style.cssText = 'position: relative; display: flex; align-items: center; justify-content: center; width: 95vw; height: 90vh;';

            contentEl = document.createElement('img');
            contentEl.src = pages[currentPage];
            contentEl.style.cssText = 'max-width: 100%; max-height: 100%; object-fit: contain;';
            wrapper.appendChild(contentEl);

            // Навигация PDF
            const prevBtn = document.createElement('button');
            prevBtn.innerHTML = '‹';
            prevBtn.style.cssText = 'position:absolute;left:20px;top:50%;transform:translateY(-50%);width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,0.2);border:none;color:#fff;font-size:30px;cursor:pointer;';
            const nextBtn = document.createElement('button');
            nextBtn.innerHTML = '›';
            nextBtn.style.cssText = 'position:absolute;right:20px;top:50%;transform:translateY(-50%);width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,0.2);border:none;color:#fff;font-size:30px;cursor:pointer;';
            const counter = document.createElement('div');
            counter.style.cssText = 'position:absolute;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.6);color:#fff;padding:8px 16px;border-radius:20px;font-size:16px;';

            wrapper.appendChild(prevBtn);
            wrapper.appendChild(nextBtn);
            wrapper.appendChild(counter);

            const upd = () => {
                contentEl.src = pages[currentPage];
                counter.innerText = `${currentPage + 1} / ${pages.length}`;
                prevBtn.style.display = currentPage === 0 ? 'none' : 'block';
                nextBtn.style.display = currentPage === pages.length - 1 ? 'none' : 'block';
            };
            prevBtn.onclick = (e) => { e.stopPropagation(); if (currentPage > 0) { currentPage--; upd(); resetInactivity(destroyOverlay); } };
            nextBtn.onclick = (e) => { e.stopPropagation(); if (currentPage < pages.length - 1) { currentPage++; upd(); resetInactivity(destroyOverlay); } };

            ov.appendChild(wrapper);
            upd();
        }
        else if (item.type === 'note') {
            contentEl = document.createElement('div');
            contentEl.style.cssText = 'max-width: 80vw; max-height: 80vh; padding: 40px; background: #FFF9C4; color: #333; font-size: 32px; border-radius: 12px; overflow: auto;';
            contentEl.innerText = item.content || '';
        }
        else if (item.type === 'slideshow') {
            const slides = JSON.parse(ds.slides || '[]');
            if (!slides.length) return;
            contentEl = document.createElement('img');
            let i = 0;
            contentEl.src = slides[0].src;
            contentEl.style.cssText = 'max-width: 95vw; max-height: 90vh; object-fit: contain;';
            const dur = (parseInt(ds.duration) || 5) * 1000;
            setInterval(() => { i = (i + 1) % slides.length; contentEl.src = slides[i].src; }, dur);
        }

        if (contentEl) ov.appendChild(contentEl);

        // Закрытие
        closeBtn.onclick = destroyOverlay;
        ov.addEventListener('click', (e) => { if (e.target === ov) destroyOverlay(); });
        document.addEventListener('keydown', function onEsc(e) {
            if (e.key === 'Escape') { destroyOverlay(); document.removeEventListener('keydown', onEsc); }
        });

    // Таймер бездействия
    const reset = () => resetInactivity(destroyOverlay);
    ov.addEventListener('mousemove', reset);
    ov.addEventListener('click', reset);
    ov.addEventListener('touchstart', reset);
    resetInactivity(destroyOverlay);
}

// Навешиваем dblclick на все элементы дисплея
function attachToDisplay() {
    const container = document.getElementById('display-container');
    if (!container) return;

    container.addEventListener('dblclick', (e) => {
        const itemEl = e.target.closest('.display-item');
        if (!itemEl) return;
        e.preventDefault();

        // Собираем данные элемента как в renderScreen
        const style = itemEl.getAttribute('style') || '';
        const typeMatch = style.match(/--type:\s*([^;]+)/);
        const type = typeMatch ? typeMatch[1] : itemEl.dataset.type;

        // Получаем dataset
        const ds = {};
        for (const k of Object.keys(itemEl.dataset)) ds[k] = itemEl.dataset[k];

        // Находим исходный item из screens
        const item = findItemByDataset(ds);
        if (item) showViewer(item);
    });
}

function findItemByDataset(ds) {
    if (!window._screens) return null;
    for (const screen of window._screens) {
        for (const item of (screen.items || [])) {
            if (item.dataset && item.dataset.src === ds.src) return item;
        }
    }
    return null;
}

// Экспорт для вызова из display.js
window._showViewer = showViewer;
window._attachViewer = attachToDisplay;

return { showViewer, attachToDisplay };
}