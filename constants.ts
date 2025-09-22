

export const CITIES = ['Diğer', 'Yurt Dışı', 'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdag', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak'];

export const LOAD_STATUSES = ['Bekliyor', 'Yükleniyor', 'Yolda', 'Teslim Edildi', 'Faturalandı', 'Ödendi', 'İptal'];
export const VEHICLE_TYPES = ['Çekici', 'Dorse', 'Kamyon', 'Kamyonet', 'Pilot'];
// FIX: Added EXPENSE_CATEGORIES export to be used across the application.
export const EXPENSE_CATEGORIES = ['Yakıt', 'Bakım', 'Otoyol', 'Personel', 'Yemek', 'Diğer'];

export const STATUS_COLORS: { [key: string]: string } = {
    'Bekliyor': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'Yükleniyor': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Yolda': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300',
    'Teslim Edildi': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Faturalandı': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    'Ödendi': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300',
    'İptal': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const INVOICE_STATUS_COLORS: { [key: string]: string } = {
    'Taslak': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    'Oluşturuldu': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'Gönderildi': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Ödendi': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'İptal': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const CONTACT_STATUSES: ('Aktif' | 'Beklemede' | 'Engelli' | 'İptal/Silinmiş')[] = ['Aktif', 'Beklemede', 'Engelli', 'İptal/Silinmiş'];

export const CONTACT_STATUS_COLORS: { [key: string]: string } = {
    'Aktif': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Beklemede': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Engelli': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    'İptal/Silinmiş': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const PERSONNEL_STATUSES: ('Aktif' | 'Beklemede' | 'Engelli' | 'Çıkışı Yapıldı')[] = ['Aktif', 'Beklemede', 'Engelli', 'Çıkışı Yapıldı'];

export const PERSONNEL_STATUS_COLORS: { [key: string]: string } = {
    'Aktif': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Beklemede': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Engelli': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    'Çıkışı Yapıldı': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const VEHICLE_STATUSES: ('Aktif' | 'Beklemede' | 'Pasif')[] = ['Aktif', 'Beklemede', 'Pasif'];

export const VEHICLE_STATUS_COLORS: { [key: string]: string } = {
    'Aktif': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Beklemede': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Pasif': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const MAINTENANCE_STATUSES: ('Taslak' | 'İşlemde' | 'Tamamlandı' | 'İptal')[] = ['Taslak', 'İşlemde', 'Tamamlandı', 'İptal'];

export const MAINTENANCE_STATUS_COLORS: { [key: string]: string } = {
    'Taslak': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    'İşlemde': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'Tamamlandı': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'İptal': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const EXPENSE_STATUSES: ('Taslak' | 'Onaylandı' | 'İptal Edildi')[] = ['Taslak', 'Onaylandı', 'İptal Edildi'];
export const EXPENSE_STATUS_COLORS: { [key: string]: string } = {
    'Taslak': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    'Onaylandı': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'İptal Edildi': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const FINANCIAL_ACCOUNT_STATUSES: ('Aktif' | 'Beklemede' | 'İptal')[] = ['Aktif', 'Beklemede', 'İptal'];
export const FINANCIAL_ACCOUNT_STATUS_COLORS: { [key: string]: string } = {
    'Aktif': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Beklemede': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'İptal': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const PERSONNEL_PAYMENT_STATUSES: ('Taslak' | 'Ödenecek' | 'Ödendi' | 'İptal')[] = ['Taslak', 'Ödenecek', 'Ödendi', 'İptal'];
export const PERSONNEL_PAYMENT_STATUS_COLORS: { [key: string]: string } = {
    'Taslak': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    'Ödenecek': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Ödendi': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'İptal': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const FUEL_LOG_STATUSES: ('Taslak' | 'Onaylandı' | 'Arşivlendi')[] = ['Taslak', 'Onaylandı', 'Arşivlendi'];
export const FUEL_LOG_STATUS_COLORS: { [key: string]: string } = {
    'Taslak': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    'Onaylandı': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Arşivlendi': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const DOCUMENT_STATUSES: ('Aktif' | 'Arşivlenmiş' | 'İptal Edilmiş')[] = ['Aktif', 'Arşivlenmiş', 'İptal Edilmiş'];
export const DOCUMENT_STATUS_COLORS: { [key: string]: string } = {
    'Aktif': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Arşivlenmiş': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    'İptal Edilmiş': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export const PROMISSORY_NOTE_STATUSES: ('Portföyde' | 'Tahsilde' | 'Ciro Edildi' | 'Ödendi' | 'Karşılıksız' | 'İptal')[] = ['Portföyde', 'Tahsilde', 'Ciro Edildi', 'Ödendi', 'Karşılıksız', 'İptal'];
export const PROMISSORY_NOTE_STATUS_COLORS: { [key: string]: string } = {
    'Portföyde': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'Tahsilde': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    'Ciro Edildi': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    'Ödendi': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Karşılıksız': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    'İptal': 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
};

// FIX: Added CITY_COORDINATES export for use in the tracking map.
export const CITY_COORDINATES: { [key: string]: [number, number] } = {
  'Adana': [37.00, 35.3213],
  'Adıyaman': [37.7648, 38.2763],
  'Afyonkarahisar': [38.7569, 30.5387],
  'Ağrı': [39.7191, 43.0503],
  'Amasya': [40.65, 35.8333],
  'Ankara': [39.9334, 32.8597],
  'Antalya': [36.8969, 30.7133],
  'Artvin': [41.1828, 41.8194],
  'Aydın': [37.838, 27.8456],
  'Balıkesir': [39.6541, 27.8806],
  'Bilecik': [40.1422, 29.9792],
  'Bingöl': [38.885, 40.4983],
  'Bitlis': [38.407, 42.1092],
  'Bolu': [40.735, 31.6094],
  'Burdur': [37.726, 30.2825],
  'Bursa': [40.1885, 29.061],
  'Çanakkale': [40.155, 26.4142],
  'Çankırı': [40.6, 33.6167],
  'Çorum': [40.549, 34.9542],
  'Denizli': [37.7833, 29.0944],
  'Diyarbakır': [37.9144, 40.2306],
  'Edirne': [41.6771, 26.5558],
  'Elazığ': [38.6748, 39.2225],
  'Erzincan': [39.75, 39.5],
  'Erzurum': [39.9095, 41.275],
  'Eskişehir': [39.7667, 30.5256],
  'Gaziantep': [37.0662, 37.3833],
  'Giresun': [40.9175, 38.3927],
  'Gümüşhane': [40.4603, 39.475],
  'Hakkari': [37.5744, 43.7408],
  'Hatay': [36.2023, 36.1602],
  'Isparta': [37.7642, 30.5519],
  'Mersin': [36.8121, 34.6415],
  'İstanbul': [41.0082, 28.9784],
  'İzmir': [38.4237, 27.1428],
  'Kars': [40.6014, 43.0953],
  'Kastamonu': [41.3769, 33.7767],
  'Kayseri': [38.7333, 35.4833],
  'Kırklareli': [41.735, 27.225],
  'Kırşehir': [39.1467, 34.1639],
  'Kocaeli': [40.8533, 29.8815],
  'Konya': [37.8746, 32.4932],
  'Kütahya': [39.4206, 29.9803],
  'Malatya': [38.3552, 38.3095],
  'Manisa': [38.6191, 27.4289],
  'Kahramanmaraş': [37.5753, 36.9228],
  'Mardin': [37.3122, 40.7445],
  'Muğla': [37.2154, 28.3636],
  'Muş': [38.7483, 41.4925],
  'Nevşehir': [38.6247, 34.7145],
  'Niğde': [37.9667, 34.6833],
  'Ordu': [40.9861, 37.8794],
  'Rize': [41.0201, 40.5234],
  'Sakarya': [40.773, 30.3948],
  'Samsun': [41.2867, 36.33],
  'Siirt': [37.9333, 41.9333],
  'Sinop': [42.0286, 35.1539],
  'Sivas': [39.7477, 37.0179],
  'Tekirdağ': [40.9781, 27.5117],
  'Tokat': [40.3235, 36.5522],
  'Trabzon': [41.0027, 39.7168],
  'Tunceli': [39.1061, 39.5484],
  'Şanlıurfa': [37.1674, 38.7957],
  'Uşak': [38.6823, 29.4082],
  'Van': [38.5019, 43.373],
  'Yozgat': [39.82, 34.8083],
  'Zonguldak': [41.4564, 31.7987],
  'Aksaray': [38.3687, 34.037],
  'Bayburt': [40.2551, 40.2246],
  'Karaman': [37.1811, 33.2222],
  'Kırıkkale': [39.8466, 33.5153],
  'Batman': [37.8812, 41.1351],
  'Şırnak': [37.5175, 42.4594],
  'Bartın': [41.6344, 32.3375],
  'Ardahan': [41.1105, 42.7022],
  'Iğdır': [39.9205, 44.045],
  'Yalova': [40.6554, 29.2766],
  'Karabük': [41.2062, 32.6204],
  'Kilis': [36.7167, 37.1167],
  'Osmaniye': [37.0746, 36.2464],
  'Düzce': [40.8438, 31.1565],
  'Yurt Dışı': [48.8566, 2.3522],
  'Diğer': [39.9334, 32.8597]
};

export const USER_STATUSES: ('Aktif' | 'Pasif' | 'Beklemede')[] = ['Aktif', 'Pasif', 'Beklemede'];

export const USER_STATUS_COLORS: { [key: string]: string } = {
    'Aktif': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'Pasif': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    'Beklemede': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
};
