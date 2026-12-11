function getHeaderBottom(canvas) {
    const header = canvas.querySelector('.header-item');
    return header ? header.offsetTop + header.offsetHeight : 0;
}

function keepOutOfHeader(canvas, item, padding) {
    if (item.classList.contains('header-item')) return;
    const headerBottom = getHeaderBottom(canvas);
    const pad = padding != null ? padding : window.innerHeight * 0.01;
    if (headerBottom > 0 && parseFloat(item.style.top) < headerBottom + pad) {
        item.style.top = (headerBottom + pad) + 'px';
    }
}

function getSortedByZ(canvas) {
    return Array.from(canvas.querySelectorAll('.canvas-item'))
        .sort((a, b) => (parseInt(a.style.zIndex) || 0) - (parseInt(b.style.zIndex) || 0));
}

export function normalizeLayers(canvas) {
    getSortedByZ(canvas).forEach((el, i) => { el.style.zIndex = i + 1; });
}

export function bringToFront(canvas, item) {
    const items = getSortedByZ(canvas);
    const maxZ = items.length ? (parseInt(items[items.length - 1].style.zIndex) || 0) : 0;
    if ((parseInt(item.style.zIndex) || 0) <= maxZ) {
        item.style.zIndex = maxZ + 1;
        normalizeLayers(canvas);
    }
}

export function moveLayer(canvas, item, direction) {
    const items = getSortedByZ(canvas);
    const idx = items.indexOf(item);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    [items[idx], items[targetIdx]] = [items[targetIdx], items[idx]];
    items.forEach((el, i) => { el.style.zIndex = i + 1; });
}

export function makeDraggableAndResizable(canvas, item) {
    const isHeader = item.classList.contains('header-item');

    if (!isHeader) {
        ['nw','n','ne','e','se','s','sw','w'].forEach(dir => {
            const handle = document.createElement('div');
            handle.className = `resize-handle ${dir}`;
            item.appendChild(handle);

            handle.addEventListener('mousedown', (e) => {
                e.preventDefault(); e.stopPropagation();
                const startX = e.clientX, startY = e.clientY;
                const startWidth = item.offsetWidth, startHeight = item.offsetHeight;
                const startLeft = parseFloat(item.style.left) || 0, startTop = parseFloat(item.style.top) || 0;
                const ratio = startWidth / startHeight;
                const angle = parseFloat(item.dataset.angle) || 0;
                const cos = Math.cos(angle * Math.PI / 180), sin = Math.sin(angle * Math.PI / 180);

                const onMouseMove = (moveEvent) => {
                    const dx = moveEvent.clientX - startX, dy = moveEvent.clientY - startY;
                    const localDx = dx * cos + dy * sin, localDy = -dx * sin + dy * cos;
                    let newWidth = startWidth, newHeight = startHeight;
                    if (dir.includes('e')) newWidth = startWidth + localDx;
                    if (dir.includes('s')) newHeight = startHeight + localDy;
                    if (dir.includes('w')) newWidth = startWidth - localDx;
                    if (dir.includes('n')) newHeight = startHeight - localDy;
                    if (dir === 'nw' || dir === 'ne' || dir === 'sw' || dir === 'se') {
                        if (Math.abs(localDx) >= Math.abs(localDy)) newHeight = newWidth / ratio;
                        else newWidth = newHeight * ratio;
                    }
                    const minSize = Math.max(50, window.innerHeight * 0.05);
                    if (newWidth < minSize) newWidth = minSize;
                    if (newHeight < minSize) newHeight = minSize;

                    const diffW = newWidth - startWidth, diffH = newHeight - startHeight;
                    let offsetX = 0, offsetY = 0;
                    if (dir.includes('w')) { offsetX += -diffW * cos; offsetY += -diffW * sin; }
                    if (dir.includes('n')) { offsetX += diffH * sin; offsetY += -diffH * cos; }

                    let finalLeft = startLeft + offsetX, finalTop = startTop + offsetY;
                    const absCos = Math.abs(cos), absSin = Math.abs(sin);
                    const screenW = newWidth * absCos + newHeight * absSin;
                    const screenH = newWidth * absSin + newHeight * absCos;
                    const realLeft = finalLeft + (newWidth - screenW) / 2;
                    const realTop  = finalTop  + (newHeight - screenH) / 2;

                    if (realLeft < 0) finalLeft -= realLeft;
                    if (realTop < 0)  finalTop  -= realTop;
                    if (realLeft + screenW > canvas.clientWidth) finalLeft -= (realLeft + screenW - canvas.clientWidth);
                    if (realTop + screenH > canvas.clientHeight) finalTop  -= (realTop + screenH - canvas.clientHeight);

                    const hb = getHeaderBottom(canvas);
                    if (finalTop < hb) {
                        if (dir.includes('n')) { newHeight -= (hb - finalTop); }
                        finalTop = hb;
                    }

                    item.style.width = newWidth + 'px';
                    item.style.height = newHeight + 'px';
                    item.style.left = finalLeft + 'px';
                    item.style.top = finalTop + 'px';
                };
                const onMouseUp = () => { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            });
        });
    }

    item.addEventListener('mousedown', (e) => {
        if (e.target.closest('.resize-handle') || e.target.closest('.pdf-nav') || e.target.closest('[contenteditable="true"]')) return;
        if (isHeader && e.target.closest('.header-title-canvas')) return;
        e.preventDefault(); bringToFront(canvas, item);
        document.querySelectorAll('.canvas-item').forEach(el => el.classList.remove('selected'));
        item.classList.add('selected');

        const startX = e.clientX, startY = e.clientY;
        const initialLeft = parseFloat(item.style.left) || 0, initialTop = parseFloat(item.style.top) || 0;

        const onMouseMove = (moveEvent) => {
            const dx = moveEvent.clientX - startX, dy = moveEvent.clientY - startY;
            let newLeft = initialLeft + dx, newTop = initialTop + dy;

            if ((parseInt(item.dataset.angle) || 0) === 0) {
                const cellW = canvas.clientWidth / 24, cellH = canvas.clientHeight / 42;
                const snapZone = Math.max(6, window.innerHeight * 0.012);
                const gridX = Math.round(newLeft / cellW) * cellW;
                if (Math.abs(newLeft - gridX) < snapZone) newLeft = gridX;
                const gridY = Math.round(newTop / cellH) * cellH;
                if (Math.abs(newTop - gridY) < snapZone) newTop = gridY;
            }

            const w = parseFloat(item.style.width) || item.offsetWidth;
            const h = parseFloat(item.style.height) || item.offsetHeight;
            const padding = Math.max(4, window.innerHeight * 0.006);

            if (newLeft < padding) newLeft = padding;
            if (newTop < padding) newTop = padding;
            if (newLeft + w > canvas.clientWidth - padding) newLeft = canvas.clientWidth - padding - w;
            if (newTop + h > canvas.clientHeight - padding) newTop = canvas.clientHeight - padding - h;

            if (!isHeader) {
                const hb = getHeaderBottom(canvas) + padding;
                if (newTop < hb) newTop = hb;
            }
            item.style.left = newLeft + 'px';
            item.style.top = newTop + 'px';
        };
        const onMouseUp = () => { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });
}

export function createItemOnCanvas(canvas, srcPath, mimeType) {
    const item = document.createElement('div');
    item.className = 'canvas-item';
    item.dataset.type = mimeType.startsWith('image/') ? 'image' : 'video';
    item.dataset.angle = 0;
    item.dataset.src = srcPath;
    item.style.left = '10%';
    item.style.top = '15%';
    item.style.width = '20%';
    item.style.height = '20%';

    const inner = document.createElement('div');
    inner.className = 'item-inner';

    if (mimeType.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = srcPath;
        img.onload = () => {
            const maxW = canvas.clientWidth * 0.4;
            const maxH = canvas.clientHeight * 0.4;
            let w = img.naturalWidth, h = img.naturalHeight, ratio = w / h;
            if (w > maxW) { w = maxW; h = w / ratio; }
            if (h > maxH) { h = maxH; w = h * ratio; }
            item.style.width = w + 'px'; item.style.height = h + 'px';
            keepOutOfHeader(canvas, item);
        };
        inner.appendChild(img);
    } else if (mimeType.startsWith('video/')) {
        const video = document.createElement('video');
        video.src = srcPath; video.autoplay = true; video.loop = true; video.muted = true;
        video.onloadedmetadata = () => {
            const maxW = canvas.clientWidth * 0.4;
            const maxH = canvas.clientHeight * 0.4;
            let w = video.videoWidth, h = video.videoHeight, ratio = w / h;
            if (w > maxW) { w = maxW; h = w / ratio; }
            if (h > maxH) { h = maxH; w = h * ratio; }
            item.style.width = w + 'px'; item.style.height = h + 'px';
            keepOutOfHeader(canvas, item);
        };
        inner.appendChild(video);
    }
    item.appendChild(inner);
    makeDraggableAndResizable(canvas, item);
    canvas.appendChild(item);
    bringToFront(canvas, item);
}

export function createSlideshowOnCanvas(canvas) {
    const item = document.createElement('div');
    item.className = 'canvas-item slideshow-item';
    item.dataset.type = 'slideshow';
    item.dataset.slides = JSON.stringify([]);
    item.dataset.duration = 5;
    item.dataset.angle = 0;
    item.style.width = '40%';
    item.style.height = '30%';
    item.style.left = '20%';
    item.style.top = '20%';
    item.style.backgroundColor = '#333';
    item.style.border = '2px dashed #888';

    const inner = document.createElement('div');
    inner.className = 'item-inner';
    inner.innerHTML = `
        <div class="slideshow-placeholder" style="pointer-events:none; width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; position:absolute; top:0; left:0;">
            <div style="font-size:2.5vh;">🎞</div>
            <div class="slide-counter" style="font-size:1.5vh;color:#aaa;margin-top:1vh;">0 фото</div>
        </div>
    `;
    item.appendChild(inner);
    makeDraggableAndResizable(canvas, item);
    canvas.appendChild(item);
    bringToFront(canvas, item);
}

export function updateSlideshowPreview(item) {
    const slides = JSON.parse(item.dataset.slides || "[]");
    const inner = item.querySelector('.item-inner');
    let previewImg = inner.querySelector('.slideshow-preview');
    let placeholder = inner.querySelector('.slideshow-placeholder');

    if (item._slideInterval) {
        clearInterval(item._slideInterval);
        item._slideInterval = null;
    }

    if (slides.length > 0) {
        if (!previewImg) {
            if (placeholder) placeholder.style.display = 'none';
            previewImg = document.createElement('img');
            previewImg.className = 'slideshow-preview';
            previewImg.style.cssText = 'width:100%;height:100%;object-fit:contain;position:absolute;top:0;left:0;pointer-events:none;background:#000;';
            inner.insertBefore(previewImg, inner.firstChild);
        }

        let currentIdx = parseInt(item.dataset.currentSlide) || 0;
        if (currentIdx >= slides.length) currentIdx = 0;
        previewImg.src = slides[currentIdx].src;

        const durationSec = parseInt(item.dataset.duration) || 5;
        if (durationSec > 0) {
            item._slideInterval = setInterval(() => {
                let idx = parseInt(item.dataset.currentSlide) || 0;
                idx = (idx + 1) % slides.length;
                previewImg.src = slides[idx].src;
                item.dataset.currentSlide = idx;
                if (window._layoutManager) window._layoutManager.saveCurrentLayout();
            }, durationSec * 1000);
        }
    } else {
        if (previewImg) previewImg.remove();
        if (placeholder) placeholder.style.display = 'flex';
    }
    const counter = inner.querySelector('.slide-counter');
    if (counter) counter.innerText = `${slides.length} фото`;
}