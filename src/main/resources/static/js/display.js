const API = '/api';
const INACTIVITY_MS = 30000;

let myIp = null;
let screens = [];
let currentIdx = 0;
let viewerOverlay = null;
let viewerTimer = null;
let viewerHiddenEl = null;
let viewerSlideTimer = null;
let viewerPdfTimer = null;
let viewerFsHandler = null;
let autoSwitchTimer = null;
let AUTO_SWITCH_MS = 30000;
let PDF_AUTO_MS = 10000;
let NAV_Y = 50;

const pdfAutoTimers = new Map();
const slideTimers = new Map();

async function register() {
    try {
        const res = await fetch(API + '/displays/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ width: window.innerWidth, height: window.innerHeight })
        });
        myIp = (await res.text()).trim();
        console.log(' Дисплей:', myIp);
    } catch (e) { console.error(' Регистрация:', e); }
}
setInterval(function () { if (myIp) fetch(API + '/displays/ping', { method: 'POST' }); }, 5000);

let currentHash = '';
async function fetchLayout() {
    if (!myIp) return;
    try {
        const res = await fetch(API + '/layout/' + myIp);
        const text = await res.text();
        if (text === currentHash) return;
        currentHash = text;
        const data = JSON.parse(text);

        if (data.screens) {
            screens = data.screens;
            if (data.settings) {
                AUTO_SWITCH_MS = data.settings.autoSwitchMs || 30000;
                PDF_AUTO_MS = data.settings.pdfAutoMs || 10000;
                NAV_Y = data.settings.navY || 50;
            }
        } else {
            screens = (Array.isArray(data) && data[0] && data[0].items)
                ? data : [{ name: 'Экран', items: data }];
        }

        if (currentIdx >= screens.length) currentIdx = 0;
        renderFrame();
        startAutoSwitch();
    } catch (e) { console.error(' Макет:', e); }
}

function startAutoSwitch() {
    stopAutoSwitch();
    if (screens.length <= 1) return;
    scheduleNextSwitch();
}

function scheduleNextSwitch() {
    stopAutoSwitch();
    if (screens.length <= 1 || viewerOverlay) return;
    const dur = (screens[currentIdx].duration || 30) * 1000;
    autoSwitchTimer = setTimeout(() => switchScreen(1, true), dur);
}

function stopAutoSwitch() {
    if (autoSwitchTimer) { clearTimeout(autoSwitchTimer); autoSwitchTimer = null; }
}
function resetAutoSwitch() {
    scheduleNextSwitch();
}

function renderFrame() {
    const root = document.getElementById('display-container');
    if (!root) return;
    root.innerHTML = '';
    root.style.cssText = 'position:relative;width:100vw;height:100vh;overflow:hidden;background:#000;';

    const canvas = document.createElement('div');
    canvas.id = 'display-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;overflow:hidden;transition:opacity 0.5s;';
    root.appendChild(canvas);

    const lb = navBtn('‹', function () { switchScreen(-1, false); });
    const rb = navBtn('›', function () { switchScreen(1, false); });
    const bottom = document.createElement('div');
    bottom.className = 'display-bottom';
    bottom.innerText = (currentIdx + 1) + ' / ' + screens.length;
    root.appendChild(lb); root.appendChild(rb); root.appendChild(bottom);

    if (screens.length <= 1) {
        lb.style.display = 'none';
        rb.style.display = 'none';
        bottom.style.display = 'none';
    }

    renderScreen(canvas, screens[currentIdx].items);
}

function navBtn(txt, fn) {
    const b = document.createElement('button');
    b.className = 'display-nav display-nav-' + (txt === '‹' ? 'left' : 'right');
    b.innerHTML = txt;
    b.style.top = NAV_Y + '%';
    b.onclick = fn;
    return b;
}

function switchScreen(dir, animated) {
    if (viewerOverlay) return;
    const canvas = document.getElementById('display-canvas');

    let nextIdx = currentIdx + dir;
    if (nextIdx < 0) nextIdx = screens.length - 1;
    else if (nextIdx >= screens.length) nextIdx = 0;

    if (animated && canvas) {
        canvas.style.opacity = '0';
        setTimeout(function () {
            currentIdx = nextIdx;
            renderFrame();
            setTimeout(function () { canvas.style.opacity = '1'; }, 50);
            resetAutoSwitch();
        }, 500);
    } else {
        currentIdx = nextIdx;
        renderFrame();
        resetAutoSwitch();
    }
}

let touchX = 0;
document.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', function (e) {
    if (viewerOverlay) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 80) switchScreen(dx < 0 ? 1 : -1, false);
}, { passive: true });

function relSrc(u) {
    if (!u) return u;
    return String(u).replace(/^https?:\/\/[^\/]+(\/(?:uploads|data\/uploads)\/)/, '$1');
}

function normalizeBgStyle(st) {
    if (!st) return st;
    return st.replace(/url\((['"]?)https?:\/\/[^'")]+?(\/(?:uploads|data\/uploads)\/)/g, 'url($1$2');
}

function renderScreen(canvas, items) {
    pdfAutoTimers.forEach(function (t) { clearInterval(t); });
    pdfAutoTimers.clear();
    slideTimers.forEach(function (t) { clearInterval(t); });
    slideTimers.clear();

    canvas.innerHTML = '';
    const ch = canvas.clientHeight || window.innerHeight;
    const scale = ch / 1080;

    const sorted = (items || []).slice().sort(function (a, b) {
        if (a.type === 'background') return -1;
        if (b.type === 'background') return 1;
        const ma = (a.style || '').match(/z-index:\s*(\d+)/);
        const mb = (b.style || '').match(/z-index:\s*(\d+)/);
        return (ma ? parseInt(ma[1]) : 0) - (mb ? parseInt(mb[1]) : 0);
    });

    sorted.forEach(function (item, idx) {
        if (item.type === 'background') {
            const bg = document.createElement('div');
            bg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none;' + normalizeBgStyle(item.style || '');
            canvas.appendChild(bg);
            return;
        }

        const el = document.createElement('div');
        el.className = 'display-item';
        el.style.position = 'absolute';
        el.style.cssText += (item.style || '');

        const ds = item.dataset || {};
        Object.keys(ds).forEach(function (k) { el.dataset[k] = ds[k]; });
        el.dataset.itemType = item.type;
        el.dataset.itemIndex = idx;

        const inner = document.createElement('div');
        inner.style.cssText = 'width:100%;height:100%;position:relative;overflow:hidden;';

        if (item.type === 'image' || item.type === 'video') {
            const m = document.createElement(item.type === 'image' ? 'img' : 'video');
            m.src = relSrc(ds.src);
            if (item.type === 'video') { m.autoplay = true; m.loop = true; m.muted = true; }
            m.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block;';
            inner.appendChild(m);
        }
        else if (item.type === 'note') {
            const rawFs = String(ds.fontSize || '');
            const nFs = parseFloat(rawFs);
            const baseFs = (rawFs && !rawFs.includes('vh') && isFinite(nFs) && nFs > 0) ? nFs : 20;
            const fs = baseFs * scale;
            el.style.padding = '2%';
            el.style.boxSizing = 'border-box';
            inner.innerHTML = '<div style="width:100%;height:100%;font-size:' + fs + 'px;color:#333;background:#FFF9C4;">' + (item.content || 'Текст заметки') + '</div>';
        }
        else if (item.type === 'pdf') {
            const pages = (JSON.parse(ds.pages || '[]')).map(relSrc);
            if (pages.length) {
                let cur = parseInt(ds.page) || 0;
                if (cur >= pages.length) cur = 0;
                const img = document.createElement('img');
                img.src = pages[cur];
                img.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;';
                inner.appendChild(img);
                const bp = mkBtn('‹', 'left:2%'), bn = mkBtn('›', 'right:2%');
                const cnt = document.createElement('div');
                cnt.style.cssText = 'position:absolute;right:3%;bottom:3%;background:rgba(0,0,0,0.6);color:#fff;padding:4px 10px;border-radius:12px;font-size:12px;z-index:100;';
                el.appendChild(bp); el.appendChild(bn); el.appendChild(cnt);
                const upd = function () {
                    img.src = pages[cur];
                    cnt.innerText = (cur + 1) + '/' + pages.length;
                    bp.style.display = cur === 0 ? 'none' : 'block';
                    bn.style.display = cur === pages.length - 1 ? 'none' : 'block';
                    el.dataset.page = cur;
                };
                bp.onclick = function (e) { e.stopPropagation(); if (cur > 0) { cur--; upd(); } };
                bn.onclick = function (e) { e.stopPropagation(); if (cur < pages.length - 1) { cur++; upd(); } };
                upd();

                const pdfAutoMs = ds.pdfAutoMs ? parseInt(ds.pdfAutoMs) * 1000 : PDF_AUTO_MS;
                const timerId = setInterval(function () {
                    cur = (cur + 1) % pages.length;
                    upd();
                }, pdfAutoMs);
                pdfAutoTimers.set(el, timerId);
            }
        }
        else if (item.type === 'slideshow') {
            const slides = JSON.parse(ds.slides || '[]');
            if (slides.length) {
                const img = document.createElement('img');
                img.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000';
                let i = parseInt(ds.currentSlide) || 0; if (i >= slides.length) i = 0;
                img.src = relSrc(slides[i].src); inner.appendChild(img);
                const t = setInterval(function () {
                    i = (i + 1) % slides.length;
                    img.src = relSrc(slides[i].src);
                }, (parseInt(ds.duration) || 5) * 1000);
                slideTimers.set(el, t);
            }
        }
        else if (item.type === 'header') {
            const tfs = Math.max(14, (parseFloat(ds.titleSize) || 20) * scale);
            const cfs = Math.max(10, (parseFloat(ds.clockSize) || 14) * scale);
            inner.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;height:100%;background:#fff;padding:0 2%;box-sizing:border-box;box-shadow:0 2px 10px rgba(0,0,0,0.1);">' +
            '<img src="/img/nornickel-full.png" style="height:60%;width:auto;">' +
            '<div style="font-size:' + tfs + 'px;font-weight:bold;color:#333;flex:1;text-align:center;margin:0 2%;">' + (item.content || 'Название компании') + '</div>' +
            '<div style="text-align:right;line-height:1.2;">' +
            '<div class="disp-date" style="font-size:' + (cfs * 0.8) + 'px;color:#888;"></div>' +
            '<div class="disp-time" style="font-size:' + cfs + 'px;font-weight:bold;color:#333;"></div>' +
            '</div></div>';
        }

        el.appendChild(inner);
        canvas.appendChild(el);
    });
    tickClock();
}

function mkBtn(txt, side) {
    const b = document.createElement('button');
    b.innerHTML = txt;
    b.style.cssText = 'position:absolute;' + side + ';top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:none;background:rgba(0,0,0,0.6);color:#fff;font-size:20px;cursor:pointer;z-index:100;';
    return b;
}

function tickClock() {
    const now = new Date();
    const d = now.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const t = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    document.querySelectorAll('.disp-date').forEach(function (e) { e.innerText = d; });
    document.querySelectorAll('.disp-time').forEach(function (e) { e.innerText = t; });
}
tickClock();
setInterval(tickClock, 1000);

function findItemByIndex(idx) {
    const list = (screens[currentIdx] && screens[currentIdx].items) || [];
    return list[idx] || null;
}
function findBackgroundItem() {
    for (const s of screens) {
        const list = s.items || [];
        for (const item of list) if (item.type === 'background') return item;
    }
    return null;
}
function makeOnPlaceBox(itemEl) {
    const rect = itemEl.getBoundingClientRect();
    viewerHiddenEl = itemEl;
    itemEl.style.visibility = 'hidden';
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px;z-index:10001;transition:left 0.5s cubic-bezier(0.4,0,0.2,1),top 0.5s cubic-bezier(0.4,0,0.2,1),width 0.5s cubic-bezier(0.4,0,0.2,1),height 0.5s cubic-bezier(0.4,0,0.2,1);';
    return box;
}
function expandBox(box) {
    box.style.left = '0px'; box.style.top = '0px';
    box.style.width = '100vw'; box.style.height = '100vh';
}

function openViewer(itemEl) {
    closeViewer();
    stopAutoSwitch();

    const type = itemEl.dataset.itemType;
    const item = findItemByIndex(parseInt(itemEl.dataset.itemIndex));

    const bgItem = findBackgroundItem();
    const bgStyle = bgItem ? normalizeBgStyle(bgItem.style || '') : '';

    viewerOverlay = document.createElement('div');
    viewerOverlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;';
    if (bgStyle) {
        viewerOverlay.style.background = bgStyle;
        viewerOverlay.style.backgroundSize = 'cover';
        viewerOverlay.style.backgroundPosition = 'center';
    } else {
        viewerOverlay.style.background = 'rgba(0,0,0,0.95)';
    }
    document.body.appendChild(viewerOverlay);

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '✕';
    closeBtn.style.cssText = 'position:absolute;top:20px;right:20px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,0.2);border:none;color:#fff;font-size:24px;cursor:pointer;z-index:10002;';
    closeBtn.onclick = closeViewer;
    viewerOverlay.appendChild(closeBtn);

    if (type === 'image' && item) {
        const img = document.createElement('img');
        img.src = relSrc(item.dataset.src);
        img.style.cssText = 'max-width:95vw;max-height:90vh;object-fit:contain;';
        viewerOverlay.appendChild(img);
    }
    else if (type === 'video' && item) {
        const box = makeOnPlaceBox(itemEl);
        const video = document.createElement('video');
        video.src = relSrc(item.dataset.src);
        video.autoplay = true; video.controls = true;
        video.style.cssText = 'width:100%;height:100%;object-fit:fill;background:#000;';
        box.appendChild(video);

        const watchBtn = document.createElement('button');
        watchBtn.innerHTML = '▶ Досмотреть до конца';
        watchBtn.style.cssText = 'position:absolute;bottom:70px;left:50%;transform:translateX(-50%);padding:14px 28px;background:rgba(0,111,255,0.9);color:#fff;border:none;border-radius:30px;font-size:16px;cursor:pointer;z-index:10;box-shadow:0 4px 20px rgba(0,0,0,0.5);transition:opacity 0.3s;';
        watchBtn.onmouseenter = function () { watchBtn.style.background = 'rgba(0,111,255,1)'; };
        watchBtn.onmouseleave = function () { watchBtn.style.background = 'rgba(0,111,255,0.9)'; };
        box.appendChild(watchBtn);
        viewerOverlay.appendChild(box);

        let expanded = false, watchingToEnd = false;
        watchBtn.onclick = function (e) {
            e.stopPropagation();
            if (expanded) return;
            expanded = true; watchingToEnd = true;
            clearTimeout(viewerTimer);
            viewerOverlay.style.background = '#000';
            expandBox(box);
            watchBtn.style.opacity = '0'; watchBtn.style.pointerEvents = 'none';
            setTimeout(function () { watchBtn.style.display = 'none'; }, 400);
            if (video.requestFullscreen) video.requestFullscreen().catch(function () { });
        };
        video.addEventListener('ended', function () { if (watchingToEnd) setTimeout(closeViewer, 1000); });
        viewerFsHandler = function () {
            if (!document.fullscreenElement && watchingToEnd) closeViewer();
        };
        document.addEventListener('fullscreenchange', viewerFsHandler);

        const resetIf = function () { if (!expanded) resetViewerTimer(); };
        viewerOverlay.addEventListener('mousemove', resetIf);
        viewerOverlay.addEventListener('click', resetIf);
        viewerOverlay.addEventListener('touchstart', resetIf);
    }
    // ===== PDF: автолистание с временем файла, закрытие после последней страницы =====
    else if (type === 'pdf' && item) {
        const pages = (JSON.parse(item.dataset.pages || '[]')).map(relSrc);
        if (!pages.length) { closeViewer(); return; }
        let cur = parseInt(item.dataset.page) || 0;
        if (cur >= pages.length) cur = 0;

        const pageMs = item.dataset.pdfAutoMs ? parseInt(item.dataset.pdfAutoMs) * 1000 : PDF_AUTO_MS;

        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'position:relative;display:flex;align-items:center;justify-content:center;width:100vw;height:100vh;background:#000;';
        const img = document.createElement('img');
        img.src = pages[cur];
        img.style.cssText = 'width:100vw;height:100vh;object-fit:contain;transition:opacity 0.3s;';
        wrapper.appendChild(img);

        const bp = mkBtn('‹', 'left:2%'), bn = mkBtn('›', 'right:2%');
        const cnt = document.createElement('div');
        cnt.style.cssText = 'position:absolute;right:3%;bottom:3%;background:rgba(0,0,0,0.6);color:#fff;padding:4px 10px;border-radius:12px;font-size:12px;z-index:100;';
        wrapper.appendChild(bp); wrapper.appendChild(bn); wrapper.appendChild(cnt);

        const upd = function () {
            img.style.opacity = '0';
            setTimeout(function () {
                img.src = pages[cur];
                cnt.innerText = (cur + 1) + ' / ' + pages.length;
                bp.style.display = cur === 0 ? 'none' : 'block';
                bn.style.display = cur === pages.length - 1 ? 'none' : 'block';
                img.style.opacity = '1';
            }, 300);
        };

        // Таймер страницы: дошёл до последней -> закрытие; иначе следующая страница
        const armPdfTimer = function () {
            clearTimeout(viewerPdfTimer);
            viewerPdfTimer = setTimeout(function () {
                if (cur < pages.length - 1) {
                    cur++;
                    upd();
                    armPdfTimer();
                } else {
                    closeViewer();
                }
            }, pageMs);
        };

        bp.onclick = function (e) { e.stopPropagation(); if (cur > 0) { cur--; upd(); armPdfTimer(); resetViewerTimer(); } };
        bn.onclick = function (e) { e.stopPropagation(); if (cur < pages.length - 1) { cur++; upd(); armPdfTimer(); resetViewerTimer(); } };
        upd();
        armPdfTimer();

        viewerOverlay.appendChild(wrapper);

        let px = 0, moved = false;
        viewerOverlay.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button')) return;
            px = e.clientX; moved = false;
        });
        viewerOverlay.addEventListener('pointermove', function (e) {
            if (px === 0) return;
            if (Math.abs(e.clientX - px) > 10) moved = true;
            resetViewerTimer();
        });
        viewerOverlay.addEventListener('pointerup', function (e) {
            if (px === 0) return;
            const dx = e.clientX - px; px = 0;
            if (moved && Math.abs(dx) > 60) {
                if (dx < 0 && cur < pages.length - 1) cur++;
                else if (dx > 0 && cur > 0) cur--;
                upd();
                armPdfTimer();
            }
            resetViewerTimer();
        });
    }
    else if (type === 'slideshow' && item) {
        const slides = JSON.parse(item.dataset.slides || '[]');
        if (!slides.length) { closeViewer(); return; }
        const img = document.createElement('img');
        img.style.cssText = 'max-width:95vw;max-height:90vh;object-fit:contain;';
        let i = parseInt(item.dataset.currentSlide) || 0; if (i >= slides.length) i = 0;
        img.src = relSrc(slides[i].src);
        viewerOverlay.appendChild(img);
        viewerSlideTimer = setInterval(function () {
            i = (i + 1) % slides.length;
            img.src = relSrc(slides[i].src);
        }, (parseInt(item.dataset.duration) || 5) * 1000);
    }

    viewerOverlay.addEventListener('click', function (e) { if (e.target === viewerOverlay) closeViewer(); });
    document.addEventListener('keydown', onEsc);
    resetViewerTimer();
}

function resetViewerTimer() {
    clearTimeout(viewerTimer);
    viewerTimer = setTimeout(closeViewer, INACTIVITY_MS);
}

function closeViewer() {
    if (viewerPdfTimer) { clearTimeout(viewerPdfTimer); viewerPdfTimer = null; }
    if (viewerSlideTimer) { clearInterval(viewerSlideTimer); viewerSlideTimer = null; }
    if (viewerFsHandler) { document.removeEventListener('fullscreenchange', viewerFsHandler); viewerFsHandler = null; }
    if (viewerOverlay) {
        const v = viewerOverlay.querySelector('video');
        if (v) { v.pause(); v.src = ''; }
        viewerOverlay.remove();
        viewerOverlay = null;
    }
    if (viewerHiddenEl) { viewerHiddenEl.style.visibility = ''; viewerHiddenEl = null; }
    clearTimeout(viewerTimer);
    document.removeEventListener('keydown', onEsc);
    startAutoSwitch();
}

function onEsc(e) { if (e.key === 'Escape') closeViewer(); }

document.addEventListener('dblclick', function (e) {
    if (viewerOverlay) return;
    const itemEl = e.target.closest('.display-item');
    if (!itemEl) return;

    const type = itemEl.dataset.itemType;
    if (type !== 'pdf' && type !== 'video') return;

    e.preventDefault();
    openViewer(itemEl);
});

let lastTap = 0;
document.addEventListener('touchend', function (e) {
    const now = Date.now();
    if (now - lastTap < 300) {
        const touch = e.changedTouches[0];
        const itemEl = document.elementFromPoint(touch.clientX, touch.clientY);
        const target = itemEl ? itemEl.closest('.display-item') : null;
        if (target) {
            const type = target.dataset.itemType;
            if (type === 'pdf' || type === 'video') {
                e.preventDefault();
                openViewer(target);
            }
        }
    }
    lastTap = now;
});

register().then(function () { fetchLayout(); setInterval(fetchLayout, 3000); });
window.addEventListener('resize', function () { register().then(renderFrame); });