// templates.js
import { makeDraggableAndResizable, bringToFront } from './canvas.js';

export const TEMPLATES = [
    {
        id: 'empty',
        name: 'Пустой экран',
        items: [
            { type: 'header', style: { height: '10%', top: '0', left: '0', width: '100%' } }
        ]
    },
    {
        id: 'three-pdfs',
        name: 'Три PDF и медиа',
        items: [
            { type: 'header', style: { height: '10%', top: '0', left: '0', width: '100%' } },
            { type: 'pdf', style: { top: '12%', left: '1%', width: '31%', height: '38%' } },
            { type: 'pdf', style: { top: '12%', left: '34.5%', width: '31%', height: '38%' } },
            { type: 'pdf', style: { top: '12%', left: '68%', width: '31%', height: '38%' } },
            { type: 'slideshow', style: { top: '52%', left: '1%', width: '48%', height: '46%' } },
            { type: 'note', style: { top: '52%', left: '51%', width: '48%', height: '46%' } }
        ]
    },
    {
        id: 'dashboard',
        name: 'Дашборд',
        items: [
            { type: 'header', style: { height: '10%', top: '0', left: '0', width: '100%' } },
            { type: 'slideshow', style: { top: '12%', left: '1%', width: '48%', height: '62%' } },
            { type: 'pdf', style: { top: '12%', left: '51%', width: '48%', height: '29%' } },
            { type: 'pdf', style: { top: '43%', left: '51%', width: '48%', height: '31%' } },
            { type: 'note', style: { top: '76%', left: '1%', width: '48%', height: '22%' } },
            { type: 'note', style: { top: '76%', left: '51%', width: '48%', height: '22%' } }
        ]
    },
    {
        id: 'video-banner',
        name: 'Видео-баннер',
        items: [
            { type: 'header', style: { height: '10%', top: '0', left: '0', width: '100%' } },
            { type: 'video', style: { top: '12%', left: '1%', width: '98%', height: '50%' } },
            { type: 'note', style: { top: '64%', left: '1%', width: '48%', height: '34%' } },
            { type: 'slideshow', style: { top: '64%', left: '51%', width: '48%', height: '34%' } }
        ]
    }
];

export function initTemplates(canvas, layoutManager) {
    const templateSelect = document.getElementById('template-select');
    const btnApplyTemplate = document.getElementById('btn-apply-template');

    if (!templateSelect || !btnApplyTemplate) return;

    TEMPLATES.forEach(tpl => {
        const opt = document.createElement('option');
        opt.value = tpl.id;
        opt.innerText = tpl.name;
        templateSelect.appendChild(opt);
    });

    btnApplyTemplate.addEventListener('click', () => {
        const selectedId = templateSelect.value;
        if (!selectedId) return alert('Выберите шаблон');

        const template = TEMPLATES.find(t => t.id === selectedId);
        if (!template) return;
        if (!confirm('Применить шаблон? Текущий экран будет очищен.')) return;

        canvas.innerHTML = '';
        const propsEmpty = document.getElementById('props-empty');
        const propsBlock = document.getElementById('props-block');
        if (propsEmpty) propsEmpty.style.display = 'block';
        if (propsBlock) propsBlock.style.display = 'none';

        template.items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'canvas-item';
            el.dataset.type = item.type;
            el.dataset.angle = 0;

            // Применяем только координаты и размеры, оформление - в CSS
            if (item.style) Object.assign(el.style, item.style);

            if (item.type === 'header') {
                el.classList.add('header-item');
                el.dataset.titleSize = '20';
                el.dataset.clockSize = '14';

                el.innerHTML = `
                    <img src="/img/nornickel-full.png" alt="logo">
                    <div class="header-title-canvas">Шаблон</div>
                    <div class="header-clock-container">
                        <div class="header-date"></div>
                        <div class="header-time"></div>
                    </div>
                `;
                const dateEl = el.querySelector('.header-date');
                const timeEl = el.querySelector('.header-time');
                const tick = () => {
                    const now = new Date();
                    dateEl.innerText = now.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    timeEl.innerText = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
                };
                tick();
                el._clockInterval = setInterval(tick, 1000);

            } else if (item.type === 'pdf') {
                el.innerHTML = '<div class="template-placeholder pdf">PDF документ<br><span style="font-size:10px;opacity:0.7;">(Удалите и загрузите реальный)</span></div>';
            } else if (item.type === 'slideshow') {
                el.innerHTML = '<div class="template-placeholder slideshow">Слайдшоу</div>';
            } else if (item.type === 'note') {
                el.innerHTML = '<div class="template-placeholder note"><div class="note-text" contenteditable="true">Введите текст...</div></div>';
            } else if (item.type === 'image' || item.type === 'video') {
                el.innerHTML = `<div class="template-placeholder ${item.type}">${item.type === 'image' ? 'Фото' : 'Видео'}</div>`;
            }

            makeDraggableAndResizable(canvas, el);
            canvas.appendChild(el);
            bringToFront(canvas, el);
        });

        if (layoutManager.syncHeaderTitle) layoutManager.syncHeaderTitle();
        if (layoutManager.saveCurrentLayout) layoutManager.saveCurrentLayout();
        alert('Шаблон применен!');
    });
}