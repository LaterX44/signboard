import { bringToFront } from './canvas.js';


export function createHeaderOnCanvas(canvas, titleText = 'Название компании') {
    const item = document.createElement('div');
    item.className = 'canvas-item header-item';
    item.dataset.type = 'header';
    item.dataset.angle = 0;

    item.style.width = '100%';
    item.style.height = '10%';
    item.style.left = '0';
    item.style.top = '0';
    item.style.backgroundColor = '#ffffff';
    item.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
    item.style.display = 'flex';
    item.style.alignItems = 'center';
    item.style.justifyContent = 'space-between';
    item.style.padding = '0 2%';
    item.style.boxSizing = 'border-box';
    item.style.zIndex = '100';

    const scale = (canvas.clientHeight || 1080) / 1080;
    const titleSizePx = Math.max(14, 20 * scale);
    const clockSizePx = Math.max(10, 14 * scale);
    const dateSizePx = Math.max(8, clockSizePx * 0.8);

    item.dataset.titleSize = '20';
    item.dataset.clockSize = '14';

    const logo = document.createElement('img');
    logo.src = '/img/nornickel-full.png';
    logo.style.height = '50%';
    logo.style.width = 'auto';
    logo.style.pointerEvents = 'none';

    const title = document.createElement('div');
    title.className = 'header-title-canvas';
    title.contentEditable = 'false';
    title.innerText = titleText;
    title.style.fontSize = titleSizePx + 'px';
    title.style.fontWeight = 'bold';
    title.style.color = '#333';
    title.style.textAlign = 'center';
    title.style.flex = '1';
    title.style.margin = '0 2%';
    title.style.pointerEvents = 'none';
    title.style.userSelect = 'none';

    const clockContainer = document.createElement('div');
    clockContainer.className = 'header-clock-container';
    clockContainer.style.display = 'flex';
    clockContainer.style.flexDirection = 'column';
    clockContainer.style.alignItems = 'flex-end';
    clockContainer.style.justifyContent = 'center';
    clockContainer.style.lineHeight = '1.2';

    const dateEl = document.createElement('div');
    dateEl.className = 'header-date';
    dateEl.style.fontSize = dateSizePx + 'px';
    dateEl.style.color = '#888';
    dateEl.style.fontVariantNumeric = 'tabular-nums';

    const timeEl = document.createElement('div');
    timeEl.className = 'header-time';
    timeEl.style.fontSize = clockSizePx + 'px';
    timeEl.style.color = '#333';
    timeEl.style.fontWeight = 'bold';
    timeEl.style.fontVariantNumeric = 'tabular-nums';

    clockContainer.appendChild(dateEl);
    clockContainer.appendChild(timeEl);

    const updateClock = () => {
        const now = new Date();
        dateEl.innerText = now.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
        timeEl.innerText = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    };

    item.appendChild(logo);
    item.appendChild(title);
    item.appendChild(clockContainer);

    canvas.appendChild(item);
    updateClock();
    item._clockInterval = setInterval(updateClock, 1000);
    bringToFront(canvas, item);

    //  Выделение шапки по клику
    item.addEventListener('mousedown', (e) => {
        document.querySelectorAll('.canvas-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
    });

    return item;
}