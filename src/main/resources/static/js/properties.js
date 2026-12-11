import { moveLayer } from './canvas.js';
import { updateSlideshowPreview } from './canvas.js';
import { uploadFileToServer } from './api.js';
import { initStyleControls } from './styles.js';

export function initProperties(canvas) {
    const styleControls = initStyleControls(canvas);

    const propsEmpty = document.getElementById('props-empty');
    const propsBlock = document.getElementById('props-block');

    const slideshowSettings = document.getElementById('slideshow-settings');
    const propSlideDuration = document.getElementById('prop-slide-duration');
    const slideList = document.getElementById('slide-list');

    const noteSettings = document.getElementById('note-settings');
    const propNoteFontSize = document.getElementById('prop-note-font-size');

    const headerSettings = document.getElementById('header-settings');
    const propHeaderTitleSize = document.getElementById('prop-header-title-size');
    const propHeaderClockSize = document.getElementById('prop-header-clock-size');

    const pdfSettings = document.getElementById('pdf-settings');
    const propPdfAuto = document.getElementById('prop-pdf-auto');

    const btnDelete = document.getElementById('btn-delete');
    const btnLayerUp = document.getElementById('btn-layer-up');
    const btnLayerDown = document.getElementById('btn-layer-down');
    const btnAddSlide = document.getElementById('btn-add-slide');
    const slideshowFileInput = document.getElementById('slideshow-file-input');

    // Scale для 1-в-1 с дисплеем
    function getScale() {
        return (canvas.clientHeight || 1080) / 1080;
    }

    function noteBasePx(v) {
        const s = String(v == null ? '' : v);
        if (!s) return 20;
        if (s.includes('vh')) return Math.round(parseFloat(s) * 10.8) || 20;
        return parseFloat(s) || 20;
    }


    function renderSlideList(item) {
        if (!slideList) return;
        slideList.innerHTML = '';
        const slides = JSON.parse(item.dataset.slides || "[]");
        slides.forEach((slide, index) => {
            const row = document.createElement('div');
            row.className = 'slide-item-row';
            row.innerHTML = `<span>Фото ${index + 1}</span><button data-index="${index}">Удалить</button>`;
            row.querySelector('button').addEventListener('click', (e) => {
                e.stopPropagation();
                slides.splice(index, 1);
                item.dataset.slides = JSON.stringify(slides);
                updateSlideshowPreview(item);
                renderSlideList(item);
            });
            slideList.appendChild(row);
        });
    }

    // ===== ВЫБОР ЭЛЕМЕНТА (только чтение значений и показ панелей) =====
    canvas.addEventListener('mousedown', (e) => {
        const item = e.target.closest('.canvas-item');
        if (!item) {
            if (propsEmpty) propsEmpty.style.display = 'block';
            if (propsBlock) propsBlock.style.display = 'none';
            if (styleControls) styleControls.hide();
            if (noteSettings) noteSettings.style.display = 'none';
            if (headerSettings) headerSettings.style.display = 'none';
            if (slideshowSettings) slideshowSettings.style.display = 'none';
            if (pdfSettings) pdfSettings.style.display = 'none';
            document.querySelectorAll('.canvas-item').forEach(el => el.classList.remove('selected'));
            return;
        }
        if (propsEmpty) propsEmpty.style.display = 'none';
        if (propsBlock) propsBlock.style.display = 'flex';
        if (styleControls) styleControls.syncFromItem(item);

        if (item.dataset.type === 'note') {
            if (noteSettings) noteSettings.style.display = 'flex';
            if (propNoteFontSize) {
                const raw = String(item.dataset.fontSize || '');
                const n = parseFloat(raw);
                const base = (raw && !raw.includes('vh') && isFinite(n) && n > 0) ? n : 20;
                item.dataset.fontSize = base;
                propNoteFontSize.value = base;
                const tEl = item.querySelector('.note-text');
                if (tEl) tEl.style.fontSize = (base * getScale()) + 'px';
            }
        } else if (noteSettings) {
            noteSettings.style.display = 'none';
        }

        if (item.dataset.type === 'pdf') {
            if (pdfSettings) pdfSettings.style.display = 'flex';
            if (propPdfAuto) propPdfAuto.value = parseFloat(item.dataset.pdfAutoMs) || 10;
        } else if (pdfSettings) {
            pdfSettings.style.display = 'none';
        }

        if (item.dataset.type === 'slideshow') {
            if (slideshowSettings) slideshowSettings.style.display = 'flex';
            if (propSlideDuration) propSlideDuration.value = item.dataset.duration || 5;
            renderSlideList(item);
        } else if (slideshowSettings) {
            slideshowSettings.style.display = 'none';
        }

        if (item.dataset.type === 'header') {
            if (headerSettings) headerSettings.style.display = 'flex';
            if (propHeaderTitleSize) propHeaderTitleSize.value = parseFloat(item.dataset.titleSize) || 20;
            if (propHeaderClockSize) propHeaderClockSize.value = parseFloat(item.dataset.clockSize) || 14;
        } else if (headerSettings) {
            headerSettings.style.display = 'none';
        }
    });

    // ===== ОБРАБОТЧИКИ (добавляются ОДИН раз, вне mousedown) =====

    // Заметка — размер шрифта
    if (propNoteFontSize) {
        propNoteFontSize.addEventListener('input', (e) => {
            const selected = document.querySelector('.canvas-item.selected');
            if (!selected || selected.dataset.type !== 'note') return;
            const textEl = selected.querySelector('.note-text');
            if (!textEl) return;
            const px = parseFloat(e.target.value) || 20;
            const sc = getScale();
            textEl.style.fontSize = (px * sc) + 'px';
            selected.dataset.fontSize = px;
            if (window._layoutManager) window._layoutManager.saveCurrentLayout();
        });
    }

    // PDF — время смены страницы
    if (propPdfAuto) {
        propPdfAuto.addEventListener('input', (e) => {
            const selected = document.querySelector('.canvas-item.selected');
            if (!selected || selected.dataset.type !== 'pdf') return;
            const sec = parseFloat(e.target.value) || 10;
            selected.dataset.pdfAutoMs = sec;
            if (window._layoutManager) window._layoutManager.saveCurrentLayout();
        });
    }

    // Слайдшоу — длительность
    if (propSlideDuration) {
        propSlideDuration.addEventListener('input', (e) => {
            const selected = document.querySelector('.canvas-item.selected');
            if (!selected || selected.dataset.type !== 'slideshow') return;
            selected.dataset.duration = e.target.value;
            updateSlideshowPreview(selected);
            if (window._layoutManager) window._layoutManager.saveCurrentLayout();
        });
    }

    // Шапка — размер названия
    if (propHeaderTitleSize) {
        propHeaderTitleSize.addEventListener('input', (e) => {
            const selected = document.querySelector('.canvas-item.selected');
            if (!selected || selected.dataset.type !== 'header') return;
            const titleEl = selected.querySelector('.header-title-canvas');
            if (!titleEl) return;
            const px = parseFloat(e.target.value) || 20;
            const sc = getScale();
            titleEl.style.fontSize = (px * sc) + 'px';
            selected.dataset.titleSize = px;
            if (window._layoutManager) window._layoutManager.saveCurrentLayout();
        });
    }

    // Шапка — размер часов
    if (propHeaderClockSize) {
        propHeaderClockSize.addEventListener('input', (e) => {
            const selected = document.querySelector('.canvas-item.selected');
            if (!selected || selected.dataset.type !== 'header') return;
            const timeEl = selected.querySelector('.header-time');
            const dateEl = selected.querySelector('.header-date');
            const px = parseFloat(e.target.value) || 14;
            const sc = getScale();
            if (timeEl) timeEl.style.fontSize = (px * sc) + 'px';
            if (dateEl) dateEl.style.fontSize = (Math.max(8, px - 4) * sc) + 'px';
            selected.dataset.clockSize = px;
            if (window._layoutManager) window._layoutManager.saveCurrentLayout();
        });
    }

    // Слои
    if (btnLayerUp) btnLayerUp.addEventListener('click', () => {
        const selected = document.querySelector('.canvas-item.selected');
        if (selected) moveLayer(canvas, selected, 'up');
    });
    if (btnLayerDown) btnLayerDown.addEventListener('click', () => {
        const selected = document.querySelector('.canvas-item.selected');
        if (selected) moveLayer(canvas, selected, 'down');
    });

    // Удаление
    if (btnDelete) {
        btnDelete.addEventListener('click', () => {
            const selected = document.querySelector('.canvas-item.selected');
            if (selected) {
                selected.remove();
                if (propsEmpty) propsEmpty.style.display = 'block';
                if (propsBlock) propsBlock.style.display = 'none';
                if (styleControls) styleControls.hide();
                if (noteSettings) noteSettings.style.display = 'none';
                if (headerSettings) headerSettings.style.display = 'none';
                if (slideshowSettings) slideshowSettings.style.display = 'none';
                if (pdfSettings) pdfSettings.style.display = 'none';
            }
        });
    }

    // Слайдшоу — добавление фото
    if (btnAddSlide) {
        btnAddSlide.addEventListener('click', () => slideshowFileInput.click());
        slideshowFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const overlay = document.getElementById('upload-overlay');
            if (overlay) overlay.style.display = 'flex';

            try {
                const path = await uploadFileToServer(file);
                const selected = document.querySelector('.canvas-item.selected');
                if (!selected) return;
                let slides = JSON.parse(selected.dataset.slides || "[]");
                slides.push({ src: path, duration: 5 });
                selected.dataset.slides = JSON.stringify(slides);
                updateSlideshowPreview(selected);
                renderSlideList(selected);
            } catch (err) { console.error("Ошибка загрузки", err); }
            finally {
                slideshowFileInput.value = '';
                if (overlay) overlay.style.display = 'none';
            }
        });
    }

    return {
        reset() {
            if (propsEmpty) propsEmpty.style.display = 'block';
            if (propsBlock) propsBlock.style.display = 'none';
            if (styleControls) styleControls.hide();
            if (noteSettings) noteSettings.style.display = 'none';
            if (headerSettings) headerSettings.style.display = 'none';
            if (slideshowSettings) slideshowSettings.style.display = 'none';
            if (pdfSettings) pdfSettings.style.display = 'none';
        }
    };
}