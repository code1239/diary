import type { Locale } from "./schemas";

const tr = {
  app: { name: "Defter", tagline: "Kişisel günlüğün" },
  common: {
    save: "Kaydet", saving: "Kaydediliyor…", saved: "Kaydedildi", saveFailed: "Kaydedilemedi",
    cancel: "Vazgeç", delete: "Sil", edit: "Düzenle", back: "Geri", close: "Kapat",
    loading: "Yükleniyor…", retry: "Tekrar dene", search: "Ara", clear: "Temizle",
    apply: "Uygula", yes: "Evet", no: "Hayır", optional: "isteğe bağlı", today: "Bugün",
    untitled: "Başlıksız", offline: "İnternet bağlantısı yok", somethingWrong: "Bir şeyler ters gitti",
    confirm: "Emin misin?", showTable: "Tablo olarak göster",
  },
  nav: {
    entries: "Girdiler", calendar: "Takvim", stats: "İstatistik", settings: "Ayarlar",
    trash: "Çöp kutusu", users: "Kullanıcılar", newEntry: "Yeni girdi",
  },
  auth: {
    login: "Giriş yap", logout: "Çıkış yap", email: "E-posta", password: "Şifre",
    loginTitle: "Tekrar hoş geldin", loginSubtitle: "Defterine giriş yap",
    inviteOnly: "Hesaplar davetle açılır. Hesabın yoksa yöneticiden iste.",
    changePasswordTitle: "Şifreni değiştir",
    mustChangePassword: "Devam etmeden önce geçici şifreni kendi şifrenle değiştir.",
    currentPassword: "Mevcut şifre", newPassword: "Yeni şifre", confirmPassword: "Yeni şifre (tekrar)",
    passwordsDontMatch: "Şifreler aynı değil", passwordChanged: "Şifren değiştirildi",
    passwordHint: "En az 8 karakter",
  },
  entry: {
    titlePlaceholder: "Başlık", bodyPlaceholder: "Bugün neler oldu?",
    date: "Tarih", mood: "Ruh hali", noMood: "Mood yok", tags: "Etiketler",
    addTag: "Etiket ekle", words: "{n} kelime", deleteConfirm: "Bu girdi çöp kutusuna taşınacak.",
    movedToTrash: "Girdi çöp kutusuna taşındı", undo: "Geri al",
    empty: "Henüz girdi yok", emptyHint: "İlk girdini yazmak için “Yeni girdi”ye dokun.",
    noResults: "Aramana uyan girdi yok", futureDate: "Gelecek bir tarih seçilemez",
    draftRestored: "Kaydedilmemiş taslağın geri yüklendi", older: "Daha eski girdiler",
    format: { bold: "Kalın", italic: "İtalik", strike: "Üstü çizili", h2: "Başlık", h3: "Alt başlık", bulletList: "Madde listesi", orderedList: "Numaralı liste", undo: "Geri al", redo: "Yinele" },
  },
  filters: {
    title: "Filtreler", text: "Metin", tags: "Etiketler", dateRange: "Tarih aralığı",
    from: "Başlangıç", to: "Bitiş", moodRange: "Mood aralığı", any: "Hepsi", reset: "Filtreleri sıfırla",
  },
  calendar: { noEntries: "Bu gün için girdi yok", entriesCount: "{n} girdi", write: "Bu güne yaz" },
  stats: {
    totalEntries: "Toplam girdi", totalWords: "Toplam kelime", daysWritten: "Yazılan gün",
    currentStreak: "Güncel seri", longestStreak: "En uzun seri", averageMood: "Ortalama mood",
    days: "{n} gün", moodOverTime: "Zaman içinde mood", moodDistribution: "Mood dağılımı",
    range30: "30 gün", range90: "90 gün", range365: "1 yıl", noMoodData: "Bu aralıkta mood verisi yok",
  },
  trash: {
    title: "Çöp kutusu", hint: "Silinen girdiler 30 gün sonra kalıcı olarak silinir.",
    restore: "Geri yükle", deleteForever: "Kalıcı sil", empty: "Çöp kutusu boş",
    deleteForeverConfirm: "Bu girdi kalıcı olarak silinecek. Geri alınamaz.",
    daysLeft: "{n} gün kaldı",
  },
  settings: {
    profile: "Profil", name: "Ad", language: "Dil", theme: "Tema",
    themeSystem: "Sisteme uy", themeLight: "Açık", themeDark: "Koyu",
    security: "Güvenlik", changePassword: "Şifre değiştir",
    appLock: "Uygulama kilidi", appLockHint: "Açılışta parmak izi veya cihaz PIN'i iste",
    appLockUnavailable: "Bu cihazda biyometrik kilit veya ekran kilidi ayarlı değil",
    reminder: "Günlük hatırlatma", reminderHint: "Her gün seçtiğin saatte yazmanı hatırlatır",
    reminderTime: "Hatırlatma saati", reminderTitle: "Defter", reminderBody: "Bugün neler oldu? Birkaç satır yaz.",
    notificationsDenied: "Bildirim izni verilmedi",
    export: "Dışa aktar", exportJson: "JSON yedek", exportMarkdown: "Markdown", exportPdf: "PDF",
    exportHint: "Tüm girdilerini indir",
    about: "Hakkında", version: "Sürüm",
  },
  lock: { title: "Defter kilitli", unlock: "Kilidi aç", prompt: "Defterini açmak için doğrula" },
  admin: {
    users: "Kullanıcılar", addUser: "Kullanıcı ekle", temporaryPassword: "Geçici şifre",
    role: "Rol", roleAdmin: "Yönetici", roleUser: "Kullanıcı", active: "Aktif", inactive: "Pasif",
    deactivate: "Pasifleştir", activate: "Aktifleştir", resetPassword: "Şifre sıfırla",
    userCreated: "Kullanıcı eklendi. Geçici şifreyi kendisine ilet.",
    mustChange: "Şifre değiştirmeli", you: "sen",
    newTemporaryPassword: "Yeni geçici şifre",
  },
  errors: {
    invalid_credentials: "E-posta veya şifre hatalı",
    too_many_attempts: "Çok fazla deneme. Birkaç dakika sonra tekrar dene.",
    unauthorized: "Oturumun sona erdi, tekrar giriş yap",
    forbidden: "Bu işlem için yetkin yok",
    not_found: "Bulunamadı",
    validation: "Girilen bilgileri kontrol et",
    email_taken: "Bu e-posta zaten kayıtlı",
    wrong_password: "Mevcut şifre hatalı",
    future_date: "Gelecek bir tarih seçilemez",
    cannot_change_self: "Kendi hesabını pasifleştiremez veya rolünü değiştiremezsin",
    network: "Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.",
    server: "Sunucu hatası, tekrar dene",
  },
  export: { title: "Defter", exportedAt: "Dışa aktarma: {date}", mood: "Mood: {n}/10" },
};

type Messages = typeof tr;
type DeepString<T> = { [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

const en: DeepString<Messages> = {
  app: { name: "Defter", tagline: "Your personal journal" },
  common: {
    save: "Save", saving: "Saving…", saved: "Saved", saveFailed: "Couldn't save",
    cancel: "Cancel", delete: "Delete", edit: "Edit", back: "Back", close: "Close",
    loading: "Loading…", retry: "Try again", search: "Search", clear: "Clear",
    apply: "Apply", yes: "Yes", no: "No", optional: "optional", today: "Today",
    untitled: "Untitled", offline: "No internet connection", somethingWrong: "Something went wrong",
    confirm: "Are you sure?", showTable: "Show as table",
  },
  nav: {
    entries: "Entries", calendar: "Calendar", stats: "Stats", settings: "Settings",
    trash: "Trash", users: "Users", newEntry: "New entry",
  },
  auth: {
    login: "Sign in", logout: "Sign out", email: "Email", password: "Password",
    loginTitle: "Welcome back", loginSubtitle: "Sign in to your journal",
    inviteOnly: "Accounts are invite-only. Ask the admin if you don't have one.",
    changePasswordTitle: "Change your password",
    mustChangePassword: "Replace your temporary password with your own before continuing.",
    currentPassword: "Current password", newPassword: "New password", confirmPassword: "New password (again)",
    passwordsDontMatch: "Passwords don't match", passwordChanged: "Password changed",
    passwordHint: "At least 8 characters",
  },
  entry: {
    titlePlaceholder: "Title", bodyPlaceholder: "What happened today?",
    date: "Date", mood: "Mood", noMood: "No mood", tags: "Tags",
    addTag: "Add tag", words: "{n} words", deleteConfirm: "This entry will be moved to the trash.",
    movedToTrash: "Entry moved to trash", undo: "Undo",
    empty: "No entries yet", emptyHint: "Tap “New entry” to write your first one.",
    noResults: "No entries match your search", futureDate: "You can't pick a future date",
    draftRestored: "Your unsaved draft was restored", older: "Older entries",
    format: { bold: "Bold", italic: "Italic", strike: "Strikethrough", h2: "Heading", h3: "Subheading", bulletList: "Bullet list", orderedList: "Numbered list", undo: "Undo", redo: "Redo" },
  },
  filters: {
    title: "Filters", text: "Text", tags: "Tags", dateRange: "Date range",
    from: "From", to: "To", moodRange: "Mood range", any: "Any", reset: "Reset filters",
  },
  calendar: { noEntries: "No entries on this day", entriesCount: "{n} entries", write: "Write for this day" },
  stats: {
    totalEntries: "Total entries", totalWords: "Total words", daysWritten: "Days written",
    currentStreak: "Current streak", longestStreak: "Longest streak", averageMood: "Average mood",
    days: "{n} days", moodOverTime: "Mood over time", moodDistribution: "Mood distribution",
    range30: "30 days", range90: "90 days", range365: "1 year", noMoodData: "No mood data in this range",
  },
  trash: {
    title: "Trash", hint: "Deleted entries are permanently removed after 30 days.",
    restore: "Restore", deleteForever: "Delete forever", empty: "Trash is empty",
    deleteForeverConfirm: "This entry will be permanently deleted. This can't be undone.",
    daysLeft: "{n} days left",
  },
  settings: {
    profile: "Profile", name: "Name", language: "Language", theme: "Theme",
    themeSystem: "System", themeLight: "Light", themeDark: "Dark",
    security: "Security", changePassword: "Change password",
    appLock: "App lock", appLockHint: "Ask for fingerprint or device PIN when opening",
    appLockUnavailable: "No biometrics or screen lock is set up on this device",
    reminder: "Daily reminder", reminderHint: "Reminds you to write every day at the time you pick",
    reminderTime: "Reminder time", reminderTitle: "Defter", reminderBody: "What happened today? Write a few lines.",
    notificationsDenied: "Notification permission was not granted",
    export: "Export", exportJson: "JSON backup", exportMarkdown: "Markdown", exportPdf: "PDF",
    exportHint: "Download all your entries",
    about: "About", version: "Version",
  },
  lock: { title: "Defter is locked", unlock: "Unlock", prompt: "Verify to open your journal" },
  admin: {
    users: "Users", addUser: "Add user", temporaryPassword: "Temporary password",
    role: "Role", roleAdmin: "Admin", roleUser: "User", active: "Active", inactive: "Inactive",
    deactivate: "Deactivate", activate: "Activate", resetPassword: "Reset password",
    userCreated: "User added. Share the temporary password with them.",
    mustChange: "Must change password", you: "you",
    newTemporaryPassword: "New temporary password",
  },
  errors: {
    invalid_credentials: "Wrong email or password",
    too_many_attempts: "Too many attempts. Try again in a few minutes.",
    unauthorized: "Your session expired, please sign in again",
    forbidden: "You don't have permission to do that",
    not_found: "Not found",
    validation: "Please check what you entered",
    email_taken: "This email is already registered",
    wrong_password: "Current password is wrong",
    future_date: "You can't pick a future date",
    cannot_change_self: "You can't deactivate yourself or change your own role",
    network: "Couldn't reach the server. Check your internet connection.",
    server: "Server error, please try again",
  },
  export: { title: "Defter", exportedAt: "Exported: {date}", mood: "Mood: {n}/10" },
};

export const messages = { tr, en } as const;
export type { Messages };

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
type Paths<T> = { [K in keyof T]: T[K] extends string ? K : Join<K, Paths<T[K]>> }[keyof T];
export type MessageKey = Paths<Messages>;

export type Translator = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function createTranslator(locale: Locale): Translator {
  const dict = messages[locale] ?? messages.tr;
  return (key, vars) => {
    let v: unknown = dict;
    for (const part of key.split(".")) v = (v as Record<string, unknown> | undefined)?.[part];
    let s = typeof v === "string" ? v : key;
    if (vars) for (const [k, val] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(val));
    return s;
  };
}

/** Translates an API error code, falling back to the generic server error. */
export function errorMessage(t: Translator, code: string | undefined): string {
  const key = `errors.${code}` as MessageKey;
  const s = t(key);
  return s === key ? t("errors.server") : s;
}

/** Picks tr/en from an Accept-Language header or a device locale string. */
export function pickLocale(input: string | null | undefined): Locale {
  if (!input) return "tr";
  const first = input.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("en") ? "en" : "tr";
}
