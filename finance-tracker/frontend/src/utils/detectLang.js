// Определяем язык по настройкам браузера
const SUPPORTED = ['ru', 'uk', 'en', 'de', 'fr', 'es'];

export function detectLanguage() {
  // Если уже выбран — используем его
  const saved = localStorage.getItem('ft_lang');
  if (saved && SUPPORTED.includes(saved)) return saved;

  // Читаем язык браузера (navigator.languages — массив предпочтений)
  const langs = navigator.languages || [navigator.language || 'en'];
  
  for (const lang of langs) {
    const code = lang.toLowerCase().split('-')[0]; // 'ru-RU' → 'ru'
    if (SUPPORTED.includes(code)) return code;
  }

  return 'en'; // fallback
}

export const LANG_OPTIONS = [
  { code: 'en', label: 'English',    flag: '🇬🇧' },
  { code: 'ru', label: 'Русский',    flag: '🇷🇺' },
  { code: 'uk', label: 'Українська', flag: '🇺🇦' },
  { code: 'de', label: 'Deutsch',    flag: '🇩🇪' },
  { code: 'fr', label: 'Français',   flag: '🇫🇷' },
  { code: 'es', label: 'Español',    flag: '🇪🇸' },
];