/**
 * i18n scaffold.
 * Default locale is Uzbek (Latin). Russian and English can be added later by
 * filling in the `ru` / `en` dictionaries and registering them in `LOCALES`;
 * components read strings through `useT()` so no markup changes are needed.
 */
export type Locale = 'uz' | 'ru' | 'en';

export const LOCALES: Record<Locale, { label: string; enabled: boolean }> = {
  uz: { label: "O‘zbekcha", enabled: true },
  ru: { label: 'Русский', enabled: false },
  en: { label: 'English', enabled: false },
};

const uz = {
  nav: {
    home: 'Bosh sahifa',
    courses: 'Kurslar',
    teachers: 'O‘qituvchilar',
    tests: 'Online testlar',
    about: 'Biz haqimizda',
    contact: 'Bog‘lanish',
    login: 'Kirish',
    dashboard: 'Kabinet',
    order: 'Ro‘yxatdan o‘tish',
  },
  common: {
    loading: 'Yuklanmoqda…',
    error: 'Xatolik yuz berdi',
    retry: 'Qayta urinish',
    save: 'Saqlash',
    cancel: 'Bekor qilish',
    delete: 'O‘chirish',
    edit: 'Tahrirlash',
    add: 'Qo‘shish',
    close: 'Yopish',
    demo: 'Demo',
    back: 'Orqaga',
  },
} as const;

type Dictionary = typeof uz;

const ru: Partial<Dictionary> = {};
const en: Partial<Dictionary> = {};

export const DICTIONARIES: Record<Locale, Partial<Dictionary>> = { uz, ru, en };

export function getDictionary(locale: Locale): Dictionary {
  return { ...uz, ...(DICTIONARIES[locale] as Dictionary) };
}

export function useT() {
  const locale: Locale = 'uz';
  return { locale, t: getDictionary(locale) };
}
