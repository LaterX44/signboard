import { makeDraggableAndResizable, bringToFront } from './canvas.js';

export function createNoteOnCanvas(canvas) {
    const item = document.createElement('div');
    item.className = 'canvas-item note-item';
    item.dataset.type = 'note';
    item.dataset.angle = 0;
    item.dataset.fontSize = '20';

    item.style.width = '30%';
    item.style.height = '20%';
    item.style.left = '10%';
    item.style.top = '20%';
    item.style.padding = '2%';
    item.style.boxSizing = 'border-box';
    item.style.backgroundColor = '#FFF9C4';
    item.style.boxShadow = '2px 4px 10px rgba(0,0,0,0.3)';
    item.style.borderRadius = '2px';

    const scale = (canvas.clientHeight || 1080) / 1080;

    const inner = document.createElement('div');
    inner.className = 'item-inner';
    inner.style.display = 'flex';
    inner.style.flexDirection = 'column';
    inner.style.boxSizing = 'border-box';

    const textArea = document.createElement('div');
    textArea.className = 'note-text';
    textArea.contentEditable = 'true';
    textArea.style.width = '100%';
    textArea.style.height = '100%';
    textArea.style.outline = 'none';
    textArea.style.fontFamily = 'Tahoma, sans-serif';
    textArea.style.color = '#333';
    textArea.style.overflow = 'auto';
    textArea.style.cursor = 'text';
    textArea.style.fontSize = (20 * scale) + 'px';
    textArea.innerText = 'Введите текст...';

    textArea.addEventListener('focus', function () {
        if (this.innerText === 'Введите текст...') this.innerText = '';
    });
    textArea.addEventListener('blur', function () {
        if (this.innerText.trim() === '') this.innerText = 'Введите текст...';
    });
    textArea.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.canvas-item').forEach(el => el.classList.remove('selected'));
        item.classList.add('selected');
        const event = new MouseEvent('mousedown', { bubbles: true, clientX: e.clientX, clientY: e.clientY });
        canvas.dispatchEvent(event);
    });

    inner.appendChild(textArea);
    item.appendChild(inner);

    makeDraggableAndResizable(canvas, item);
    canvas.appendChild(item);
    bringToFront(canvas, item);

    setTimeout(() => textArea.focus(), 100);
    return item;
}