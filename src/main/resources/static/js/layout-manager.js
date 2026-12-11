import { makeDraggableAndResizable } from './canvas.js';

export function initLayoutManager(canvas, onLayoutChange) {
    let savedData = localStorage.getItem('signboard_layouts');
    let layouts = savedData ? JSON.parse(savedData) : [{ id: 1, name: 'Экран 1', duration: 30, items: [] }];
    if (!Array.isArray(layouts) || !layouts.length) layouts = [{ id: 1, name: 'Экран 1', duration: 30, items: [] }];
    let activeLayoutId = layouts[0].id;

    const listContainer = document.getElementById('layout-list');
    const btnAddLayout = document.getElementById('btn-add-layout');
    const btnPrev = document.getElementById('btn-prev-layout');
    const btnNext = document.getElementById('btn-next-layout');
    const pageCounter = document.getElementById('page-counter');

    // --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---

    function syncHeaderTitle() {
        const layout = layouts.find(l => l.id === activeLayoutId);
        if (!layout) return;
        const headerTitle = canvas.querySelector('.header-title-canvas');
        if (headerTitle) headerTitle.innerText = layout.name;
    }

    function rgbToHex(rgb) {
        const m = String(rgb).match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return '';
        const h = n => (+n).toString(16).padStart(2, '0');
        return '#' + h(m[1]) + h(m[2]) + h(m[3]);
    }

    // Фон как обычная фотка: относительный путь в dataset.src; старые абсолютные url мигрируются
    function readBg(ds, st) {
        ds = ds || {}; st = st || '';
        let src = ds.src || '';
        let color = ds.bgColor || '';
        if (!src) {
            const m = st.match(/background-image:\s*url\(["']?([^"')]+)["']?\)/);
            if (m) {
                const p = m[1].replace(/^https?:\/\/[^\/]+/, '');
                if (p.indexOf('/uploads/') === 0 || p.indexOf('/data/uploads/') === 0) src = p;
            }
        }
        if (!color) {
            const m = st.match(/background-color:\s*([^;]+)/);
            if (m) {
                const c = m[1].trim();
                if (c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') color = rgbToHex(c) || c;
            }
        }
        return { src, color };
    }

    function bgCss(b) {
        if (b.src) {
            return 'background-image:url("' + b.src + '");background-size:cover;background-position:center;background-repeat:no-repeat;background-color:' + (b.color || 'transparent') + ';';
        }
        if (b.color) return 'background-color:' + b.color + ';background-image:none;';
        return 'background:none;';
    }

    function saveCurrentLayout() {
        const current = layouts.find(l => l.id === activeLayoutId);
        if (!current) return;
        const cw = canvas.clientWidth || 1;
        const ch = canvas.clientHeight || 1;

        function toPct(val, total) {
            if (val == null || val === '') return 0;
            const s = String(val);
            if (s.includes('%')) return parseFloat(s);
            return parseFloat(s) / total * 100;
        }

        const items = [];

        const bgLayer = canvas.querySelector('.canvas-bg');
        let bgStyle = 'background:none;';
        const bgDataset = { src: '', bgColor: '' };
        if (bgLayer) {
            const b = readBg(bgLayer.dataset, bgLayer.getAttribute('style'));
            bgDataset.src = b.src;
            bgDataset.bgColor = b.color;
            bgStyle = bgCss(b);
        }
        items.push({ type: 'background', style: bgStyle, dataset: bgDataset, content: '' });

        const els = Array.from(canvas.querySelectorAll('.canvas-item'))
            .sort((a, b) => (parseInt(a.style.zIndex) || 0) - (parseInt(b.style.zIndex) || 0));

        els.forEach((el, i) => {
            let content = '';

            if (el.dataset.type === 'note') {
                const t = el.querySelector('.note-text');
                content = t ? t.innerText : '';
            }

            if (el.dataset.type === 'header') {
                content = current.name || 'Название компании';
            }

            const x = toPct(el.style.left, cw);
            const y = toPct(el.style.top, ch);
            const w = toPct(el.style.width || el.offsetWidth, cw);
            const h = toPct(el.style.height || el.offsetHeight, ch);
            const z = parseInt(el.style.zIndex) || (i + 1);

            const cleaned = (el.getAttribute('style') || '')
                .replace(/(?:^|;)\s*(left|top|width|height|z-index)\s*:[^;]+/gi, '')
                .replace(/;;+/g, ';').trim();

            const style = `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;width:${w.toFixed(2)}%;` +
            `height:${h.toFixed(2)}%;z-index:${z};${cleaned}`;

            items.push({ type: el.dataset.type, style, dataset: { ...el.dataset }, content });
        });

        current.items = items;
        saveToLocalStorage();
    }

    function saveToLocalStorage() {
        localStorage.setItem('signboard_layouts', JSON.stringify(layouts));
    }

    // --- МЕТОДЫ ДЛЯ СЕРВЕРА ---

    function getCurrentLayout() {
        const current = layouts.find(l => l.id === activeLayoutId);
        return current ? (current.items || []) : [];
    }

    function loadFromServer(items) {
        clearCanvas();
        if (!items || !Array.isArray(items) || items.length === 0) { if (onLayoutChange) onLayoutChange(); return; }
        const sorted = [...items].sort((a, b) => {
            if (a.type === 'background') return -1;
            if (b.type === 'background') return 1;
            const za = parseInt((a.style || '').match(/z-index:\s*(\d+)/)?.[1] || 0);
            const zb = parseInt((b.style || '').match(/z-index:\s*(\d+)/)?.[1] || 0);
            return za - zb;
        });
        sorted.forEach(data => {
            if (data.type === 'header') createHeaderElement(data);
            else createCanvasElement(data);
        });
        if (onLayoutChange) onLayoutChange();
    }

    function clearCanvas() {
        canvas.querySelectorAll('.header-item').forEach(h => {
            if (h._clockInterval) clearInterval(h._clockInterval);
        });
        canvas.querySelectorAll('.slideshow-item').forEach(s => {
            if (s._slideInterval) clearInterval(s._slideInterval);
        });
        canvas.innerHTML = '';
    }

    // --- ШАПКА (не перетаскивается, scale шрифтов, время без задержки) ---
    function createHeaderElement(headerData) {
        const el = document.createElement('div');
        el.className = 'canvas-item header-item';
        el.dataset.type = 'header';
        Object.keys(headerData.dataset || {}).forEach(k => el.dataset[k] = headerData.dataset[k]);

        el.style.width = '100%';
        el.style.height = '10%';
        el.style.left = '0';
        el.style.top = '0';
        el.style.backgroundColor = '#ffffff';
        el.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'space-between';
        el.style.padding = '0 2%';
        el.style.boxSizing = 'border-box';
        el.style.zIndex = '100';

        const headerTitle = layouts.find(l => l.id === activeLayoutId)?.name || 'Название компании';
        const scale = (canvas.clientHeight || 1080) / 1080;
        const titleSizePx = Math.max(14, (parseFloat(el.dataset.titleSize) || 20) * scale);
        const clockSizePx = Math.max(10, (parseFloat(el.dataset.clockSize) || 14) * scale);

        el.innerHTML = `
            <img src="/img/nornickel-full.png" style="height:50%;width:auto;pointer-events:none;">
            <div class="header-title-canvas" contenteditable="false" style="font-size:${titleSizePx}px;font-weight:bold;color:#333;outline:none;text-align:center;flex:1;margin:0 2%;pointer-events:none;user-select:none;">${headerTitle}</div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:center;line-height:1.2;">
                <div class="header-date" style="font-size:${clockSizePx * 0.8}px;color:#888;font-variant-numeric:tabular-nums;"></div>
                <div class="header-time" style="font-size:${clockSizePx}px;color:#333;font-weight:bold;font-variant-numeric:tabular-nums;"></div>
            </div>
        `;

        const dateEl = el.querySelector('.header-date');
        const timeEl = el.querySelector('.header-time');
        const tick = () => {
            const now = new Date();
            dateEl.innerText = now.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
            timeEl.innerText = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        };

        canvas.appendChild(el);
        tick();
        el._clockInterval = setInterval(tick, 1000);

        el.addEventListener('mousedown', () => {
            document.querySelectorAll('.canvas-item').forEach(i => i.classList.remove('selected'));
            el.classList.add('selected');
        });
    }

    // --- ОБЫЧНЫЕ ЭЛЕМЕНТЫ ---
    function createCanvasElement(data) {
        if (!data || !data.type) return;

        if (data.type === 'background') {
            const bg = document.createElement('div');
            bg.className = 'canvas-bg';
            const b = readBg(data.dataset, data.style);
            bg.dataset.src = b.src;
            bg.dataset.bgColor = b.color;
            bg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none;' + bgCss(b);
            canvas.appendChild(bg);
            return;
        }

        const el = document.createElement('div');
        el.className = 'canvas-item';
        el.setAttribute('style', data.style || '');
        el.dataset.type = data.type;
        Object.keys(data.dataset || {}).forEach(k => el.dataset[k] = data.dataset[k]);

        // Защита от наложения на шапку (пока координаты в процентах)
        const header = canvas.querySelector('.header-item');
        if (header && el.style.top && el.style.top.includes('%') && parseFloat(el.style.top) < 12) {
            el.style.top = '12%';
        }

        // Проценты -> пиксели для корректного drag после загрузки
        const cw = canvas.clientWidth || 1;
        const ch = canvas.clientHeight || 1;
        const st = el.style;
        if (st.left && st.left.includes('%')) st.left = (parseFloat(st.left) / 100 * cw) + 'px';
        if (st.top && st.top.includes('%')) st.top = (parseFloat(st.top) / 100 * ch) + 'px';
        if (st.width && st.width.includes('%')) st.width = (parseFloat(st.width) / 100 * cw) + 'px';
        if (st.height && st.height.includes('%')) st.height = (parseFloat(st.height) / 100 * ch) + 'px';

        const inner = document.createElement('div');
        inner.className = 'item-inner';

        if (data.type === 'image' || data.type === 'video') {
            const media = document.createElement(data.type === 'image' ? 'img' : 'video');
            media.src = el.dataset.src || '';
            if (data.type === 'video') {
                media.autoplay = true;
                media.loop = true;
                media.muted = true;
            }
            media.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block;pointer-events:none;';
            inner.appendChild(media);
            el.appendChild(inner);
        }
        else if (data.type === 'pdf') {
            let pages = [];
            try { pages = JSON.parse(el.dataset.pages || "[]"); } catch (e) { pages = []; }
            let currentPage = parseInt(el.dataset.page) || 0;
            if (currentPage >= pages.length) currentPage = 0;

            const img = document.createElement('img');
            img.src = pages[currentPage] || '';
            img.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;background:#000;';
            inner.appendChild(img);

            const btnPrev = document.createElement('button');
            btnPrev.className = 'pdf-nav pdf-prev';
            btnPrev.innerHTML = '‹';
            btnPrev.style.cssText = 'position:absolute;left:1%;top:50%;transform:translateY(-50%);z-index:5;width:8%;height:auto;aspect-ratio:1;border-radius:50%;border:none;background:rgba(0,0,0,.5);color:#fff;font-size:2.5vh;cursor:pointer;';

            const btnNext = document.createElement('button');
            btnNext.className = 'pdf-nav pdf-next';
            btnNext.innerHTML = '›';
            btnNext.style.cssText = 'position:absolute;right:1%;top:50%;transform:translateY(-50%);z-index:5;width:8%;height:auto;aspect-ratio:1;border-radius:50%;border:none;background:rgba(0,0,0,.5);color:#fff;font-size:2.5vh;cursor:pointer;';

            const counter = document.createElement('div');
            counter.className = 'pdf-counter';
            counter.style.cssText = 'position:absolute;right:2%;bottom:2%;z-index:5;color:#fff;font-size:1.5vh;background:rgba(0,0,0,.5);padding:0.3vh 1vh;border-radius:1vh;pointer-events:none;';

            inner.appendChild(btnPrev);
            inner.appendChild(btnNext);
            inner.appendChild(counter);
            el.appendChild(inner);

            const updateView = () => {
                img.src = pages[currentPage] || '';
                counter.innerText = `${currentPage + 1} / ${pages.length}`;
                btnPrev.style.display = currentPage === 0 ? 'none' : 'block';
                btnNext.style.display = currentPage === pages.length - 1 ? 'none' : 'block';
            };

            const go = (delta) => {
                currentPage = Math.max(0, Math.min(pages.length - 1, currentPage + delta));
                el.dataset.page = currentPage;
                updateView();
                saveToLocalStorage();
            };

            btnPrev.onclick = (e) => { e.stopPropagation(); go(-1); };
            btnNext.onclick = (e) => { e.stopPropagation(); go(1); };

            let swStartX = null;
            inner.addEventListener('touchstart', (e) => { swStartX = e.touches[0].clientX; }, { passive: true });
            inner.addEventListener('touchend', (e) => {
                if (swStartX == null) return;
                const dx = e.changedTouches[0].clientX - swStartX;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                swStartX = null;
            });

            updateView();
        }
        else if (data.type === 'note') {
            el.style.padding = '2%';
            el.style.boxSizing = 'border-box';
            const scale = (canvas.clientHeight || 1080) / 1080;
            const rawFs = String(el.dataset.fontSize || '');
            const nFs = parseFloat(rawFs);
            const baseFs = (rawFs && !rawFs.includes('vh') && isFinite(nFs) && nFs > 0) ? nFs : 20;
            const fs = baseFs * scale;
            inner.innerHTML = `
                <div class="note-text" contenteditable="true" style="width:100%;height:100%;outline:none;font-size:${fs}px;color:#333;cursor:text;">${data.content || 'Введите текст...'}</div>
            `;
            el.appendChild(inner);
            const textArea = inner.querySelector('.note-text');
            textArea.addEventListener('mousedown', () => {
                document.querySelectorAll('.canvas-item').forEach(item => item.classList.remove('selected'));
                el.classList.add('selected');
            });
        }
        else if (data.type === 'slideshow') {
            inner.innerHTML = `
                <div class="slideshow-placeholder" style="pointer-events:none; width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; position:absolute; top:0; left:0;">
                    <div style="font-size:clamp(16px,2.5vh,64px);">🎞</div>
                    <div class="slide-counter" style="font-size:clamp(10px,1.4vh,32px);color:#aaa;margin-top:1vh;">0 фото</div>
                </div>
            `;
            el.appendChild(inner);
            let slides = [];
            try { slides = JSON.parse(el.dataset.slides || "[]"); } catch (e) { slides = []; }
            if (slides.length > 0) {
                const previewImg = document.createElement('img');
                previewImg.className = 'slideshow-preview';
                previewImg.style.cssText = 'width:100%;height:100%;object-fit:contain;position:absolute;top:0;left:0;pointer-events:none;background:#000;';

                let currentSlideIdx = parseInt(el.dataset.currentSlide) || 0;
                if (currentSlideIdx >= slides.length) currentSlideIdx = 0;
                previewImg.src = slides[currentSlideIdx].src;

                const placeholder = inner.querySelector('.slideshow-placeholder');
                if (placeholder) placeholder.style.display = 'none';
                inner.insertBefore(previewImg, inner.firstChild);

                const counter = inner.querySelector('.slide-counter');
                if (counter) counter.innerText = `${slides.length} фото`;

                const durationSec = parseInt(el.dataset.duration) || 5;
                if (durationSec > 0) {
                    el._slideInterval = setInterval(() => {
                        currentSlideIdx = (currentSlideIdx + 1) % slides.length;
                        previewImg.src = slides[currentSlideIdx].src;
                        el.dataset.currentSlide = currentSlideIdx;
                        saveToLocalStorage();
                    }, durationSec * 1000);
                }
            }
        }

        makeDraggableAndResizable(canvas, el);
        canvas.appendChild(el);
    }

    // --- UI ОБНОВЛЕНИЕ ---

    function updateUI() {
        if (pageCounter) {
            const idx = layouts.findIndex(l => l.id === activeLayoutId);
            pageCounter.innerText = `${idx + 1} / ${layouts.length}`;
            if (btnPrev) btnPrev.disabled = idx === 0;
            if (btnNext) btnNext.disabled = idx === layouts.length - 1;
        }
        if (listContainer) {
            listContainer.innerHTML = '';
            layouts.forEach(layout => {
                const btn = document.createElement('div');
                btn.className = `layout-item-btn ${layout.id === activeLayoutId ? 'active' : ''}`;

                const durInput = document.createElement('input');
                durInput.type = 'number';
                durInput.value = layout.duration || 30;
                durInput.min = 1;
                durInput.max = 300;
                durInput.title = 'Время показа (сек)';
                durInput.style.cssText = 'width:45px;font-size:12px;padding:2px 4px;margin-right:8px;border:1px solid #ddd;border-radius:3px;text-align:center;';
                durInput.onclick = (e) => e.stopPropagation();
                durInput.onchange = (e) => {
                    layout.duration = parseInt(e.target.value) || 30;
                    saveToLocalStorage();
                };
                btn.appendChild(durInput);

                const nameSpan = document.createElement('span');
                nameSpan.innerText = layout.name;
                nameSpan.style.flex = '1';
                nameSpan.style.cursor = 'text';
                nameSpan.ondblclick = (e) => {
                    e.stopPropagation();
                    const input = document.createElement('input');
                    input.type = 'text';
                    input.value = layout.name;
                    input.style.cssText = 'width:100%; font-size:13px; padding:2px 4px; border:1px solid var(--kgmk-teal); border-radius:3px;';
                    btn.replaceChild(input, nameSpan);
                    input.focus();
                    input.select();
                    let saved = false;
                    const saveName = () => {
                        if (saved) return;
                        saved = true;
                        const newName = input.value.trim();
                        if (newName) layout.name = newName;
                        updateUI();
                        saveToLocalStorage();
                        if (layout.id === activeLayoutId) syncHeaderTitle();
                    };
                    input.onblur = saveName;
                    input.onkeydown = (event) => {
                        if (event.key === 'Enter') { event.preventDefault(); saveName(); }
                        if (event.key === 'Escape') { saved = true; updateUI(); }
                    };
                };
                btn.appendChild(nameSpan);

                if (layouts.length > 1) {
                    const delBtn = document.createElement('button');
                    delBtn.className = 'delete-layout-btn';
                    delBtn.innerHTML = '×';
                    delBtn.onclick = (e) => {
                        e.stopPropagation();
                        if (confirm(`Удалить экран "${layout.name}"?`)) deleteLayout(layout.id);
                    };
                    btn.appendChild(delBtn);
                }
                btn.onclick = (e) => {
                    if (e.target.tagName !== 'INPUT') switchLayoutTo(layout.id);
                };
                listContainer.appendChild(btn);
            });
        }
    }

    function switchLayoutTo(id) {
        if (id === activeLayoutId) return;
        saveCurrentLayout();
        activeLayoutId = id;
        loadLayout(activeLayoutId);
        updateUI();
    }

    function loadLayout(id) {
        clearCanvas();

        const layout = layouts.find(l => l.id === id);
        if (!layout) return;
        const items = Array.isArray(layout.items) ? layout.items : [];

        const headerData = items.find(i => i && i.type === 'header');
        if (headerData) createHeaderElement(headerData);

        items.forEach(data => {
            if (!data || data.type === 'header') return;
            createCanvasElement(data);
        });

        if (onLayoutChange) onLayoutChange();
    }

    function deleteLayout(id) {
        const idx = layouts.findIndex(l => l.id === id);
        if (idx === -1) return;
        layouts.splice(idx, 1);
        if (!layouts.length) layouts.push({ id: Date.now(), name: 'Экран 1', duration: 30, items: [] });
        if (activeLayoutId === id) {
            activeLayoutId = layouts[0].id;
            loadLayout(activeLayoutId);
        }
        updateUI();
        saveToLocalStorage();
    }

    // --- КНОПКИ ---

    if (btnAddLayout) {
        btnAddLayout.onclick = () => {
            saveCurrentLayout();
            const newId = Date.now();
            layouts.push({ id: newId, name: `Экран ${layouts.length + 1}`, duration: 30, items: [] });
            activeLayoutId = newId;
            canvas.innerHTML = '';
            updateUI();
            if (onLayoutChange) onLayoutChange();
        };
    }

    if (btnPrev) btnPrev.onclick = () => { const idx = layouts.findIndex(l => l.id === activeLayoutId); if (idx > 0) switchLayoutTo(layouts[idx - 1].id); };
    if (btnNext) btnNext.onclick = () => { const idx = layouts.findIndex(l => l.id === activeLayoutId); if (idx < layouts.length - 1) switchLayoutTo(layouts[idx + 1].id); };

    // --- СВАЙПЫ ---

    let touchStartX = 0;
    let touchStartY = 0;
    canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        if (e.target.closest('.canvas-item')) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });
    canvas.addEventListener('touchend', (e) => {
        if (e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            const idx = layouts.findIndex(l => l.id === activeLayoutId);
            if (dx < 0 && idx < layouts.length - 1) switchLayoutTo(layouts[idx + 1].id);
            if (dx > 0 && idx > 0) switchLayoutTo(layouts[idx - 1].id);
        }
    }, { passive: true });

    function loadBuildScreens(newLayouts) {
        if (!newLayouts || !newLayouts.length) return;
        layouts = newLayouts.map(l => ({
            id: l.id || Date.now() + Math.random(),
            name: l.name || 'Экран',
            duration: l.duration || 30,
            items: Array.isArray(l.items) ? l.items : []
        }));
        activeLayoutId = layouts[0].id;
        saveToLocalStorage();
        loadLayout(activeLayoutId);
        updateUI();
    }

    // --- ИНИЦИАЛИЗАЦИЯ ---

    updateUI();
    loadLayout(activeLayoutId);

    // --- ВОЗВРАТ МЕТОДОВ ---

    return {
        saveCurrentLayout,
        saveToLocalStorage,
        syncHeaderTitle,
        getCurrentLayout,
        loadFromServer,
        loadBuildScreens,

        getPublishData() {
            saveCurrentLayout();
            return layouts.map(l => ({
                name: l.name,
                duration: l.duration || 30,
                items: l.items || []
            }));
        }
    };
}