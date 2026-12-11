export function exportCanvasLayout(canvas) {
    const items = [];
    canvas.querySelectorAll('.canvas-item').forEach(el => {
        items.push({
            type: el.dataset.type,
            style: el.getAttribute('style') || '',
            dataset: { ...el.dataset }
        });
    });
    return items;
}

export function clearCanvas(canvas) {
    canvas.innerHTML = '';
}

export function importCanvasLayout(canvas, layoutData) {
    clearCanvas(canvas);
    layoutData.forEach(data => {
        const el = document.createElement('div');
        el.className = 'canvas-item';
        el.setAttribute('style', data.style);

        Object.keys(data.dataset).forEach(key => {
            el.dataset[key] = data.dataset[key];
        });

        if (data.type === 'image' || data.type === 'video') {
            const src = data.dataset.src || '';
            const media = document.createElement(data.type === 'image' ? 'img' : 'video');
            media.src = src;
            if (data.type === 'video') {
                media.autoplay = true; media.loop = true; media.muted = true;
            }
            const inner = document.createElement('div');
            inner.className = 'item-inner';
            inner.appendChild(media);
            el.appendChild(inner);
        }
        canvas.appendChild(el);
    });
}