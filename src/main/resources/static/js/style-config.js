export const FILTERS = [
    { value: 'none', label: 'Оригинал' },
    { value: 'grayscale(100%)', label: 'Ч/Б' },
    { value: 'sepia(100%)', label: 'Сепия' },
    { value: 'contrast(150%)', label: 'Контраст' },
    { value: 'brightness(120%)', label: 'Ярче' },
    { value: 'invert(100%)', label: 'Инверсия' },
    { value: 'blur(3px)', label: 'Размытие' },
    { value: 'hue-rotate(90deg)', label: 'Сдвиг цвета' }
];

export const BORDERS = [
    { value: 'none', label: 'Нет' },
    { value: '2px solid #000', label: 'Чёрная' },
    { value: '3px solid #4af', label: 'Синяя' },
    { value: '4px dashed #fff', label: 'Белая пунктирная' },
    { value: '5px double #4af', label: 'Двойная' }
];

export const SHADOWS = [
    { value: 'none', label: 'Нет' },
    { value: '0 10px 30px rgba(0,0,0,0.5)', label: 'Мягкая' },
    { value: '0 20px 60px rgba(0,0,0,0.8)', label: 'Глубокая' },
    { value: '0 0 25px #4af', label: 'Свечение' }
];

export const BASE_PRESETS = [
    { id: 'default', name: 'Оригинал', styles: { filter: 'none', border: 'none', shadow: 'none', radius: 0 } },
    { id: 'retro', name: 'Ретро', styles: { filter: 'sepia(100%) contrast(120%)', border: '4px solid #fff', shadow: '0 10px 30px rgba(0,0,0,0.5)', radius: 8 } },
    { id: 'bw', name: 'Ч/Б', styles: { filter: 'grayscale(100%) contrast(120%)', border: 'none', shadow: '0 5px 15px rgba(0,0,0,0.4)', radius: 0 } },
    { id: 'neon', name: 'Неон', styles: { filter: 'none', border: '2px solid #4af', shadow: '0 0 25px #4af', radius: 12 } },
    { id: 'vintage', name: 'Винтаж', styles: { filter: 'sepia(60%) brightness(90%)', border: '6px solid #f0e6d2', shadow: '0 20px 60px rgba(0,0,0,0.8)', radius: 0 } }
];