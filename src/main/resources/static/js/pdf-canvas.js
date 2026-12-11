import { makeDraggableAndResizable, bringToFront } from './canvas.js';

export async function uploadPdfToServer(file) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/pdf/render', { method: 'POST', body: fd });
    if (!res.ok) throw new Error('Сервер вернул ' + res.status);
    return await res.json();
}

export function createPdfOnCanvas(canvas, pages, aspectRatio) {
    const item = document.createElement('div');
    item.className = 'canvas-item pdf-item';
    item.dataset.type = 'pdf';
    item.dataset.angle = 0;
    item.dataset.page = 0;
    item.dataset.pages = JSON.stringify(pages);

    item.style.width = 'clamp(150px, 30vh, 600px)';
    item.style.height = 'calc(clamp(150px, 30vh, 600px) / ' + aspectRatio + ')';
    item.style.left = '10vh';
    item.style.top = '15vh';
    item.style.background = 'transparent';

    const inner = document.createElement('div');
    inner.className = 'item-inner';
    inner.style.position = 'relative';

    const img = document.createElement('img');
    img.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;background:transparent;';
    img.src = pages[0];
    inner.appendChild(img);

    const btnSize = 'clamp(16px, 2.5vh, 80px)';
    const btnFont = 'clamp(12px, 2vh, 48px)';

    const btnPrev = document.createElement('button');
    btnPrev.className = 'pdf-nav pdf-prev';
    btnPrev.innerHTML = '‹';
    btnPrev.style.cssText = `position:absolute;left:1vh;top:50%;transform:translateY(-50%);z-index:5;width:${btnSize};height:${btnSize};border-radius:50%;border:none;background:rgba(0,0,0,.5);color:#fff;font-size:${btnFont};cursor:pointer;`;

    const btnNext = document.createElement('button');
    btnNext.className = 'pdf-nav pdf-next';
    btnNext.innerHTML = '›';
    btnNext.style.cssText = `position:absolute;right:1vh;top:50%;transform:translateY(-50%);z-index:5;width:${btnSize};height:${btnSize};border-radius:50%;border:none;background:rgba(0,0,0,.5);color:#fff;font-size:${btnFont};cursor:pointer;`;

    const counter = document.createElement('div');
    counter.className = 'pdf-counter';
    counter.style.cssText = 'position:absolute;right:1vh;bottom:1vh;z-index:5;color:#fff;font-size:clamp(8px,1.2vh,32px);background:rgba(0,0,0,.5);padding:0.3vh 1vh;border-radius:1vh;pointer-events:none;';

    inner.appendChild(btnPrev);
    inner.appendChild(btnNext);
    inner.appendChild(counter);
    item.appendChild(inner);

    function updateView() {
        const idx = parseInt(item.dataset.page) || 0;
        img.src = pages[idx];
        counter.innerText = `${idx + 1} / ${pages.length}`;
        btnPrev.style.display = idx === 0 ? 'none' : 'block';
        btnNext.style.display = idx === pages.length - 1 ? 'none' : 'block';
    }

    function go(delta) {
        let idx = (parseInt(item.dataset.page) || 0) + delta;
        if (idx < 0) idx = 0;
        if (idx >= pages.length) idx = pages.length - 1;
        item.dataset.page = idx;
        updateView();
        if (window._layoutManager) window._layoutManager.saveCurrentLayout(); // автосохранение
    }

    btnPrev.addEventListener('click', (e) => { e.stopPropagation(); go(-1); });
    btnNext.addEventListener('click', (e) => { e.stopPropagation(); go(1); });

    let swStartX = null;
    inner.addEventListener('touchstart', (e) => { swStartX = e.touches[0].clientX; }, { passive: true });
    inner.addEventListener('touchend', (e) => {
        if (swStartX == null) return;
        const dx = e.changedTouches[0].clientX - swStartX;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        swStartX = null;
    });

    makeDraggableAndResizable(canvas, item);
    updateView();
    canvas.appendChild(item);
    return item;
}