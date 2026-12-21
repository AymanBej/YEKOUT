export const locales = ["fr", "en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

export const localeNames: Record<Locale, string> = {
  fr: "FR",
  en: "EN",
  ar: "عربي",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

const fr = {
  slogan: "Précieuse comme un yekout.",
  tagline: "Broches brodées main en cristal, perles et sequins · Sfax, Tunisie",
  comingSoon: "Notre boutique en ligne arrive très bientôt.",
  followUs: "Suivez nos créations sur Instagram",
  nav: { home: "Accueil", catalog: "Catalogue", about: "À propos", admin: "Espace admin" },
  footer: { rights: "Tous droits réservés." },
  admin: {
    loginTitle: "Espace admin",
    loginSubtitle: "Connectez-vous pour gérer la boutique.",
    email: "Adresse email",
    password: "Mot de passe",
    signIn: "Se connecter",
    signingIn: "Connexion…",
    signOut: "Se déconnecter",
    invalid: "Email ou mot de passe incorrect.",
    notConfirmed: "Ce compte n'est pas encore confirmé (cochez « Auto Confirm User » dans Supabase).",
    badConfig: "La clé Supabase du site est incorrecte : vérifiez les variables dans Cloudflare.",
    unreachable: "Impossible de joindre la base de données : vérifiez l'adresse Supabase ou votre connexion.",
    tooMany: "Trop de tentatives. Patientez quelques minutes puis réessayez.",
    unknownError: "Erreur inattendue",
    notAdmin: "Ce compte n'a pas accès à l'espace admin.",
    checking: "Vérification de l'accès…",
    notConfigured:
      "Le site n'est pas encore relié à la base de données (variables Supabase manquantes).",
    dashboard: "Tableau de bord",
    welcome: "Bienvenue",
    statNew: "Nouvelles commandes",
    statInProgress: "Commandes en cours",
    statRevenue: "Chiffre d'affaires du mois",
    statProducts: "Produits en ligne",
    nextSteps: "La gestion des produits et des commandes arrive aux étapes suivantes.",
    currency: "DT",
  },
};

type Dict = typeof fr;

const en: Dict = {
  slogan: "Precious like a yekout.",
  tagline: "Hand-embroidered crystal, pearl and sequin brooches · Sfax, Tunisia",
  comingSoon: "Our online shop is coming very soon.",
  followUs: "Follow our creations on Instagram",
  nav: { home: "Home", catalog: "Shop", about: "About", admin: "Admin" },
  footer: { rights: "All rights reserved." },
  admin: {
    loginTitle: "Admin area",
    loginSubtitle: "Sign in to manage the shop.",
    email: "Email address",
    password: "Password",
    signIn: "Sign in",
    signingIn: "Signing in…",
    signOut: "Sign out",
    invalid: "Incorrect email or password.",
    notConfirmed: "This account is not confirmed yet.",
    badConfig: "The site's Supabase key is incorrect: check the Cloudflare variables.",
    unreachable: "Cannot reach the database: check the Supabase address or your connection.",
    tooMany: "Too many attempts. Please wait a few minutes and try again.",
    unknownError: "Unexpected error",
    notAdmin: "This account does not have admin access.",
    checking: "Checking access…",
    notConfigured: "The site is not connected to the database yet (missing Supabase settings).",
    dashboard: "Dashboard",
    welcome: "Welcome",
    statNew: "New orders",
    statInProgress: "Orders in progress",
    statRevenue: "Revenue this month",
    statProducts: "Products online",
    nextSteps: "Product and order management arrive in the next steps.",
    currency: "TND",
  },
};

const ar: Dict = {
  slogan: "ثمينة كالياقوت.",
  tagline: "دبابيس مطرّزة يدويًا بالكريستال واللؤلؤ والترتر · صفاقس، تونس",
  comingSoon: "متجرنا الإلكتروني قادم قريبًا جدًا.",
  followUs: "تابعوا إبداعاتنا على إنستغرام",
  nav: { home: "الرئيسية", catalog: "المتجر", about: "من نحن", admin: "لوحة الإدارة" },
  footer: { rights: "جميع الحقوق محفوظة." },
  admin: {
    loginTitle: "لوحة الإدارة",
    loginSubtitle: "سجّل الدخول لإدارة المتجر.",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    signIn: "تسجيل الدخول",
    signingIn: "جارٍ تسجيل الدخول…",
    signOut: "تسجيل الخروج",
    invalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    notConfirmed: "هذا الحساب غير مؤكَّد بعد.",
    badConfig: "مفتاح Supabase الخاص بالموقع غير صحيح: تحقّق من متغيرات Cloudflare.",
    unreachable: "تعذّر الاتصال بقاعدة البيانات: تحقّق من عنوان Supabase أو من اتصالك.",
    tooMany: "محاولات كثيرة. انتظر بضع دقائق ثم أعد المحاولة.",
    unknownError: "خطأ غير متوقع",
    notAdmin: "هذا الحساب لا يملك صلاحية الدخول إلى لوحة الإدارة.",
    checking: "جارٍ التحقق من الصلاحية…",
    notConfigured: "الموقع غير مرتبط بقاعدة البيانات بعد (إعدادات Supabase ناقصة).",
    dashboard: "لوحة التحكم",
    welcome: "مرحبًا",
    statNew: "طلبات جديدة",
    statInProgress: "طلبات قيد المعالجة",
    statRevenue: "رقم معاملات الشهر",
    statProducts: "منتجات معروضة",
    nextSteps: "إدارة المنتجات والطلبات ستأتي في المراحل القادمة.",
    currency: "د.ت",
  },
};

const dictionaries: Record<Locale, Dict> = { fr, en, ar };

export function getDict(locale: Locale): Dict {
  return dictionaries[locale];
}

export type { Dict };
