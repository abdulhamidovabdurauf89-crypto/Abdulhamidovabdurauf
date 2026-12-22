export interface SessionUser {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: 'student' | 'admin';
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutText: string;
  phone: string;
  email: string;
  telegram: string;
  instagram: string;
  address: string;
  workingHours: string;
  demoNotice: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: 'EDUVERSE',
  tagline: 'Smart Learning Center',
  heroBadge: "O‘quv markazi · Toshkent",
  heroTitle: "Kelajagingizni\nbugun shakllantiring.",
  heroSubtitle:
    "EDUVERSE — ingliz tili, IT, matematika va koreys tili yo‘nalishlarida zamonaviy ta’lim markazi. Kurslarga onlayn yoziling, shaxsiy kabinetda dars jadvali, online testlar va natijalaringizni kuzatib boring.",
  aboutTitle: "Oddiy o‘quv kursi emas — to‘liq raqamli ta’lim tizimi",
  aboutText:
    "EDUVERSE o‘quvchilarga nafaqat sifatli darslar, balki butun o‘quv jarayonini bitta platformada boshqarish imkonini beradi: kursga yozilish, dars jadvali, online testlar, uy vazifalari va davomat. Har bir o‘quvchi shaxsiy kabinetida o‘z natijalarini real vaqtda ko‘radi, o‘qituvchilar esa har bir o‘quvchining o‘zlashtirish darajasini nazorat qiladi.",
  phone: "+998 99 000 00 00",
  email: "info@ediverse.uz",
  telegram: "https://t.me/dasturchi_26",
  instagram: "https://instagram.com/dasturchi_26",
  address: "Toshkent shahri (demo manzil)",
  workingHours: "Dushanba – Shanba, 09:00 – 20:00",
  demoNotice:
    "EDUVERSE — DASTURCHI_26 portfoliosi uchun tayyorlangan namunaviy demo loyiha. Kurslar, narxlar va o‘qituvchilar ma’lumotlari namuna sifatida kiritilgan.",
};
