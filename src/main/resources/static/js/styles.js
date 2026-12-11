import { FILTERS, BORDERS, SHADOWS, BASE_PRESETS } from './style-config.js';

export function applyStyles(item, styles) {
    item.dataset.styles = JSON.stringify(styles);
    const media = item.querySelector('.item-inner img, .item-inner video');
    if (media) media.style.filter = styles.filter || 'none';

    item.style.border = (styles.border && styles.border !== 'none') ? styles.border : 'none';
    item.style.borderRadius = (styles.radius || 0) + 'px';
    item.style.overflow = 'hidden';
    item.style.boxShadow = (styles.shadow && styles.shadow !== 'none') ? styles.shadow : 'none';
}

export function initStyleControls(canvas) {
    const panel = document.getElementById('effects-settings');
    if (!panel) return;

    const els = {
        filter: document.getElementById('prop-filter'),
        border: document.getElementById('prop-border'),
        shadow: document.getElementById('prop-shadow'),
        radius: document.getElementById('prop-radius'),
        presetList: document.getElementById('preset-list'),
        btnSave: document.getElementById('btn-save-preset')
    };

    function fillSelect(selectEl, items) {
        if (!selectEl) return;
        selectEl.innerHTML = items.map(i => `<option value="${i.value}">${i.label}</option>`).join('');
    }
    fillSelect(els.filter, FILTERS);
    fillSelect(els.border, BORDERS);
    fillSelect(els.shadow, SHADOWS);

    let customPresets = JSON.parse(localStorage.getItem('customPresets') || '[]');

    function getSelected() {
        return document.querySelector('.canvas-item.selected');
    }

    function syncFields(styles) {
        if (els.filter) els.filter.value = styles.filter || 'none';
        if (els.border) els.border.value = styles.border || 'none';
        if (els.shadow) els.shadow.value = styles.shadow || 'none';
        if (els.radius) els.radius.value = styles.radius || 0;
    }

    function renderPresets() {
        if (!els.presetList) return;
        els.presetList.innerHTML = '';
        const all = [...BASE_PRESETS, ...customPresets];

        all.forEach(preset => {
            const btn = document.createElement('button');
            btn.className = 'btn';
            btn.innerText = preset.name;
            btn.style.cssText = 'padding: 4px 8px; font-size: 11px; flex: 1 1 auto; min-width: 60px;';

            btn.onclick = () => {
                const selected = getSelected();
                if (!selected) return;
                applyStyles(selected, preset.styles);
                syncFields(preset.styles);
            };

            if (preset.id.startsWith('custom_')) {
                btn.oncontextmenu = (e) => {
                    e.preventDefault();
                    if (confirm(`Удалить пресет "${preset.name}"?`)) {
                        customPresets = customPresets.filter(p => p.id !== preset.id);
                        localStorage.setItem('customPresets', JSON.stringify(customPresets));
                        renderPresets();
                    }
                };
            }
            els.presetList.appendChild(btn);
        });
    }

    function pushChanges() {
        const selected = getSelected();
        if (!selected) return;
        const styles = JSON.parse(selected.dataset.styles || '{}');
        styles.filter = els.filter ? els.filter.value : 'none';
        styles.border = els.border ? els.border.value : 'none';
        styles.shadow = els.shadow ? els.shadow.value : 'none';
        styles.radius = els.radius ? (parseFloat(els.radius.value) || 0) : 0;
        applyStyles(selected, styles);
    }

    [els.filter, els.border, els.shadow].forEach(el => el?.addEventListener('change', pushChanges));
    if (els.radius) els.radius.addEventListener('input', pushChanges);

    if (els.btnSave) {
        els.btnSave.onclick = () => {
            const selected = getSelected();
            if (!selected) return alert('Выберите элемент');
            const name = prompt("Название стиля:");
            if (!name) return;
            customPresets.push({ id: 'custom_' + Date.now(), name, styles: JSON.parse(selected.dataset.styles || '{}') });
            localStorage.setItem('customPresets', JSON.stringify(customPresets));
            renderPresets();
        };
    }

    renderPresets();

    return {
        syncFromItem(item) {
            panel.style.display = 'flex';
            syncFields(JSON.parse(item.dataset.styles || '{}'));
        },
        hide() { panel.style.display = 'none'; }
    };
}