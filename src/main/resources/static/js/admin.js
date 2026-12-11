import { uploadFileToServer } from './api.js';
import { createNoteOnCanvas } from './note.js';
import { createHeaderOnCanvas } from './header-canvas.js';
import { createItemOnCanvas, createSlideshowOnCanvas, bringToFront } from './canvas.js';
import { uploadPdfToServer, createPdfOnCanvas } from './pdf-canvas.js';
import { initProperties } from './properties.js';
import { initLayoutManager } from './layout-manager.js';
import { initTemplates } from './templates.js';
import { initBuilds } from './build.js';

document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById('canvas');
    const fileInput = document.getElementById('file-input');
    const pdfFileInput = document.getElementById('pdf-file-input');
    const displaysList = document.getElementById('displays-list');
    let activeDisplayIp = null;
    let layoutManager = null;
    let props = null;

    // ===== СЛОЙ СЕТКИ (нужен всегда, даже если редактор не поднялся) =====
    function ensureGridLayer() {
        if (!canvas || canvas.querySelector('.canvas-grid')) return;
        const grid = document.createElement('div');
        grid.className = 'canvas-grid';
        const bg = canvas.querySelector('.canvas-bg');
        if (bg) bg.after(grid);
        else canvas.insertBefore(grid, canvas.firstChild);
    }

    // ===== ДИСПЛЕИ (инициализируются ПЕРВЫМИ, независимо от редактора) =====
    async function selectDisplay(ip, width, height) {
        activeDisplayIp = ip;
        window._activeDisplayIp = ip;
        const kiosk = document.querySelector('.kiosk-container');
        if (kiosk) kiosk.style.aspectRatio = `${width} / ${height}`;
        try {
            const res = await fetch(`/api/layout/${ip}`);
            if (!res.ok) return;
            const text = await res.text();
            if (!text || text === '[]' || text === 'null') return;
            const data = JSON.parse(text);

            let screensArr;
            if (Array.isArray(data)) {
                screensArr = (data[0] && data[0].items) ? data : [{ name: 'Экран', items: data }];
            } else {
                screensArr = data.screens || [];
            }

            const newLayouts = screensArr.map((p, idx) => ({
                id: Date.now() + idx,
                name: p.name || `Экран ${idx + 1}`,
                duration: p.duration || 30,
                items: p.items || []
            }));

            if (newLayouts.length && layoutManager && layoutManager.loadBuildScreens) {
                layoutManager.loadBuildScreens(newLayouts);
            }
        } catch (e) { console.error('Ошибка загрузки макета дисплея:', e); }
        updateDisplaysList();
    }

    async function updateDisplaysList() {
        try {
            const res = await fetch('/api/displays');
            if (!res.ok) return;
            const data = await res.json();
            const displays = Array.isArray(data) ? data : [];
            if (!displaysList) return;
            displaysList.innerHTML = '';
            if (displays.length === 0) {
                displaysList.innerHTML = '<p style="font-size:12px;color:#888;">Нет подключенных экранов</p>';
                return;
            }
            displays.forEach(d => {
                const isOnline = d.lastPing > 0;
                const div = document.createElement('div');
                div.className = `display-item ${activeDisplayIp === d.ip ? 'active' : ''}`;
                div.innerHTML = `
                    <div style="display:flex;align-items:center;">
                        <span class="status-dot ${isOnline ? 'online' : 'offline'}"></span>
                        <span style="font-size:12px;font-weight:bold;">${d.ip}</span>
                    </div>
                    <span style="font-size:11px;color:#888;">${d.width}x${d.height}</span>
                `;
                if (isOnline) {
                    div.onclick = () => selectDisplay(d.ip, d.width, d.height);
                } else {
                    div.style.opacity = '0.5';
                }
                displaysList.appendChild(div);
            });
        } catch (e) {
            console.error('Ошибка получения дисплеев:', e);
        }
    }

    setInterval(updateDisplaysList, 3000);
    updateDisplaysList();

    // ===== ЧАСЫ ШАПКИ АДМИНКИ =====
    function updateClock() {
        const dateEl = document.getElementById('header-date');
        const timeEl = document.getElementById('header-time');
        if (!dateEl || !timeEl) return;
        const now = new Date();
        dateEl.innerText = now.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
        timeEl.innerText = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    setInterval(updateClock, 1000);
    updateClock();

    // ===== DRAG КНОПОК ‹ › ПО ОСИ Y =====
    function setupNavDrag() {
        const btnPrev = document.getElementById('btn-prev-layout');
        const btnNext = document.getElementById('btn-next-layout');
        const kiosk = document.querySelector('.kiosk-container');
        if (!btnPrev || !btnNext || !kiosk) return;

        if (kiosk.style.position !== 'relative') kiosk.style.position = 'relative';
        kiosk.appendChild(btnPrev);
        kiosk.appendChild(btnNext);

        const s = JSON.parse(localStorage.getItem('displaySettings') || '{}');
        let navY = s.navY || 50;

        function apply() {
            [btnPrev, btnNext].forEach(btn => {
                btn.style.position = 'absolute';
                btn.style.top = navY + '%';
                btn.style.transform = 'translateY(-50%)';
                btn.style.left = btn === btnPrev ? '10px' : 'auto';
                btn.style.right = btn === btnNext ? '10px' : 'auto';
                btn.style.zIndex = '1000';
                btn.style.cursor = 'ns-resize';
                btn.style.touchAction = 'none';
            });
        }
        apply();

        function persist() {
            const cur = JSON.parse(localStorage.getItem('displaySettings') || '{}');
            cur.navY = navY;
            localStorage.setItem('displaySettings', JSON.stringify(cur));
        }

        function makeDrag(btn) {
            btn.style.cursor = 'ns-resize';
            let clickBlocked = false;

            btn.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
                const rect = kiosk.getBoundingClientRect();
                const startY = e.clientY;
                const startTop = navY;
                let moved = false;
                clickBlocked = false;

                const onMove = (me) => {
                    const dy = me.clientY - startY;
                    if (Math.abs(dy) > 3) moved = true;
                    let newTop = startTop + (dy / rect.height) * 100;
                    newTop = Math.max(5, Math.min(95, newTop));
                    navY = newTop;
                    apply();
                };
                const onUp = () => {
                    document.removeEventListener('pointermove', onMove);
                    document.removeEventListener('pointerup', onUp);
                    document.removeEventListener('pointercancel', onUp);
                    if (moved) {
                        persist();
                        clickBlocked = true;
                    }
                };
                document.addEventListener('pointermove', onMove);
                document.addEventListener('pointerup', onUp);
                document.addEventListener('pointercancel', onUp);
            });

            btn.addEventListener('click', (e) => {
                if (clickBlocked) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    clickBlocked = false;
                }
            }, true);
        }
        makeDrag(btnPrev);
        makeDrag(btnNext);
    }
    setupNavDrag();

    // ===== ФОН ЭКРАНА (тот же метод, что у обычной фотки: dataset.src = относительный путь) =====
    function getBgLayer() {
        let l = canvas.querySelector('.canvas-bg');
        if (!l) {
            l = document.createElement('div');
            l.className = 'canvas-bg';
            l.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none;';
            canvas.insertBefore(l, canvas.firstChild);
        }
        return l;
    }

    function applyBgLayer(l) {
        const src = l.dataset.src || '';
        const color = l.dataset.bgColor || '';
        if (src) {
            l.style.backgroundImage = 'url("' + src + '")';
            l.style.backgroundSize = 'cover';
            l.style.backgroundPosition = 'center';
            l.style.backgroundRepeat = 'no-repeat';
            l.style.backgroundColor = color || 'transparent';
        } else if (color) {
            l.style.backgroundImage = 'none';
            l.style.backgroundColor = color;
        } else {
            l.style.backgroundImage = 'none';
            l.style.backgroundColor = 'transparent';
        }
    }

    function saveLayout() {
        if (layoutManager) layoutManager.saveCurrentLayout();
    }

    const btnBgImg = document.getElementById('btn-bg-img');
    const bgImgInput = document.getElementById('bg-img-input');
    const btnBgColor = document.getElementById('btn-bg-color');
    const bgColorInput = document.getElementById('bg-color-input');
    const btnBgNone = document.getElementById('btn-bg-none');

    if (btnBgImg) btnBgImg.onclick = () => bgImgInput.click();
    if (bgImgInput) bgImgInput.onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        showUploadProgress();
        try {
            const p = await uploadFileToServer(f);
            const l = getBgLayer();
            l.dataset.src = p;
            l.dataset.bgColor = '';
            applyBgLayer(l);
            saveLayout();
        } catch (err) { console.error('Ошибка загрузки фона', err); }
        finally { bgImgInput.value = ''; hideUploadProgress(); }
    };
    if (btnBgColor) btnBgColor.onclick = () => bgColorInput.click();
    if (bgColorInput) bgColorInput.onchange = () => {
        const l = getBgLayer();
        l.dataset.src = '';
        l.dataset.bgColor = bgColorInput.value;
        applyBgLayer(l);
        saveLayout();
    };
    if (btnBgNone) btnBgNone.onclick = () => {
        const l = canvas.querySelector('.canvas-bg');
        if (l) { l.dataset.src = ''; l.dataset.bgColor = ''; applyBgLayer(l); }
        saveLayout();
    };

    function showUploadProgress() {
        const overlay = document.getElementById('upload-overlay');
        if (overlay) overlay.style.display = 'flex';
    }

    function hideUploadProgress() {
        const overlay = document.getElementById('upload-overlay');
        if (overlay) overlay.style.display = 'none';
    }

    // ===== ИНИЦИАЛИЗАЦИЯ РЕДАКТОРА (изолирована: падение не ломает дисплеи/фон) =====
    try {
        props = initProperties(canvas);
        layoutManager = initLayoutManager(canvas, () => {
            if (props) props.reset();
            ensureGridLayer();
            const bgInput = document.getElementById('bg-color-input');
            const bgLayer = canvas.querySelector('.canvas-bg');
            if (bgInput) bgInput.value = (bgLayer && bgLayer.dataset.bgColor) || '#ffffff';
        });
        initTemplates(canvas, layoutManager);
        initBuilds(layoutManager);
        window._layoutManager = layoutManager;
    } catch (e) {
        console.error('Ошибка инициализации редактора:', e);
    }
    ensureGridLayer();

    // ===== МЕДИА =====
    const btnAddMedia = document.getElementById('btn-add-media');
    if (btnAddMedia) {
        btnAddMedia.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            showUploadProgress();
            try {
                const path = await uploadFileToServer(file);
                createItemOnCanvas(canvas, path, file.type);
                saveLayout();
            } catch (err) { console.error("Ошибка загрузки", err); }
            finally { fileInput.value = ''; hideUploadProgress(); }
        });
    }

    // ===== PDF =====
    const btnAddPdf = document.getElementById('btn-add-pdf');
    if (btnAddPdf) {
        btnAddPdf.addEventListener('click', () => pdfFileInput.click());
        pdfFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            showUploadProgress();
            try {
                const pages = await uploadPdfToServer(file);
                if (!pages.length) { console.error('PDF пустой'); return; }
                const probe = new Image();
                probe.src = pages[0];
                await new Promise(r => probe.onload = r);
                const ar = probe.naturalWidth / probe.naturalHeight;
                const item = createPdfOnCanvas(canvas, pages, ar);
                bringToFront(canvas, item);
                saveLayout();
            } catch (err) { console.error('Ошибка загрузки PDF', err); }
            finally { pdfFileInput.value = ''; hideUploadProgress(); }
        });
    }

    // ===== СЛАЙДШОУ / ЗАМЕТКА / ШАПКА =====
    const btnAddSlideshow = document.getElementById('btn-add-slideshow');
    if (btnAddSlideshow) btnAddSlideshow.addEventListener('click', () => {
        createSlideshowOnCanvas(canvas); saveLayout();
    });

    const btnAddNote = document.getElementById('btn-add-note');
    if (btnAddNote) btnAddNote.addEventListener('click', () => {
        createNoteOnCanvas(canvas); saveLayout();
    });

    const btnAddHeader = document.getElementById('btn-add-header');
    if (btnAddHeader) btnAddHeader.addEventListener('click', () => {
        const activeSpan = document.querySelector('.layout-item-btn.active span');
        const activeName = activeSpan ? activeSpan.innerText : 'Название компании';
        createHeaderOnCanvas(canvas, activeName);
        if (layoutManager) layoutManager.syncHeaderTitle();
        saveLayout();
    });
});