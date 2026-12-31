import ArchiveOrderModal from "./ArchiveOrderModal";
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import './AdminDashboard.css';

const API_URL = 'http://localhost:3000/api';
function getMedicineImageUrl(imageUrl) {
  if (!imageUrl) return '';

  const cleanPath = String(imageUrl).trim();

  if (/^https?:\/\//i.test(cleanPath)) {
    return cleanPath;
  }

  const BACKEND_URL = 'http://localhost:3000';

  return `${BACKEND_URL}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
}
const LOW_STOCK_LIMIT = 10;
const EXPIRY_WARNING_DAYS = 30;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const translations = {
  English: {
    dashboard: 'Dashboard',
    medicines: 'Medicines',
    orders: 'Orders',
    reports: 'Sales Reports',
    profile: 'My Profile',
    settings: 'Settings',
    about: 'About',
    logout: 'Logout',
    back: 'Back to Store',
    welcome: 'Welcome back',
    totalOrders: 'Total Orders',
    pending: 'Pending Orders',
    delivered: 'Delivered Orders',
    orderValue: 'Order Value',
    totalMedicines: 'Total Medicines',
    recentOrders: 'Recent Orders',
    medicineManagement: 'Medicine Management',
    addMedicine: 'Add New Medicine',
    editMedicine: 'Edit Medicine',
    medicineName: 'Medicine name',
    genericName: 'Generic name',
    category: 'Category',
    description: 'Description',
    price: 'Price in ETB',
    stock: 'Stock quantity',
    imageUrl: 'Image URL (optional)',
    prescription: 'Requires prescription',
    save: 'Save Medicine',
    update: 'Update Medicine',
    cancel: 'Cancel',
    search: 'Search medicines...',
    available: 'Available Medicines',
    customerOrders: 'Customer Orders',
    customer: 'Customer',
    phone: 'Phone',
    address: 'Address',
    total: 'Total',
    status: 'Status',
    orderedMedicines: 'Ordered Medicines',
    noOrders: 'No orders found.',
    noMedicines: 'No medicines found.',
    uploadPhoto: 'Upload Profile Picture',
    changePhoto: 'Change Picture',
    name: 'Name',
    email: 'Email',
    role: 'Role',
    language: 'Dashboard Language',
    currency: 'Currency',
    system: 'System',
    saveSettings: 'Save Settings',
    project: 'Project',
    refresh: 'Refresh',
    login: 'Login',
    adminLogin: 'Administrator Login',
    password: 'Password',
    signIn: 'Sign in to manage your pharmacy',
    signingIn: 'Signing in...',
    edit: 'Edit',
    delete: 'Delete',
    actions: 'Actions',
    inventory: 'Medicine Inventory',
    profileInfo: 'Administrator Information',
    chooseLanguage: 'Choose your preferred language',
    aboutTitle: 'About Haramaya Pharmacy',
    aboutText: 'An online medicine ordering and pharmacy management system.',
    dashboardSubtitle: 'Here is what is happening in your pharmacy today.',
    add: 'Add Medicine',
    clear: 'Clear Form',
    noImage: 'No profile picture selected',
    quantity: 'Quantity'
  },

  'Afaan Oromo': {
    dashboard: 'Gabatee Hojii',
    medicines: 'Qorichoota',
    orders: 'Ajajoota',
    profile: 'Piroofaayilii Koo',
    settings: 'Qindaa’ina',
    about: 'Waa’ee',
    logout: 'Ba’i',
    back: 'Gara Daldalaatti Deebi’i',
    welcome: 'Baga nagaan deebitan',
    totalOrders: 'Ajajoota Waliigalaa',
    pending: 'Ajajoota Eegan',
    delivered: 'Ajajoota Geessan',
    orderValue: 'Gatii Ajajoota',
    totalMedicines: 'Qorichoota Waliigalaa',
    recentOrders: 'Ajajoota Dhiyeenyaa',
    medicineManagement: 'Bulchiinsa Qorichaa',
    addMedicine: 'Qoricha Haaraa Dabali',
    editMedicine: 'Qoricha Sirreessi',
    medicineName: 'Maqaa qorichaa',
    genericName: 'Maqaa waliigalaa',
    category: 'Ramaddii',
    description: 'Ibsa',
    price: 'Gatii ETB',
    stock: 'Baay’ina kuusaa',
    imageUrl: 'URL suuraa (filannoo)',
    prescription: 'Ajaja ogeessaa barbaada',
    save: 'Qoricha Olkaa’i',
    update: 'Qoricha Haaromsi',
    cancel: 'Dhiisi',
    search: 'Qoricha barbaadi...',
    available: 'Qorichoota Jiran',
    customerOrders: 'Ajajoota Maamiltootaa',
    customer: 'Maamila',
    phone: 'Bilbila',
    address: 'Teessoo',
    total: 'Waliigala',
    status: 'Haala',
    orderedMedicines: 'Qorichoota Ajajaman',
    noOrders: 'Ajajni hin jiru.',
    noMedicines: 'Qorichi hin jiru.',
    uploadPhoto: 'Suuraa Piroofaayilii Olkaa’i',
    changePhoto: 'Suuraa Jijjiiri',
    name: 'Maqaa',
    email: 'Imeelii',
    role: 'Gahee',
    language: 'Afaan Gabatee Hojii',
    currency: 'Maallaqa',
    system: 'Sirna',
    saveSettings: 'Qindaa’ina Olkaa’i',
    project: 'Pirojektii',
    refresh: 'Haaromsi',
    login: 'Seeni',
    adminLogin: 'Seensa Bulchaa',
    password: 'Jecha iccitii',
    signIn: 'Mana qorichaa bulchuuf seeni',
    signingIn: 'Seenaa jira...',
    edit: 'Sirreessi',
    delete: 'Haqi',
    actions: 'Gochaalee',
    inventory: 'Kuusaa Qorichaa',
    profileInfo: 'Odeeffannoo Bulchaa',
    chooseLanguage: 'Afaan barbaadde filadhu',
    aboutTitle: 'Waa’ee Haramaya Pharmacy',
    aboutText: 'Sirna ajaja qorichaa fi bulchiinsa mana qorichaa.',
    dashboardSubtitle: 'Haala hojii mana qorichaa kee ilaali.',
    add: 'Qoricha Dabali',
    clear: 'Unka Qulqulleessi',
    noImage: 'Suuraan piroofaayilii hin filatamne',
    quantity: 'Baay’ina'
  },

  Amharic: {
    dashboard: 'ዳሽቦርድ',
    medicines: 'መድሃኒቶች',
    orders: 'ትዕዛዞች',
    profile: 'የእኔ መገለጫ',
    settings: 'ቅንብሮች',
    about: 'ስለ ፕሮጀክቱ',
    logout: 'ውጣ',
    back: 'ወደ መደብር ተመለስ',
    welcome: 'እንኳን ደህና መጡ',
    totalOrders: 'ጠቅላላ ትዕዛዞች',
    pending: 'በመጠባበቅ ላይ',
    delivered: 'የተላኩ ትዕዛዞች',
    orderValue: 'የትዕዛዝ ዋጋ',
    totalMedicines: 'ጠቅላላ መድሃኒቶች',
    recentOrders: 'የቅርብ ጊዜ ትዕዛዞች',
    medicineManagement: 'የመድሃኒት አስተዳደር',
    addMedicine: 'አዲስ መድሃኒት ጨምር',
    editMedicine: 'መድሃኒት አስተካክል',
    medicineName: 'የመድሃኒት ስም',
    genericName: 'አጠቃላይ ስም',
    category: 'ምድብ',
    description: 'መግለጫ',
    price: 'ዋጋ በ ETB',
    stock: 'የክምችት ብዛት',
    imageUrl: 'የምስል URL (አማራጭ)',
    prescription: 'የሐኪም ትእዛዝ ያስፈልጋል',
    save: 'መድሃኒት አስቀምጥ',
    update: 'መድሃኒት አዘምን',
    cancel: 'ሰርዝ',
    search: 'መድሃኒት ፈልግ...',
    available: 'ያሉ መድሃኒቶች',
    customerOrders: 'የደንበኞች ትዕዛዞች',
    customer: 'ደንበኛ',
    phone: 'ስልክ',
    address: 'አድራሻ',
    total: 'ጠቅላላ',
    status: 'ሁኔታ',
    orderedMedicines: 'የታዘዙ መድሃኒቶች',
    noOrders: 'ምንም ትዕዛዝ የለም።',
    noMedicines: 'ምንም መድሃኒት አልተገኘም።',
    uploadPhoto: 'የመገለጫ ፎቶ ጫን',
    changePhoto: 'ፎቶ ቀይር',
    name: 'ስም',
    email: 'ኢሜይል',
    role: 'ሚና',
    language: 'የዳሽቦርድ ቋንቋ',
    currency: 'ምንዛሬ',
    system: 'ስርዓት',
    saveSettings: 'ቅንብሮችን አስቀምጥ',
    project: 'ፕሮጀክት',
    refresh: 'አድስ',
    login: 'ግባ',
    adminLogin: 'የአስተዳዳሪ መግቢያ',
    password: 'የይለፍ ቃል',
    signIn: 'ፋርማሲዎን ለማስተዳደር ይግቡ',
    signingIn: 'በመግባት ላይ...',
    edit: 'አስተካክል',
    delete: 'ሰርዝ',
    actions: 'ተግባራት',
    inventory: 'የመድሃኒት ክምችት',
    profileInfo: 'የአስተዳዳሪ መረጃ',
    chooseLanguage: 'የሚፈልጉትን ቋንቋ ይምረጡ',
    aboutTitle: 'ስለ ሀረማያ ፋርማሲ',
    aboutText: 'የመድሃኒት ማዘዣ እና የፋርማሲ አስተዳደር ስርዓት።',
    dashboardSubtitle: 'የፋርማሲዎን የዛሬ ሁኔታ ይመልከቱ።',
    add: 'መድሃኒት ጨምር',
    clear: 'ቅጹን አጽዳ',
    noImage: 'የመገለጫ ፎቶ አልተመረጠም',
    quantity: 'ብዛት'
  },

  Somali: {
    dashboard: 'Bogga Maamulka',
    medicines: 'Daawooyinka',
    orders: 'Dalabaadka',
    profile: 'Astaantayda',
    settings: 'Dejinta',
    about: 'Ku saabsan',
    logout: 'Ka bax',
    back: 'Ku noqo dukaanka',
    welcome: 'Soo dhowow',
    totalOrders: 'Wadarta Dalabaadka',
    pending: 'Dalabaadka Sugaya',
    delivered: 'Dalabaadka La Geeyay',
    orderValue: 'Qiimaha Dalabaadka',
    totalMedicines: 'Wadarta Daawooyinka',
    recentOrders: 'Dalabaadyadii Ugu Dambeeyay',
    medicineManagement: 'Maamulka Daawooyinka',
    addMedicine: 'Ku dar Daawo Cusub',
    editMedicine: 'Wax ka beddel Daawada',
    medicineName: 'Magaca daawada',
    genericName: 'Magaca guud',
    category: 'Qaybta',
    description: 'Sharaxaad',
    price: 'Qiimaha ETB',
    stock: 'Tirada kaydka',
    imageUrl: 'URL sawirka (ikhtiyaari)',
    prescription: 'Warqad dhakhtar ayaa loo baahan yahay',
    save: 'Kaydi Daawada',
    update: 'Cusboonaysii Daawada',
    cancel: 'Jooji',
    search: 'Raadi daawooyinka...',
    available: 'Daawooyinka La Hayo',
    customerOrders: 'Dalabaadka Macaamiisha',
    customer: 'Macmiil',
    phone: 'Telefoon',
    address: 'Cinwaan',
    total: 'Wadarta',
    status: 'Xaalad',
    orderedMedicines: 'Daawooyinka La Dalbaday',
    noOrders: 'Dalabyo lama helin.',
    noMedicines: 'Daawooyin lama helin.',
    uploadPhoto: 'Soo geli Sawirka Profile-ka',
    changePhoto: 'Beddel Sawirka',
    name: 'Magac',
    email: 'Iimayl',
    role: 'Doorka',
    language: 'Luqadda Dashboard-ka',
    currency: 'Lacagta',
    system: 'Nidaamka',
    saveSettings: 'Kaydi Dejinta',
    project: 'Mashruuca',
    refresh: 'Cusboonaysii',
    login: 'Gal',
    adminLogin: 'Gelitaanka Maamulaha',
    password: 'Furaha sirta',
    signIn: 'Gal si aad u maamusho farmashiyaha',
    signingIn: 'Wuu galayaa...',
    edit: 'Wax ka beddel',
    delete: 'Tirtir',
    actions: 'Ficillo',
    inventory: 'Kaydka Daawooyinka',
    profileInfo: 'Macluumaadka Maamulaha',
    chooseLanguage: 'Dooro luqadda aad rabto',
    aboutTitle: 'Ku saabsan Haramaya Pharmacy',
    aboutText: 'Nidaam dalbashada daawooyinka iyo maamulka farmashiyaha.',
    dashboardSubtitle: 'Halkan ka eeg xaaladda farmashiyahaaga maanta.',
    add: 'Ku dar Daawo',
    clear: 'Nadiifi Foomka',
    noImage: 'Sawir profile ah lama dooran',
    quantity: 'Tirada'
  },

  Arabic: {
    dashboard: 'لوحة التحكم',
    medicines: 'الأدوية',
    orders: 'الطلبات',
    profile: 'ملفي الشخصي',
    settings: 'الإعدادات',
    about: 'حول النظام',
    logout: 'تسجيل الخروج',
    back: 'العودة إلى المتجر',
    welcome: 'مرحباً بعودتك',
    totalOrders: 'إجمالي الطلبات',
    pending: 'الطلبات المعلقة',
    delivered: 'الطلبات المسلمة',
    orderValue: 'قيمة الطلبات',
    totalMedicines: 'إجمالي الأدوية',
    recentOrders: 'أحدث الطلبات',
    medicineManagement: 'إدارة الأدوية',
    addMedicine: 'إضافة دواء جديد',
    editMedicine: 'تعديل الدواء',
    medicineName: 'اسم الدواء',
    genericName: 'الاسم العلمي',
    category: 'الفئة',
    description: 'الوصف',
    price: 'السعر بالبر',
    stock: 'كمية المخزون',
    imageUrl: 'رابط الصورة (اختياري)',
    prescription: 'يتطلب وصفة طبية',
    save: 'حفظ الدواء',
    update: 'تحديث الدواء',
    cancel: 'إلغاء',
    search: 'ابحث عن الأدوية...',
    available: 'الأدوية المتوفرة',
    customerOrders: 'طلبات العملاء',
    customer: 'العميل',
    phone: 'الهاتف',
    address: 'العنوان',
    total: 'الإجمالي',
    status: 'الحالة',
    orderedMedicines: 'الأدوية المطلوبة',
    noOrders: 'لا توجد طلبات.',
    noMedicines: 'لم يتم العثور على أدوية.',
    uploadPhoto: 'تحميل صورة الملف الشخصي',
    changePhoto: 'تغيير الصورة',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    role: 'الدور',
    language: 'لغة لوحة التحكم',
    currency: 'العملة',
    system: 'النظام',
    saveSettings: 'حفظ الإعدادات',
    project: 'المشروع',
    refresh: 'تحديث',
    login: 'دخول',
    adminLogin: 'دخول المسؤول',
    password: 'كلمة المرور',
    signIn: 'سجل الدخول لإدارة الصيدلية',
    signingIn: 'جارٍ تسجيل الدخول...',
    edit: 'تعديل',
    delete: 'حذف',
    actions: 'الإجراءات',
    inventory: 'مخزون الأدوية',
    profileInfo: 'معلومات المسؤول',
    chooseLanguage: 'اختر لغتك المفضلة',
    aboutTitle: 'حول صيدلية هرمايا',
    aboutText: 'نظام لطلب الأدوية وإدارة الصيدلية عبر الإنترنت.',
    dashboardSubtitle: 'إليك حالة الصيدلية اليوم.',
    add: 'إضافة دواء',
    clear: 'مسح النموذج',
    noImage: 'لم يتم اختيار صورة',
    quantity: 'الكمية'
  }
};

const initialMedicineForm = {
  name: '',
  generic_name: '',
  category: '',
  description: '',
  price_etb: '',
  stock_quantity: '',
  image_url: '',
  requires_prescription: false,
  expiry_date: '',
  dosage_instructions: ''
};

function AdminDashboard({ onBack }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminRole, setAdminRole] = useState('');

  const [orders, setOrders] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [liveOrderAlert, setLiveOrderAlert] = useState(null);
  const [liveOrderCount, setLiveOrderCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showArchivedOrders, setShowArchivedOrders] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [selectedArchiveOrder, setSelectedArchiveOrder] = useState(null);

  const [payments, setPayments] = useState([]);
  const [paymentNotes, setPaymentNotes] = useState({});
  const [paymentBusyId, setPaymentBusyId] = useState(null);
  const [paymentReceiptPreview, setPaymentReceiptPreview] = useState('');
  const [receivingAccounts, setReceivingAccounts] = useState([]);
  const [accountBusyId, setAccountBusyId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const [editingId, setEditingId] = useState(null);
  const [language, setLanguage] = useState('English');
  const [activePage, setActivePage] = useState('Dashboard');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('haramaya-admin-theme') === 'dark');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  const [profilePicture, setProfilePicture] = useState('');
  const [medicineSearch, setMedicineSearch] = useState('');
  const [prescriptionPreview, setPrescriptionPreview] = useState('');
  const [prescriptionNotes, setPrescriptionNotes] = useState({});
  const [prescriptionBusyId, setPrescriptionBusyId] = useState(null);

  const [medicineForm, setMedicineForm] = useState({
    ...initialMedicineForm
  });

  // NEW: MEDICINE IMAGE UPLOAD STATE
  const [medicineImage, setMedicineImage] = useState(null);
  const [medicineImagePreview, setMedicineImagePreview] = useState('');

  const t = translations[language] || translations.English;
  const isArabic = language === 'Arabic';

  const statuses = [
    'Pending',
    'Confirmed',
    'Processing',
    'Delivered',
    'Cancelled'
  ];

  const pendingOrders = orders.filter(
    order => order.order_status === 'Pending'
  ).length;

  const deliveredOrders = orders.filter(
    order => order.order_status === 'Delivered'
  ).length;

  const confirmedOrders = orders.filter(
    order => order.order_status === 'Confirmed'
  ).length;

  const processingOrders = orders.filter(
    order => order.order_status === 'Processing'
  ).length;

  const cancelledOrders = orders.filter(
    order => order.order_status === 'Cancelled'
  ).length;

  const totalSales = orders
    .filter(order => order.order_status !== 'Cancelled')
    .reduce(
      (total, order) => total + Number(order.total_amount || 0),
      0
    );

  // REPORT ANALYTICS
  const bestSellingMedicines = Object.values(
    orders
      .filter(order => order.order_status !== 'Cancelled')
      .reduce((summary, order) => {
        (order.items || []).forEach(item => {
          const id = item.product_id || item.name || item.product_name || 'unknown';

          if (!summary[id]) {
            summary[id] = {
              id,
              name: item.product_name || item.name || 'Medicine',
              quantity: 0,
              revenue: 0
            };
          }

          const quantity = Number(item.quantity || 0);
          summary[id].quantity += quantity;
          summary[id].revenue += quantity * Number(item.unit_price || 0);
        });

        return summary;
      }, {})
  ).sort((a, b) => b.quantity - a.quantity);

  const statusSummary = [
    { label: 'Pending', count: pendingOrders },
    { label: 'Confirmed', count: confirmedOrders },
    { label: 'Processing', count: processingOrders },
    { label: 'Delivered', count: deliveredOrders },
    { label: 'Cancelled', count: cancelledOrders }
  ];

  // INVENTORY ALERTS
  const lowStockMedicines = medicines.filter(medicine => {
    const quantity = Number(medicine.stock_quantity || 0);
    return quantity > 0 && quantity <= LOW_STOCK_LIMIT;
  });

  const outOfStockMedicines = medicines.filter(
    medicine => Number(medicine.stock_quantity || 0) <= 0
  );

  const normalStockCount = medicines.filter(
    medicine => Number(medicine.stock_quantity || 0) > LOW_STOCK_LIMIT
  ).length;

  // Persist the administrator's appearance preference.
  useEffect(() => {
    localStorage.setItem('haramaya-admin-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Export current records without changing or depending on backend endpoints.
  function exportCsv(filename, rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      showMessage('There is no data to export.', 'info');
      return;
    }
    const headers = Object.keys(rows[0]);
    const escapeCsv = value => {
      const text = value == null ? '' : String(value);
      return `\"${text.replace(/\"/g, '\"\"')}\"`;
    };
    const csv = [headers.map(escapeCsv).join(','), ...rows.map(row => headers.map(key => escapeCsv(row[key])).join(','))].join('\r\n');
    const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showMessage('CSV report exported successfully.');
  }

  const filteredOrders = orders.filter(order => {
    const query = orderSearch.trim().toLowerCase();
    const matchesSearch = !query || [order.order_id, order.customer_name, order.phone, order.delivery_address]
      .some(value => String(value || '').toLowerCase().includes(query));
    const matchesStatus = orderStatusFilter === 'All' || String(order.order_status || 'Pending') === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // MEDICINE EXPIRY DATE CALCULATIONS
  function getExpiryInfo(expiryDate) {
    if (!expiryDate) return null;

    const dateText = String(expiryDate).slice(0, 10);
    const parts = dateText.split('-').map(Number);

    if (
      parts.length !== 3 ||
      !parts[0] ||
      !parts[1] ||
      !parts[2]
    ) {
      return null;
    }

    const expiryTime = Date.UTC(
      parts[0],
      parts[1] - 1,
      parts[2]
    );

    const today = new Date();

    const todayTime = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    return {
      date: dateText,
      days: Math.ceil((expiryTime - todayTime) / 86400000)
    };
  }

  const expiredMedicines = medicines.filter(medicine => {
    const expiry = getExpiryInfo(medicine.expiry_date);
    return expiry !== null && expiry.days < 0;
  });

  const expiringSoonMedicines = medicines.filter(medicine => {
    const expiry = getExpiryInfo(medicine.expiry_date);

    return (
      expiry !== null &&
      expiry.days >= 0 &&
      expiry.days <= EXPIRY_WARNING_DAYS
    );
  });

  const expiryAlertCount =
    expiredMedicines.length + expiringSoonMedicines.length;

  const totalInventoryAlerts =
    lowStockMedicines.length +
    outOfStockMedicines.length +
    expiryAlertCount;

  const filteredMedicines = medicines.filter(medicine => {
    const searchText = medicineSearch.toLowerCase();

    return (
      (medicine.name || '').toLowerCase().includes(searchText) ||
      (medicine.generic_name || '').toLowerCase().includes(searchText) ||
      (medicine.category || '').toLowerCase().includes(searchText)
    );
  });

  // CENTRAL NOTIFICATION SYSTEM
  // Every action uses this function so success and error messages look consistent.
  function showMessage(text, type = 'success') {
    setMessage(text);
    setMessageType(type);
  }

  // Automatically dismiss notifications after a short time.
  useEffect(() => {
    if (!message) return undefined;

    const notificationTimer = setTimeout(() => {
      setMessage('');
    }, 4500);

    return () => clearTimeout(notificationTimer);
  }, [message]);

  // OPEN AND CLOSE THE CUSTOM ARCHIVE ORDER MODAL
  function openArchiveModal(order) {
    setSelectedArchiveOrder(order);
    setShowArchiveModal(true);
    showMessage(`Confirm archiving order #${order.order_id}.`, 'info');
  }

  function closeArchiveModal() {
    setShowArchiveModal(false);
    setSelectedArchiveOrder(null);
  }

  // LOGIN
  async function login(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      if (!data.user || !data.token) {
        throw new Error('Invalid login response from server.');
      }

      if (!['admin', 'pharmacist'].includes(data.user.role)) {
        throw new Error('Admin or pharmacist account required.');
      }

      setToken(data.token);
      setAdminName(
        data.user.full_name || data.user.name || 'Administrator'
      );
      setAdminRole(data.user.role);
      setActivePage('Dashboard');

      await Promise.all([
        loadOrders(data.token),
        loadMedicines(),
        loadPayments(data.token),
        ...(data.user.role === 'admin'
          ? [loadReceivingAccounts(data.token)]
          : [])
      ]);

    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  // LOGOUT
  function logout() {
    if (paymentReceiptPreview) {
      URL.revokeObjectURL(paymentReceiptPreview);
    }

    if (prescriptionPreview) {
      URL.revokeObjectURL(prescriptionPreview);
    }

    if (medicineImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(medicineImagePreview);
    }

    setToken('');
    setEmail('');
    setPassword('');
    setAdminName('');
    setAdminRole('');
    setOrders([]);
    setMedicines([]);
    setPayments([]);
    setReceivingAccounts([]);
    setAccountBusyId(null);
    setPaymentNotes({});
    setPaymentBusyId(null);
    setPaymentReceiptPreview('');
    setPrescriptionPreview('');
    setPrescriptionNotes({});
    setPrescriptionBusyId(null);
    setEditingId(null);
    setMedicineForm({ ...initialMedicineForm });
    setMedicineImage(null);
    setMedicineImagePreview('');
    setActivePage('Dashboard');
    setMessage('');
  }

  // LOAD ORDERS
  async function loadOrders(authToken = token, archived = showArchivedOrders) {
    try {
      const response = await fetch(`${API_URL}/orders${archived ? '?archived=true' : ''}`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load orders');
      }

      setOrders(
        Array.isArray(data) ? data : data.orders || []
      );

    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // LOAD PAYMENTS
  async function loadPayments(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/payments`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load payments.');
      }

      setPayments(
        Array.isArray(data) ? data : data.payments || []
      );

    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // LOAD RECEIVING ACCOUNTS (ADMIN ONLY)
  async function loadReceivingAccounts(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/payments/accounts/admin`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Could not load receiving accounts.');
      }
      setReceivingAccounts(Array.isArray(data) ? data : []);
    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // SAVE RECEIVING ACCOUNT
  async function saveReceivingAccount(account) {
    if (!String(account.account_number || '').trim()) {
      showMessage('Please enter a receiving account number.', 'error');
      return;
    }

    setAccountBusyId(account.account_id);
    try {
      const response = await fetch(
        `${API_URL}/payments/accounts/${account.account_id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            account_name: account.account_name || '',
            account_number: String(account.account_number).trim(),
            account_holder: account.account_holder || '',
            is_active: Boolean(Number(account.is_active))
          })
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Could not update account.');
      }
      showMessage(`${account.payment_method} receiving account saved successfully.`);
      await loadReceivingAccounts();
    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setAccountBusyId(null);
    }
  }

  function handleReceivingAccountChange(id, field, value) {
    setReceivingAccounts(previous =>
      previous.map(account =>
        account.account_id === id ? { ...account, [field]: value } : account
      )
    );
  }

  // LOAD MEDICINES
  async function loadMedicines() {
    try {
      const response = await fetch(`${API_URL}/products`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load medicines');
      }

      setMedicines(
        Array.isArray(data) ? data : data.products || []
      );

    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // REFRESH
  async function refreshDashboard() {
    setLoading(true);
    setMessage('');

    await Promise.all([
      loadOrders(),
      loadMedicines(),
      loadPayments(),
      ...(adminRole === 'admin' ? [loadReceivingAccounts()] : [])
    ]);

    setLoading(false);
  }

  // NAVIGATION
  function navigateTo(page) {
    setActivePage(page);
    setMessage('');
    setEditingId(null);
    setMedicineForm({ ...initialMedicineForm });

    if (medicineImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(medicineImagePreview);
    }

    setMedicineImage(null);
    setMedicineImagePreview('');
  }

  // UPDATE ORDER STATUS
  async function updateStatus(orderId, newStatus) {
    try {
      const response = await fetch(
        `${API_URL}/orders/${orderId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not update order status.');
      }

      showMessage('Order status updated successfully!');
      await loadOrders();

    } catch (error) {
      showMessage(error.message || 'Something went wrong.', 'error');
    }
  }

  // VIEW PRESCRIPTION
  async function viewPrescription(orderId) {
    try {
      const response = await fetch(
        `${API_URL}/orders/${orderId}/prescription`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Could not open prescription.');
      }

      const imageBlob = await response.blob();
      const imageUrl = URL.createObjectURL(imageBlob);

      setPrescriptionPreview(previous => {
        if (previous) URL.revokeObjectURL(previous);
        return imageUrl;
      });

    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // REVIEW PRESCRIPTION
  async function reviewPrescription(orderId, decision) {
    const notes = prescriptionNotes[orderId] || '';

    if (decision === 'Rejected' && !notes.trim()) {
      showMessage(
        'Please enter a reason before rejecting the prescription.',
        'error'
      );
      return;
    }

    setPrescriptionBusyId(orderId);

    try {
      const response = await fetch(
        `${API_URL}/orders/${orderId}/prescription-review`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: decision,
            notes: notes.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not update prescription review.'
        );
      }

      showMessage(`Prescription ${decision.toLowerCase()} successfully.`);
      await loadOrders();

    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setPrescriptionBusyId(null);
    }
  }

  // VIEW PAYMENT RECEIPT
  async function viewPaymentReceipt(paymentId) {
    try {
      const response = await fetch(
        `${API_URL}/payments/${paymentId}/receipt`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Could not open payment receipt.');
      }

      const imageBlob = await response.blob();
      const imageUrl = URL.createObjectURL(imageBlob);

      setPaymentReceiptPreview(previous => {
        if (previous) URL.revokeObjectURL(previous);
        return imageUrl;
      });

    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // VERIFY OR REJECT PAYMENT
  async function reviewPayment(paymentId, decision) {
    const note = paymentNotes[paymentId] || '';

    if (decision === 'Rejected' && !note.trim()) {
      showMessage(
        'Please provide a reason before rejecting this payment.',
        'error'
      );
      return;
    }

    setPaymentBusyId(paymentId);

    try {
      const response = await fetch(
        `${API_URL}/payments/${paymentId}/review`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            payment_status: decision,
            admin_note: note.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not review payment.');
      }

      showMessage(
        data.message || `Payment ${decision.toLowerCase()} successfully.`
      );

      await Promise.all([
        loadPayments(),
        loadOrders()
      ]);

    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setPaymentBusyId(null);
    }
  }

  // MEDICINE INPUT
  function handleMedicineChange(e) {
    const { name, value, type, checked } = e.target;

    setMedicineForm(previous => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  // NEW: MEDICINE IMAGE SELECTION AND VALIDATION
  function handleMedicineImage(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showMessage('Please select a valid image file.', 'error');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage('Medicine image must be smaller than 5 MB.', 'error');
      e.target.value = '';
      return;
    }

    if (medicineImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(medicineImagePreview);
    }

    const previewUrl = URL.createObjectURL(file);

    setMedicineImage(file);
    setMedicineImagePreview(previewUrl);
    showMessage('Medicine image selected successfully!');
  }

  // NEW: CLEAR MEDICINE IMAGE
  function clearMedicineImage() {
    if (medicineImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(medicineImagePreview);
    }

    setMedicineImage(null);
    setMedicineImagePreview('');

    setMedicineForm(previous => ({
      ...previous,
      image_url: ''
    }));

    const fileInput = document.getElementById('medicine-image-upload');

    if (fileInput) {
      fileInput.value = '';
    }
  }

  
  // ADD OR UPDATE MEDICINE
  async function saveMedicine(e) {
    e.preventDefault();

    try {
      setLoading(true);

      let uploadedImageUrl = medicineForm.image_url || '';

      // Upload the selected image first
      if (medicineImage) {
        const imageData = new FormData();
        imageData.append('image', medicineImage);

        const imageResponse = await fetch(
          `${API_URL}/products/upload-image`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`
            },
            body: imageData
          }
        );

        const imageResult = await imageResponse.json();

        if (!imageResponse.ok) {
          throw new Error(
            imageResult.message || 'Medicine image upload failed.'
          );
        }

        uploadedImageUrl = imageResult.image_url;
      }

      // Save medicine details separately
      const medicineData = {
        ...medicineForm,
        image_url: uploadedImageUrl,
        price_etb: Number(medicineForm.price_etb),
        stock_quantity: Number(medicineForm.stock_quantity),
        requires_prescription: Boolean(
          medicineForm.requires_prescription
        ),
        expiry_date: medicineForm.expiry_date || null
      };

      const url = editingId
        ? `${API_URL}/products/${editingId}`
        : `${API_URL}/products`;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(medicineData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not save medicine.'
        );
      }

      showMessage(
        editingId
          ? 'Medicine updated successfully!'
          : 'Medicine added successfully!',
        'success'
      );

      setMedicineForm({ ...initialMedicineForm });
      setMedicineImage(null);
      setMedicineImagePreview('');
      setEditingId(null);

      await loadMedicines();

    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }


  // EDIT MEDICINE
  function editMedicine(medicine) {
    if (medicineImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(medicineImagePreview);
    }

    setMedicineImage(null);
   setMedicineImagePreview(
  medicine.image_url
    ? getMedicineImageUrl(medicine.image_url)
    : ''
);

    setEditingId(medicine.product_id);

    setMedicineForm({
      name: medicine.name || '',
      generic_name: medicine.generic_name || '',
      category: medicine.category || '',
      description: medicine.description || '',
      dosage_instructions: medicine.dosage_instructions || '',
      price_etb: medicine.price_etb ?? '',
      stock_quantity: medicine.stock_quantity ?? '',
      image_url: medicine.image_url || '',
      requires_prescription: Boolean(
        medicine.requires_prescription
      ),
      expiry_date: medicine.expiry_date
        ? String(medicine.expiry_date).slice(0, 10)
        : ''
    });

    setActivePage('Medicines');
    showMessage(`Editing ${medicine.name || 'medicine'}. Update the details and save.`, 'info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // CANCEL EDIT
  function cancelEdit() {
    if (medicineImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(medicineImagePreview);
    }

    setEditingId(null);
    setMedicineForm({ ...initialMedicineForm });
    setMedicineImage(null);
    setMedicineImagePreview('');

    const fileInput = document.getElementById('medicine-image-upload');

    if (fileInput) {
      fileInput.value = '';
    }

    showMessage('Medicine editing cancelled. No changes were saved.', 'info');
  }

  // DELETE MEDICINE
  async function deleteMedicine(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this medicine?'
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete medicine');
      }

      showMessage(data.message || 'Medicine deleted successfully.');
      await loadMedicines();

    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // PROFILE IMAGE
  function handleProfilePicture(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showMessage('Please select an image file.', 'error');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showMessage('Image must be smaller than 5 MB.', 'error');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setProfilePicture(reader.result);
      showMessage('Profile picture preview updated successfully.');
    };

    reader.onerror = () => {
      showMessage('Could not read the selected image.', 'error');
    };

    reader.readAsDataURL(file);
  }

  // REAL-TIME ADMIN ORDER NOTIFICATIONS
  useEffect(() => {
    if (!token) return undefined;

    const socket = io('http://localhost:3000', {
      transports: ['websocket', 'polling']
    });

    socket.on('new-order', order => {
      setLiveOrderAlert(order);
      setLiveOrderCount(count => count + 1);
      loadOrders(token, showArchivedOrders);

      if (soundEnabled) {
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (AudioContextClass) {
            const audioContext = new AudioContextClass();
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            oscillator.connect(gain);
            gain.connect(audioContext.destination);
            oscillator.frequency.value = 880;
            gain.gain.setValueAtTime(0.12, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.35);
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.35);
            oscillator.onended = () => audioContext.close();
          }
        } catch (audioError) {
          console.warn('Could not play order notification sound:', audioError);
        }
      }
    });

    socket.on('connect_error', error => {
      console.warn('Admin live notification connection failed:', error.message);
    });

    return () => socket.disconnect();
  }, [token, soundEnabled, showArchivedOrders]);

  // ARCHIVE ORDER WITHOUT PERMANENTLY DELETING ITS HISTORY
  async function archiveOrder(orderId) {
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/archive`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not archive order.');
      showMessage(data.message || 'Order archived successfully.');
      await loadOrders(token, showArchivedOrders);
      return true;
    } catch (error) {
      showMessage(error.message || 'Could not archive order.', 'error');
      // Re-throw so the modal stays open when archiving fails.
      throw error;
    }
  }

  // RESTORE AN ARCHIVED ORDER
  async function restoreOrder(orderId) {
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/restore`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not restore order.');
      showMessage(data.message || 'Order restored successfully.');
      await loadOrders(token, showArchivedOrders);
    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  // LOGIN PAGE
  if (!token) {
    return (
      <div className="new-admin-login" dir={isArabic ? 'rtl' : 'ltr'}>
        <div className="login-decoration">
          <div className="login-brand">
            <span className="brand-icon">✚</span>
            <h1>Haramaya Pharmacy</h1>
            <p>Online Pharmacy Management System</p>
          </div>

          <div className="login-pills">💊　🩺　✚　💉</div>

          <p className="login-footer">
            Your Health, Our Priority
          </p>
        </div>

        <div className="login-form-side">
          <form className="new-login-card" onSubmit={login}>
            <div className="login-icon">🔐</div>
            <h2>{t.adminLogin}</h2>
            <p>{t.signIn}</p>

            <label>{t.email}</label>
            <input
              type="email"
              placeholder="admin@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label>{t.password}</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            {message && (
              <p className={`admin-alert ${messageType}`}>
                {message}
              </p>
            )}

            <button type="submit" disabled={loading}>
              {loading ? t.signingIn : t.login}
            </button>

            <button
              type="button"
              className="login-back-button"
              onClick={onBack}
            >
              ← {t.back}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // SIDEBAR MENU
  const menuItems = [
    { name: 'Dashboard', label: t.dashboard, icon: '▦' },
    { name: 'Medicines', label: t.medicines, icon: '💊' },
    { name: 'Inventory Alerts', label: 'Inventory Alerts', icon: '⚠️' },
    { name: 'Orders', label: t.orders, icon: '▤' },
    { name: 'Payments', label: 'Payments', icon: '💳' },
    { name: 'Reports', label: t.reports || 'Sales Reports', icon: '📊' },
    { name: 'My Profile', label: t.profile, icon: '👤' },
    { name: 'Settings', label: t.settings, icon: '⚙' },
    { name: 'About', label: t.about, icon: 'ⓘ' }
  ];

  return (
    <div className={`new-admin-layout${darkMode ? ' dark-mode' : ''}`} dir={isArabic ? 'rtl' : 'ltr'}>
      <style>{`
        @keyframes adminToastEnter {
          from { opacity: 0; transform: translate3d(0, -12px, 0) scale(0.98); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @media (max-width: 600px) {
          .admin-toast-notification {
            top: 12px !important;
            right: 12px !important;
            width: calc(100vw - 24px) !important;
          }
        }
      `}</style>

      {/* SIDEBAR */}
      <motion.aside
        className="new-admin-sidebar"
        initial={{ x: -24, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >

        <div className="sidebar-brand">
          <div className="sidebar-logo">✚</div>
          <div>
            <h2>Haramaya</h2>
            <span>ONLINE PHARMACY</span>
          </div>
        </div>

        <div className="sidebar-section-title">
          MAIN MENU
        </div>

        <nav className="sidebar-menu">
          {menuItems.map(item => (
            <motion.button
              type="button"
              key={item.name}
              className={activePage === item.name ? 'active' : ''}
              onClick={() => navigateTo(item.name)}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 350, damping: 24 }}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.label}</span>
              {activePage === item.name && (
                <motion.span
                  className="menu-active-dot"
                  layoutId="active-menu-dot"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                >●</motion.span>
              )}
            </motion.button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            {profilePicture ? (
              <img src={profilePicture} alt="Admin profile" />
            ) : (
              <div className="sidebar-avatar">
                {adminName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="sidebar-user-info">
              <strong>{adminName}</strong>
              <span>{adminRole}</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout"
            onClick={logout}
          >
            ↪ {t.logout}
          </button>

          <button
            type="button"
            className="sidebar-back"
            onClick={onBack}
          >
            ← {t.back}
          </button>
        </div>
      </motion.aside>

      {/* MAIN AREA */}
      <motion.main
        className="new-admin-main"
        key={activePage}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
      >

        {/* TOP BAR */}
        <header className="new-admin-topbar">
          <div>
            <h1>
              {t[
                activePage === 'My Profile'
                  ? 'profile'
                  : activePage.toLowerCase()
              ] || activePage}
            </h1>
            <p>{t.welcome}, {adminName}</p>
          </div>

          <div className="topbar-actions">
            <span className="admin-role-chip">
              ● {adminRole}
            </span>

            <button
              type="button"
              className="text-action"
              onClick={() => {
                const nextValue = !soundEnabled;
                setSoundEnabled(nextValue);
                showMessage(
                  nextValue
                    ? 'New-order notification sound enabled.'
                    : 'New-order notification sound disabled.',
                  'info'
                );
              }}
              title="Toggle new-order notification sound"
            >
              {soundEnabled ? '🔔 Sound On' : '🔕 Sound Off'}
            </button>

            <button
              type="button"
              className="text-action"
              onClick={() => { setLiveOrderCount(0); setLiveOrderAlert(null); }}
              title="Dismiss new-order alerts"
            >
              🔔 {liveOrderCount > 0 ? `${liveOrderCount} new` : 'Notifications'}
            </button>

            <button
              type="button"
              className="theme-toggle-button"
              onClick={() => setDarkMode(value => !value)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? '☀️ Light' : '🌙 Dark'}
            </button>

            <button
              type="button"
              className="refresh-button"
              onClick={refreshDashboard}
              disabled={loading}
            >
              {loading ? '...' : '↻'} {t.refresh}
            </button>

            <div className="topbar-avatar">
              {profilePicture ? (
                <img src={profilePicture} alt="Profile" />
              ) : (
                adminName.charAt(0).toUpperCase()
              )}
            </div>
          </div>
        </header>

        {message && (
          <div
            className={`admin-alert ${messageType} admin-toast-notification`}
            role={messageType === 'error' ? 'alert' : 'status'}
            aria-live={messageType === 'error' ? 'assertive' : 'polite'}
            style={{
              position: 'fixed',
              top: 22,
              right: 24,
              zIndex: 20000,
              width: 'min(440px, calc(100vw - 32px))',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '15px 17px',
              borderRadius: 14,
              color: messageType === 'error' ? '#991b1b' : messageType === 'info' ? '#1e40af' : '#166534',
              background: messageType === 'error' ? '#fef2f2' : messageType === 'info' ? '#eff6ff' : '#f0fdf4',
              border: `1px solid ${messageType === 'error' ? '#fecaca' : messageType === 'info' ? '#bfdbfe' : '#bbf7d0'}`,
              boxShadow: '0 14px 38px rgba(15, 23, 42, 0.18)',
              animation: 'adminToastEnter 0.28s ease-out'
            }}
          >
            <span
              aria-hidden="true"
              style={{
                flex: '0 0 30px',
                width: 30,
                height: 30,
                display: 'grid',
                placeItems: 'center',
                borderRadius: '50%',
                fontSize: 17,
                fontWeight: 800,
                color: 'white',
                background: messageType === 'error' ? '#dc2626' : messageType === 'info' ? '#2563eb' : '#16a34a'
              }}
            >
              {messageType === 'error' ? '!' : messageType === 'info' ? 'i' : '✓'}
            </span>
            <span style={{ flex: 1, fontSize: 14, lineHeight: 1.5, fontWeight: 600 }}>
              {message}
            </span>
            <button
              type="button"
              onClick={() => setMessage('')}
              aria-label="Close notification"
              style={{
                border: 0,
                background: 'transparent',
                color: 'inherit',
                fontSize: 22,
                lineHeight: 1,
                cursor: 'pointer',
                padding: '2px 4px'
              }}
            >
              ×
            </button>
          </div>
        )}

        {liveOrderAlert && (
          <div role="status" aria-live="polite" style={{
            position: 'sticky', top: 10, zIndex: 1000,
            margin: '12px 0', padding: 16, borderRadius: 12,
            background: '#ecfdf5', border: '1px solid #86efac',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
              <strong>🛎️ New order received — #{liveOrderAlert.order_id}</strong>
              <button type="button" onClick={() => setLiveOrderAlert(null)}>Dismiss ×</button>
            </div>
            <p style={{ margin: '8px 0 0' }}>
              Customer: {liveOrderAlert.customer_name || 'Customer'} · Amount: ETB {Number(liveOrderAlert.total_amount || 0).toLocaleString()}
            </p>
            <button type="button" className="text-action" onClick={() => { setLiveOrderAlert(null); navigateTo('Orders'); }}>
              View orders →
            </button>
          </div>
        )}

        {/* DASHBOARD PAGE */}
        {activePage === 'Dashboard' && (
          <section className="admin-page-content">

            <div className="welcome-banner">
              <div>
                <span className="banner-label">HARAMAYA PHARMACY</span>
                <h2>{t.welcome}, {adminName}!</h2>
                <p>{t.dashboardSubtitle}</p>
              </div>
              <div className="banner-illustration">💊</div>
            </div>

            <div className="stats-grid">

              <div className="stat-card blue">
                <div className="stat-card-icon">▤</div>
                <p>{t.totalOrders}</p>
                <h2>{orders.length}</h2>
                <span>All customer orders</span>
              </div>

              <div className="stat-card orange">
                <div className="stat-card-icon">◷</div>
                <p>{t.pending}</p>
                <h2>{pendingOrders}</h2>
                <span>Awaiting processing</span>
              </div>

              <div className="stat-card green">
                <div className="stat-card-icon">✓</div>
                <p>{t.delivered}</p>
                <h2>{deliveredOrders}</h2>
                <span>Successfully delivered</span>
              </div>

              <div className="stat-card purple">
                <div className="stat-card-icon">₿</div>
                <p>{t.orderValue}</p>
                <h2>{totalSales.toLocaleString()} ETB</h2>
                <span>Non-cancelled orders</span>
              </div>

              <div className="stat-card teal">
                <div className="stat-card-icon">💊</div>
                <p>{t.totalMedicines}</p>
                <h2>{medicines.length}</h2>
                <span>Available products</span>
              </div>

              <div className="stat-card orange">
                <div className="stat-card-icon">⚠️</div>
                <p>Inventory Alerts</p>
                <h2>{totalInventoryAlerts}</h2>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => navigateTo('Inventory Alerts')}
                >
                  View inventory alerts →
                </button>
              </div>

            </div>

            <div className="content-card" style={{
              marginBottom: 22,
              background: 'linear-gradient(120deg, #f8fbff, #f0fdfa)',
              border: '1px solid #dbeafe'
            }}>
              <div className="section-heading">
                <div>
                  <h2>📈 Pharmacy Overview</h2>
                  <p>Quick view of order progress and stock health</p>
                </div>
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                gap: 12
              }}>
                {[
                  { label: 'Confirmed', value: confirmedOrders, color: '#2563eb', bg: '#dbeafe' },
                  { label: 'Processing', value: processingOrders, color: '#7c3aed', bg: '#ede9fe' },
                  { label: 'Delivered', value: deliveredOrders, color: '#047857', bg: '#d1fae5' },
                  { label: 'Cancelled', value: cancelledOrders, color: '#b91c1c', bg: '#fee2e2' },
                  { label: 'Low stock', value: lowStockMedicines.length, color: '#b45309', bg: '#fef3c7' },
                  { label: 'Out of stock', value: outOfStockMedicines.length, color: '#b91c1c', bg: '#fee2e2' }
                ].map(item => (
                  <div key={item.label} style={{
                    padding: 14,
                    borderRadius: 12,
                    background: item.bg,
                    color: item.color
                  }}>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{item.label}</div>
                    <strong style={{ display: 'block', fontSize: 25, marginTop: 5 }}>
                      {item.value}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="content-card">
              <div className="section-heading">
                <div>
                  <h2>{t.recentOrders}</h2>
                  <p>Latest customer activity</p>
                </div>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => navigateTo('Orders')}
                >
                  View all →
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="empty-state">
                  <span>📦</span>
                  <p>{t.noOrders}</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>{t.customer}</th>
                        <th>{t.total}</th>
                        <th>{t.status}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map(order => (
                        <tr key={order.order_id}>
                          <td>#{order.order_id}</td>
                          <td>{order.customer_name}</td>
                          <td>
                            {Number(order.total_amount || 0).toLocaleString()} ETB
                          </td>
                          <td>
                            <span className={`status-badge ${String(order.order_status || 'Pending').toLowerCase()}`}>
                              {order.order_status || 'Pending'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </section>
        )}

        {/* MEDICINES PAGE */}
        {activePage === 'Medicines' && (
          <section className="admin-page-content">

            <div className="page-intro">
              <div>
                <h2>{t.medicineManagement}</h2>
                <p>Manage your pharmacy inventory and medicine stock.</p>
              </div>
              <span className="page-count">
                {medicines.length} {t.medicines}
              </span>
            </div>

            <div className="content-card medicine-form-card">
              <h3>
                {editingId ? t.editMedicine : t.addMedicine}
              </h3>

              <form className="new-medicine-form" onSubmit={saveMedicine}>

                <div className="form-grid">
                  <div className="form-field">
                    <label>{t.medicineName} *</label>
                    <input
                      name="name"
                      value={medicineForm.name}
                      onChange={handleMedicineChange}
                      placeholder={t.medicineName}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label>{t.genericName}</label>
                    <input
                      name="generic_name"
                      value={medicineForm.generic_name}
                      onChange={handleMedicineChange}
                      placeholder={t.genericName}
                    />
                  </div>

                  <div className="form-field">
                    <label>{t.category} *</label>
                    <input
                      name="category"
                      value={medicineForm.category}
                      onChange={handleMedicineChange}
                      placeholder={t.category}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label>{t.price} *</label>
                    <input
                      name="price_etb"
                      type="number"
                      min="0"
                      step="0.01"
                      value={medicineForm.price_etb}
                      onChange={handleMedicineChange}
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label>{t.stock} *</label>
                    <input
                      name="stock_quantity"
                      type="number"
                      min="0"
                      step="1"
                      value={medicineForm.stock_quantity}
                      onChange={handleMedicineChange}
                      placeholder="0"
                      required
                    />
                  </div>

                  {/* EXPIRY DATE INPUT */}
                  <div className="form-field">
                    <label>Expiry Date</label>
                    <input
                      name="expiry_date"
                      type="date"
                      value={medicineForm.expiry_date}
                      onChange={handleMedicineChange}
                    />
                  </div>

                  {/* MEDICINE IMAGE FILE UPLOAD */}
                  <div className="form-field full-width">
                    <label>Medicine Image</label>

                    <input
                      id="medicine-image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleMedicineImage}
                    />

                    <small>
                      Select an image from your computer. Image files only,
                      maximum size 5 MB.
                    </small>

                    {/* IMAGE PREVIEW */}
                    {(medicineImagePreview || medicineForm.image_url) && (
                      <div
                        style={{
                          marginTop: 14,
                          padding: 12,
                          border: '1px solid #dce4ed',
                          borderRadius: 12,
                          maxWidth: 260,
                          background: '#f8fafc'
                        }}
                      >
                        <p style={{
                          margin: '0 0 10px',
                          fontWeight: 700
                        }}>
                          Image Preview
                        </p>

                        <img
                         src={
  medicineImagePreview ||
  getMedicineImageUrl(medicineForm.image_url)
}
                          alt="Medicine preview"
                          style={{
                            display: 'block',
                            width: '100%',
                            height: 170,
                            objectFit: 'contain',
                            borderRadius: 8,
                            background: '#ffffff'
                          }}
                          onError={e => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />

                        <button
                          type="button"
                          onClick={clearMedicineImage}
                          style={{
                            marginTop: 10,
                            padding: '7px 12px',
                            border: 'none',
                            borderRadius: 7,
                            cursor: 'pointer',
                            background: '#fee2e2',
                            color: '#b91c1c',
                            fontWeight: 600
                          }}
                        >
                          Remove Image
                        </button>
                      </div>
                    )}

                    <div className="form-field" style={{ marginTop: 14 }}>
                      <label>{t.imageUrl}</label>
                      <input
                      name="image_url"
value={medicineForm.image_url}
onChange={e => {
  handleMedicineChange(e);

  if (medicineImagePreview.startsWith('blob:')) {
    URL.revokeObjectURL(medicineImagePreview);
  }

  setMedicineImage(null);
  setMedicineImagePreview('');
}}
placeholder="https://example.com/image.jpg"
/>
<small>
  You can use an image URL instead of uploading a file.
</small>
</div>
</div>

                  <div className="form-field full-width">
                    <label>{t.description}</label>
                    <textarea
                      name="description"
                      value={medicineForm.description}
                      onChange={handleMedicineChange}
                      placeholder={t.description}
                      rows="3"
                    />
                  </div>

                  <div className="form-field full-width">
                    <label>Dosage Instructions</label>
                    <textarea
                      name="dosage_instructions"
                      value={medicineForm.dosage_instructions || ''}
                      onChange={handleMedicineChange}
                      placeholder="Enter pharmacist-approved dosage and usage instructions"
                      rows="3"
                    />
                    <small>Provide clear instructions. Customers should follow their prescription or consult a pharmacist.</small>
                  </div>
                </div>

                <label className="prescription-option">
                  <input
                    name="requires_prescription"
                    type="checkbox"
                    checked={medicineForm.requires_prescription}
                    onChange={handleMedicineChange}
                  />
                  {t.prescription}
                </label>

                <div className="form-actions">
                  <button type="submit" className="primary-button">
                    {editingId ? t.update : t.add}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={cancelEdit}
                  >
                    {t.clear}
                  </button>
                </div>

              </form>
            </div>

            <div className="content-card">
              <div className="section-heading">
                <div>
                  <h2>{t.available}</h2>
                  <p>{t.inventory}</p>
                </div>

                <input
                  className="medicine-search"
                  type="search"
                  placeholder={t.search}
                  value={medicineSearch}
                  onChange={e => setMedicineSearch(e.target.value)}
                />
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="empty-state">
                  <span>💊</span>
                  <p>{t.noMedicines}</p>
                </div>
              ) : (
                <div className="medicine-grid">
                  {filteredMedicines.map(medicine => {
                    const expiry = getExpiryInfo(medicine.expiry_date);

                    return (
                      <article
                        className="medicine-card"
                        key={medicine.product_id}
                      >
                        {/* MEDICINE IMAGE OR FALLBACK ICON */}

                      {/* MEDICINE IMAGE OR FALLBACK ICON */}
{medicine.image_url ? (
  <img
    src={getMedicineImageUrl(medicine.image_url)}
    alt={medicine.name}
    className="medicine-card-image"
    style={{
      width: '100%',
      height: 170,
      objectFit: 'contain',
      borderRadius: 10,
      background: '#f8fafc',
      marginBottom: 12
    }}
    onError={e => {
      console.error(
        'ADMIN IMAGE FAILED:',
        medicine.name,
        getMedicineImageUrl(medicine.image_url)
      );
      e.currentTarget.style.display = 'none';
    }}
    onLoad={() => {
      console.log('ADMIN IMAGE LOADED:', medicine.name);
    }}
  />
) : (
  <div className="medicine-card-icon">💊</div>
)}

                        <h3>{medicine.name}</h3>
                        <p>{medicine.generic_name || 'Generic name not specified'}</p>
                        {medicine.dosage_instructions && (
                          <p style={{ marginTop: 6, fontSize: 12, color: '#475569' }}>
                            <strong>Dosage:</strong> {medicine.dosage_instructions}
                          </p>
                        )}
                        <span className="medicine-category">
                          {medicine.category}
                        </span>

                        <div className="medicine-details">
                          <strong>
                            {Number(medicine.price_etb || 0).toLocaleString()} ETB
                          </strong>
                          <span>{t.stock}: {medicine.stock_quantity}</span>
                        </div>

                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 8,
                            padding: '5px 10px',
                            borderRadius: 20,
                            fontSize: 12,
                            fontWeight: 700,
                            color: Number(medicine.stock_quantity || 0) <= 0
                              ? '#b91c1c'
                              : Number(medicine.stock_quantity || 0) <= LOW_STOCK_LIMIT
                                ? '#92400e'
                                : '#166534',
                            background: Number(medicine.stock_quantity || 0) <= 0
                              ? '#fee2e2'
                              : Number(medicine.stock_quantity || 0) <= LOW_STOCK_LIMIT
                                ? '#fef3c7'
                                : '#dcfce7'
                          }}
                        >
                          {Number(medicine.stock_quantity || 0) <= 0
                            ? 'Out of Stock'
                            : Number(medicine.stock_quantity || 0) <= LOW_STOCK_LIMIT
                              ? 'Low Stock'
                              : 'In Stock'}
                        </span>

                        {/* EXPIRY DATE STATUS */}
                        {!expiry ? (
                          <p className="expiry-status expiry-unknown">
                            Expiry date not available
                          </p>
                        ) : expiry.days < 0 ? (
                          <p className="expiry-status expiry-expired">
                            Expired: {expiry.date}
                          </p>
                        ) : expiry.days <= EXPIRY_WARNING_DAYS ? (
                          <p className="expiry-status expiry-soon">
                            Expires in {expiry.days} days ({expiry.date})
                          </p>
                        ) : (
                          <p className="expiry-status expiry-normal">
                            Expiry date: {expiry.date}
                          </p>
                        )}

                        <div className="medicine-card-actions">
                          <button
                            type="button"
                            onClick={() => editMedicine(medicine)}
                          >
                            ✎ {t.edit}
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            onClick={() => deleteMedicine(medicine.product_id)}
                          >
                            × {t.delete}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

          </section>
        )}

        {/* INVENTORY ALERTS PAGE */}
        {activePage === 'Inventory Alerts' && (
          <section className="admin-page-content">
            <div className="page-intro">
              <div>
                <h2>Inventory &amp; Expiry Alerts</h2>
                <p>
                  Monitor low-stock medicines, out-of-stock medicines,
                  expired medicines, and medicines expiring soon.
                </p>
              </div>

              <button
                type="button"
                className="text-action"
                onClick={refreshDashboard}
                disabled={loading}
              >
                ↻ {loading ? 'Refreshing...' : t.refresh}
              </button>
            </div>

            <div className="stats-grid">
              <div className="stat-card orange">
                <div className="stat-card-icon">⚠️</div>
                <p>Low Stock</p>
                <h2>{lowStockMedicines.length}</h2>
                <span>1–{LOW_STOCK_LIMIT} units remaining</span>
              </div>

              <div className="stat-card">
                <div className="stat-card-icon">🚫</div>
                <p>Out of Stock</p>
                <h2>{outOfStockMedicines.length}</h2>
                <span>Requires restocking</span>
              </div>

              <div className="stat-card green">
                <div className="stat-card-icon">✓</div>
                <p>Normal Stock</p>
                <h2>{normalStockCount}</h2>
                <span>More than {LOW_STOCK_LIMIT} units</span>
              </div>

              <div
                className="stat-card"
                style={{ borderLeft: '4px solid #dc2626' }}
              >
                <div className="stat-card-icon">🚫</div>
                <p>Expired Medicines</p>
                <h2>{expiredMedicines.length}</h2>
                <span>Must be removed from sale</span>
              </div>

              <div
                className="stat-card"
                style={{ borderLeft: '4px solid #d97706' }}
              >
                <div className="stat-card-icon">⏳</div>
                <p>Expiring Within 30 Days</p>
                <h2>{expiringSoonMedicines.length}</h2>
                <span>Check these medicines soon</span>
              </div>
            </div>

            {/* OUT OF STOCK */}
            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Out-of-Stock Medicines</h3>
                  <p>These medicines currently have no available units.</p>
                </div>
                <span className="page-count">
                  {outOfStockMedicines.length} items
                </span>
              </div>

              {outOfStockMedicines.length === 0 ? (
                <div className="empty-state">
                  <span>✓</span>
                  <p>No out-of-stock medicines.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Stock</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {outOfStockMedicines.map(medicine => (
                        <tr key={medicine.product_id}>
                          <td>{medicine.name}</td>
                          <td>{medicine.category}</td>
                          <td>
                            <strong style={{ color: '#b91c1c' }}>
                              0 units
                            </strong>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="text-action"
                              onClick={() => editMedicine(medicine)}
                            >
                              Restock / Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* LOW STOCK */}
            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Low-Stock Medicines</h3>
                  <p>
                    These medicines have 1 to {LOW_STOCK_LIMIT} units remaining.
                  </p>
                </div>
                <span className="page-count">
                  {lowStockMedicines.length} items
                </span>
              </div>

              {lowStockMedicines.length === 0 ? (
                <div className="empty-state">
                  <span>✓</span>
                  <p>No low-stock medicines.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Remaining Units</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockMedicines.map(medicine => (
                        <tr key={medicine.product_id}>
                          <td>{medicine.name}</td>
                          <td>{medicine.category}</td>
                          <td>
                            <strong style={{ color: '#92400e' }}>
                              {Number(medicine.stock_quantity)} units
                            </strong>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="text-action"
                              onClick={() => editMedicine(medicine)}
                            >
                              Restock / Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* EXPIRED MEDICINES TABLE */}
            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Expired Medicines</h3>
                  <p>These medicines have passed their expiry dates.</p>
                </div>
                <span className="page-count">
                  {expiredMedicines.length} items
                </span>
              </div>

              {expiredMedicines.length === 0 ? (
                <div className="empty-state">
                  <span>✓</span>
                  <p>No expired medicines found.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Stock</th>
                        <th>Expiry Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expiredMedicines.map(medicine => {
                        const expiry = getExpiryInfo(medicine.expiry_date);

                        return (
                          <tr key={medicine.product_id}>
                            <td>{medicine.name}</td>
                            <td>{medicine.category}</td>
                            <td>{medicine.stock_quantity}</td>
                            <td style={{ color: '#b91c1c', fontWeight: 700 }}>
                              {expiry?.date}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="text-action"
                                onClick={() => editMedicine(medicine)}
                              >
                                Edit Medicine
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* EXPIRING SOON TABLE */}
            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Medicines Expiring Soon</h3>
                  <p>
                    Medicines expiring within the next {EXPIRY_WARNING_DAYS} days.
                  </p>
                </div>
                <span className="page-count">
                  {expiringSoonMedicines.length} items
                </span>
              </div>

              {expiringSoonMedicines.length === 0 ? (
                <div className="empty-state">
                  <span>✓</span>
                  <p>No medicines are expiring within 30 days.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Stock</th>
                        <th>Expiry Date</th>
                        <th>Days Remaining</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expiringSoonMedicines.map(medicine => {
                        const expiry = getExpiryInfo(medicine.expiry_date);

                        return (
                          <tr key={medicine.product_id}>
                            <td>{medicine.name}</td>
                            <td>{medicine.category}</td>
                            <td>{medicine.stock_quantity}</td>
                            <td>{expiry?.date}</td>
                            <td style={{ color: '#d97706', fontWeight: 700 }}>
                              {expiry?.days} days
                            </td>
                            <td>
                              <button
                                type="button"
                                className="text-action"
                                onClick={() => editMedicine(medicine)}
                              >
                                Edit Medicine
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* MEDICINES WITHOUT EXPIRY DATE */}
            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Medicines Without Expiry Dates</h3>
                  <p>
                    Add expiry dates to these medicines to enable expiry monitoring.
                  </p>
                </div>
                <span className="page-count">
                  {medicines.filter(m => !getExpiryInfo(m.expiry_date)).length} items
                </span>
              </div>

              {medicines.filter(m => !getExpiryInfo(m.expiry_date)).length === 0 ? (
                <div className="empty-state">
                  <span>✓</span>
                  <p>All medicines have an expiry date recorded.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Stock</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {medicines
                        .filter(m => !getExpiryInfo(m.expiry_date))
                        .map(medicine => (
                          <tr key={medicine.product_id}>
                            <td>{medicine.name}</td>
                            <td>{medicine.category}</td>
                            <td>{medicine.stock_quantity}</td>
                            <td>
                              <button
                                type="button"
                                className="text-action"
                                onClick={() => editMedicine(medicine)}
                              >
                                Add Expiry Date
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SALES REPORTS PAGE */}
        {activePage === 'Reports' && (
          <section className="admin-page-content">
            <div className="page-intro">
              <div>
                <h2>Sales Reports &amp; Analytics</h2>
                <p>
                  Review pharmacy orders, sales revenue, order statuses,
                  and popular medicines.
                </p>
              </div>
              <button
                type="button"
                className="text-action"
                onClick={refreshDashboard}
              >
                ↻ {t.refresh}
              </button>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon">🧾</span>
                <div>
                  <p>Total Orders</p>
                  <h3>{orders.length}</h3>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon">💰</span>
                <div>
                  <p>Total Sales Revenue</p>
                  <h3>
                    {totalSales.toLocaleString(undefined, {
                      maximumFractionDigits: 2
                    })} ETB
                  </h3>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon">💊</span>
                <div>
                  <p>Medicines in Inventory</p>
                  <h3>{medicines.length}</h3>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon">📦</span>
                <div>
                  <p>Delivered Orders</p>
                  <h3>{deliveredOrders}</h3>
                </div>
              </div>
            </div>

            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Order Status Summary</h3>
                  <p>Number of orders in each current status</p>
                </div>
              </div>

              <div className="table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order Status</th>
                      <th>Number of Orders</th>
                      <th>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statusSummary.map(item => (
                      <tr key={item.label}>
                        <td>
                          <span className={`status-badge ${item.label.toLowerCase()}`}>
                            {item.label}
                          </span>
                        </td>
                        <td>{item.count}</td>
                        <td>
                          {orders.length
                            ? `${((item.count / orders.length) * 100).toFixed(1)}%`
                            : '0%'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="content-card" style={{ marginTop: 22 }}>
              <div className="section-heading">
                <div>
                  <h3>Best-Selling Medicines</h3>
                  <p>
                    Ranked by total quantity ordered (cancelled orders excluded)
                  </p>
                </div>
              </div>

              {bestSellingMedicines.length === 0 ? (
                <div className="empty-state">
                  <span>📊</span>
                  <p>No sales item data is available yet.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Medicine</th>
                        <th>Units Sold</th>
                        <th>Sales Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bestSellingMedicines.map((item, index) => (
                        <tr key={item.id}>
                          <td>#{index + 1}</td>
                          <td>{item.name}</td>
                          <td>{item.quantity}</td>
                          <td>
                            {item.revenue.toLocaleString(undefined, {
                              maximumFractionDigits: 2
                            })} ETB
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="content-card" style={{ marginTop: 22 }}>
              <h3>Revenue Calculation</h3>
              <p style={{ margin: 0, lineHeight: 1.7 }}>
                Total sales revenue is calculated from all orders except
                those marked as Cancelled. All amounts are displayed in
                Ethiopian Birr (ETB). The best-selling list is calculated
                from the medicine quantities in the order records.
              </p>
            </div>
          </section>
        )}

        {/* PAYMENTS PAGE */}
        {activePage === 'Payments' && (
          <section className="admin-page-content">

            <div className="page-intro">
              <div>
                <h2>Payment Management</h2>
                <p>
                  Review customer payments, view receipts, and verify transactions.
                </p>
              </div>

              <span className="page-count">
                {payments.length} Payments
              </span>
            </div>

            {/* RECEIVING ACCOUNT SETTINGS - ADMIN ONLY */}
            {adminRole === 'admin' && (
              <div className="content-card receiving-accounts-card" style={{
                marginBottom: 24,
                border: '1px solid #dbeafe',
                background: 'linear-gradient(135deg, #ffffff 0%, #f0f7ff 100%)'
              }}>
                <div className="section-heading">
                  <div>
                    <h2>🏦 Receiving Account Settings</h2>
                    <p>Set the account numbers customers must use for each payment method.</p>
                  </div>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => loadReceivingAccounts()}
                  >
                    ↻ Refresh accounts
                  </button>
                </div>

                {receivingAccounts.length === 0 ? (
                  <div className="empty-state">
                    <span>💳</span>
                    <p>No receiving accounts were returned by the server.</p>
                    <small>Confirm the Payment_accounts table and /payments/accounts/admin API route exist.</small>
                  </div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 245px), 1fr))',
                    gap: 16
                  }}>
                    {receivingAccounts.map(account => (
                      <article key={account.account_id} style={{
                        background: '#fff',
                        border: '1px solid #dbe4f0',
                        borderRadius: 16,
                        padding: 18,
                        boxShadow: '0 8px 22px rgba(30, 64, 120, 0.07)'
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 14
                        }}>
                          <h3 style={{ margin: 0, color: '#173b68' }}>
                            {{
                              Telebirr: '📱',
                              CBE: '🏦',
                              BOA: '🏛️',
                              eBirr: '💳'
                            }[account.payment_method] || '💰'} {account.payment_method}
                          </h3>
                          <span style={{
                            fontSize: 12,
                            fontWeight: 700,
                            borderRadius: 20,
                            padding: '5px 9px',
                            color: Number(account.is_active) ? '#087443' : '#9b3c30',
                            background: Number(account.is_active) ? '#dcfce7' : '#fee2e2'
                          }}>
                            {Number(account.is_active) ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>

                        <div className="form-field">
                          <label>Bank / Payment Name</label>
                          <input
                            type="text"
                            value={account.account_name || ''}
                            maxLength={150}
                            onChange={e => handleReceivingAccountChange(
                              account.account_id, 'account_name', e.target.value
                            )}
                            placeholder="e.g. Commercial Bank of Ethiopia"
                          />
                        </div>

                        <div className="form-field">
                          <label>Receiving Account Number *</label>
                          <input
                            type="text"
                            inputMode="text"
                            value={account.account_number || ''}
                            maxLength={100}
                            onChange={e => handleReceivingAccountChange(
                              account.account_id, 'account_number', e.target.value
                            )}
                            placeholder="Enter account number"
                          />
                        </div>

                        <div className="form-field">
                          <label>Account Holder</label>
                          <input
                            type="text"
                            value={account.account_holder || ''}
                            maxLength={150}
                            onChange={e => handleReceivingAccountChange(
                              account.account_id, 'account_holder', e.target.value
                            )}
                            placeholder="Name registered to this account"
                          />
                        </div>

                        <label style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                          margin: '12px 0 16px',
                          fontWeight: 600,
                          color: '#334155'
                        }}>
                          <input
                            type="checkbox"
                            checked={Boolean(Number(account.is_active))}
                            onChange={e => handleReceivingAccountChange(
                              account.account_id, 'is_active', e.target.checked ? 1 : 0
                            )}
                          />
                          Visible to customers
                        </label>

                        <button
                          type="button"
                          className="primary-button"
                          style={{
                            width: '100%',
                            background: 'linear-gradient(135deg, #1769aa, #0f8b8d)'
                          }}
                          disabled={accountBusyId === account.account_id ||
                            !String(account.account_number || '').trim()}
                          onClick={() => saveReceivingAccount(account)}
                        >
                          {accountBusyId === account.account_id
                            ? 'Saving...'
                            : '💾 Save ' + account.payment_method}
                        </button>
                      </article>
                    ))}
                  </div>
                )}
                <p style={{
                  margin: '16px 0 0',
                  color: '#64748b',
                  fontSize: 12
                }}>
                  Only active accounts are shown to customers. Keep account numbers accurate before accepting transfers.
                </p>
              </div>
            )}

            <div className="stats-grid">

              <div className="stat-card orange">
                <div className="stat-card-icon">◷</div>
                <p>Submitted Payments</p>
                <h2>
                  {payments.filter(
                    p => p.payment_status === 'Submitted'
                  ).length}
                </h2>
                <span>Waiting for verification</span>
              </div>

              <div className="stat-card green">
                <div className="stat-card-icon">✓</div>
                <p>Verified Payments</p>
                <h2>
                  {payments.filter(
                    p => p.payment_status === 'Verified'
                  ).length}
                </h2>
                <span>Successfully verified</span>
              </div>

              <div className="stat-card">
                <div className="stat-card-icon">✕</div>
                <p>Rejected Payments</p>
                <h2>
                  {payments.filter(
                    p => p.payment_status === 'Rejected'
                  ).length}
                </h2>
                <span>Rejected transactions</span>
              </div>

            </div>

            <div className="content-card" style={{ marginTop: 22 }}>

              <div className="section-heading">
                <div>
                  <h2>Customer Payments</h2>
                  <p>
                    Review submitted payment information and receipts.
                  </p>
                </div>

                <button
                  type="button"
                  className="text-action"
                  onClick={() => loadPayments()}
                >
                  ↻ Refresh Payments
                </button>
              </div>

              {payments.length === 0 ? (
                <div className="empty-state">
                  <span>💳</span>
                  <p>No payments found.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Payment ID</th>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Phone</th>
                        <th>Method</th>
                        <th>Amount</th>
                        <th>Reference</th>
                        <th>Status</th>
                        <th>Receipt</th>
                        <th>Review</th>
                      </tr>
                    </thead>

                    <tbody>
                      {payments.map(payment => (
                        <tr key={payment.payment_id}>

                          <td>#{payment.payment_id}</td>

                          <td>#{payment.order_id}</td>

                          <td>{payment.customer_name || 'Customer'}</td>

                          <td>{payment.phone || '—'}</td>

                          <td>{payment.payment_method}</td>

                          <td>
                            {Number(payment.amount_etb || 0).toLocaleString()} ETB
                          </td>

                          <td>
                            {payment.transaction_reference || 'Not provided'}
                          </td>

                          <td>
                            <span
                              className={`status-badge ${String(payment.payment_status || '').toLowerCase()}`}
                            >
                              {payment.payment_status}
                            </span>
                          </td>

                          <td>
                            {payment.receipt_url ? (
                              <button
                                type="button"
                                className="text-action"
                                onClick={() => viewPaymentReceipt(payment.payment_id)}
                              >
                                View Receipt
                              </button>
                            ) : (
                              <span>No receipt</span>
                            )}
                          </td>

                          <td>
                            {payment.payment_status === 'Submitted' ? (
                              <div style={{ minWidth: 190 }}>

                                <textarea
                                  value={paymentNotes[payment.payment_id] || ''}
                                  onChange={e =>
                                    setPaymentNotes(previous => ({
                                      ...previous,
                                      [payment.payment_id]: e.target.value
                                    }))
                                  }
                                  placeholder="Admin note (required for rejection)"
                                  rows={2}
                                  style={{
                                    width: '100%',
                                    boxSizing: 'border-box',
                                    padding: 8,
                                    border: '1px solid #ccd5df',
                                    borderRadius: 8,
                                    marginBottom: 8
                                  }}
                                />

                                <div style={{
                                  display: 'flex',
                                  gap: 6,
                                  flexWrap: 'wrap'
                                }}>

                                  <button
                                    type="button"
                                    className="primary-button"
                                    disabled={paymentBusyId === payment.payment_id}
                                    onClick={() =>
                                      reviewPayment(payment.payment_id, 'Verified')
                                    }
                                  >
                                    {paymentBusyId === payment.payment_id
                                      ? 'Please wait...'
                                      : '✓ Verify'}
                                  </button>

                                  <button
                                    type="button"
                                    className="text-action"
                                    disabled={paymentBusyId === payment.payment_id}
                                    onClick={() =>
                                      reviewPayment(payment.payment_id, 'Rejected')
                                    }
                                  >
                                    ✕ Reject
                                  </button>

                                </div>
                              </div>
                            ) : (
                              <span>
                                {payment.admin_note || 'Already reviewed'}
                              </span>
                            )}
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

            </div>

          </section>
        )}

        {/* ORDERS PAGE */}
        {activePage === 'Orders' && (
          <section className="admin-page-content">

            <div className="page-intro">
              <div>
                <h2>{t.customerOrders}</h2>
                <p>View and manage all customer orders.</p>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="page-count">{orders.length} {showArchivedOrders ? 'Archived' : t.orders}</span>
                <button
                  type="button"
                  className="text-action"
                  onClick={async () => {
                    const next = !showArchivedOrders;
                    setShowArchivedOrders(next);
                    await loadOrders(token, next);
                  }}
                >
                  {showArchivedOrders ? 'View Active Orders' : 'View Archived Orders'}
                </button>
              </div>
            </div>

            <div className="orders-toolbar content-card">
              <div className="orders-filter-fields">
                <input
                  type="search"
                  className="medicine-search order-search-input"
                  value={orderSearch}
                  onChange={e => setOrderSearch(e.target.value)}
                  placeholder="Search by order ID, customer, phone or address..."
                  aria-label="Search orders"
                />
                <select
                  className="order-filter-select"
                  value={orderStatusFilter}
                  onChange={e => setOrderStatusFilter(e.target.value)}
                  aria-label="Filter orders by status"
                >
                  <option value="All">All statuses</option>
                  {statuses.map(status => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
              <div className="orders-toolbar-actions">
                <span className="filter-result-count">Showing {filteredOrders.length} of {orders.length}</span>
                <button
                  type="button"
                  className="export-button"
                  onClick={() => exportCsv(showArchivedOrders ? 'haramaya-archived-orders.csv' : 'haramaya-orders.csv', filteredOrders.map(order => ({
                    order_id: order.order_id, customer: order.customer_name, phone: order.phone, address: order.delivery_address,
                    total_etb: order.total_amount, status: order.order_status, prescription_status: order.prescription_status || '', archived: Boolean(order.is_archived)
                  })))}
                >
                  ↓ Export CSV
                </button>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="content-card empty-state">
                <span>📦</span>
                <p>{t.noOrders}</p>
              </div>
            ) : (
              <div className="orders-grid">
                {filteredOrders.map(order => (
                  <article className="order-card" key={order.order_id}>

                    <div className="order-card-heading">
                      <div>
                        <span>ORDER</span>
                        <h3>#{order.order_id}</h3>
                      </div>

                      <span className={`status-badge ${String(order.order_status || 'Pending').toLowerCase()}`}>
                        {order.order_status || 'Pending'}
                      </span>
                    </div>

                    <div className="order-information">
                      <p>
                        <strong>{t.customer}:</strong> {order.customer_name}
                      </p>
                      <p>
                        <strong>{t.phone}:</strong> {order.phone}
                      </p>
                      <p>
                        <strong>{t.address}:</strong> {order.delivery_address}
                      </p>
                      <p>
                        <strong>{t.total}:</strong>{' '}
                        {Number(order.total_amount || 0).toLocaleString()} ETB
                      </p>
                    </div>

                    <div className="ordered-items">
                      <h4>{t.orderedMedicines}</h4>

                      {order.items?.length ? (
                        order.items.map((item, index) => (
                          <p key={item.order_item_id || index}>
                            💊 {item.product_name || item.name || 'Medicine'}
                            {' — '}
                            {t.quantity}: {item.quantity}
                            {item.dosage_instructions ? ` · Dosage: ${item.dosage_instructions}` : ''}
                          </p>
                        ))
                      ) : (
                        <p>Order item details unavailable.</p>
                      )}
                    </div>

                    {order.prescription_file && (
                      <div
                        className="content-card"
                        style={{
                          marginTop: 14,
                          padding: 16,
                          border: '1px solid #e4eaf0'
                        }}
                      >
                        <h4 style={{ marginTop: 0 }}>
                          🩺 Prescription Review
                        </h4>

                        <p>
                          <strong>Prescription status:</strong>{' '}
                          <span className={`status-badge ${String(order.prescription_status || 'Pending').toLowerCase()}`}>
                            {order.prescription_status || 'Pending'}
                          </span>
                        </p>

                        <button
                          type="button"
                          className="text-action"
                          onClick={() => viewPrescription(order.order_id)}
                        >
                          View Uploaded Prescription
                        </button>

                        {order.prescription_notes && (
                          <p style={{ marginBottom: 8 }}>
                            <strong>Review notes:</strong>{' '}
                            {order.prescription_notes}
                          </p>
                        )}

                        {order.prescription_status !== 'Approved' && (
                          <>
                            <label
                              htmlFor={`prescription-notes-${order.order_id}`}
                              style={{ display: 'block', marginTop: 12 }}
                            >
                              Review notes
                            </label>

                            <textarea
                              id={`prescription-notes-${order.order_id}`}
                              value={prescriptionNotes[order.order_id] || ''}
                              onChange={e =>
                                setPrescriptionNotes(previous => ({
                                  ...previous,
                                  [order.order_id]: e.target.value
                                }))
                              }
                              placeholder="Add a note (required when rejecting)"
                              rows={3}
                              style={{
                                width: '100%',
                                boxSizing: 'border-box',
                                margin: '8px 0',
                                padding: 10,
                                borderRadius: 8,
                                border: '1px solid #ccd5df'
                              }}
                            />

                            <div style={{
                              display: 'flex',
                              gap: 8,
                              flexWrap: 'wrap'
                            }}>
                              <button
                                type="button"
                                className="primary-button"
                                disabled={prescriptionBusyId === order.order_id}
                                onClick={() =>
                                  reviewPrescription(order.order_id, 'Approved')
                                }
                              >
                                ✓ Approve Prescription
                              </button>

                              <button
                                type="button"
                                className="text-action"
                                disabled={prescriptionBusyId === order.order_id}
                                onClick={() =>
                                  reviewPrescription(order.order_id, 'Rejected')
                                }
                              >
                                ✕ Reject Prescription
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {order.is_archived ? (
                      <button
                        type="button"
                        className="primary-button"
                        style={{ marginTop: 12 }}
                        onClick={() => restoreOrder(order.order_id)}
                      >
                        ↩ Restore Order
                      </button>
                    ) : adminRole === 'admin' ? (
                      <button
                        type="button"
                        className="text-action"
                        style={{ marginTop: 12, color: '#b91c1c' }}
                        onClick={() => openArchiveModal(order)}
                      >
                        Archive Order
                      </button>
                    ) : null}

                    {!order.is_archived && <div className="order-status-control">
                      <label>{t.status}</label>
                      <select
                        value={order.order_status || 'Pending'}
                        onChange={e =>
                          updateStatus(order.order_id, e.target.value)
                        }
                      >
                        {statuses.map(status => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      {order.prescription_file &&
                        order.prescription_status !== 'Approved' && (
                          <small style={{
                            display: 'block',
                            marginTop: 6,
                            color: '#a15c00'
                          }}>
                            Order processing is blocked until the prescription is approved.
                          </small>
                        )}
                    </div>}

                  </article>
                ))}
              </div>
            )}

          </section>
        )}

        {/* PROFILE PAGE */}
        {activePage === 'My Profile' && (
          <section className="admin-page-content">

            <div className="page-intro">
              <div>
                <h2>{t.profile}</h2>
                <p>View your administrator profile information.</p>
              </div>
            </div>

            <div className="profile-layout">

              <div className="content-card profile-photo-card">
                <h3>{t.uploadPhoto}</h3>

                <div className="large-profile-avatar">
                  {profilePicture ? (
                    <img src={profilePicture} alt="Administrator profile" />
                  ) : (
                    <span>{adminName.charAt(0).toUpperCase()}</span>
                  )}
                </div>

                <p className="profile-photo-hint">
                  {profilePicture ? t.changePhoto : t.noImage}
                </p>

                <label className="upload-photo-button">
                  📷 {t.uploadPhoto}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProfilePicture}
                    hidden
                  />
                </label>

                <small>Image files only. Maximum size: 5 MB.</small>
              </div>

              <div className="content-card profile-details-card">
                <h3>{t.profileInfo}</h3>

                <div className="profile-detail-row">
                  <span>👤 {t.name}</span>
                  <strong>{adminName}</strong>
                </div>

                <div className="profile-detail-row">
                  <span>✉ {t.email}</span>
                  <strong>{email}</strong>
                </div>

                <div className="profile-detail-row">
                  <span>🛡 {t.role}</span>
                  <strong>{adminRole}</strong>
                </div>

                <div className="profile-detail-row">
                  <span>🏥 {t.system}</span>
                  <strong>Haramaya Online Pharmacy</strong>
                </div>

                <div className="profile-detail-row">
                  <span>💰 {t.currency}</span>
                  <strong>Ethiopian Birr (ETB)</strong>
                </div>
              </div>

            </div>

          </section>
        )}

        {/* SETTINGS PAGE */}
        {activePage === 'Settings' && (
          <section className="admin-page-content">

            <div className="page-intro">
              <div>
                <h2>{t.settings}</h2>
                <p>Customize your pharmacy dashboard.</p>
              </div>
            </div>

            <div className="content-card settings-card">

              <div className="settings-heading">
                <div className="settings-icon">🌐</div>
                <div>
                  <h3>{t.language}</h3>
                  <p>{t.chooseLanguage}</p>
                </div>
              </div>

              <div className="language-options">
                {[
                  { value: 'English', label: 'English', flag: '🇬🇧' },
                  { value: 'Afaan Oromo', label: 'Afaan Oromo', flag: '🇪🇹' },
                  { value: 'Amharic', label: 'Amharic', flag: '🇪🇹' },
                  { value: 'Somali', label: 'Somali', flag: '🇸🇴' },
                  { value: 'Arabic', label: 'العربية (Arabic)', flag: '🇸🇦' }
                ].map(item => (
                  <button
                    type="button"
                    key={item.value}
                    className={
                      language === item.value
                        ? 'language-option selected'
                        : 'language-option'
                    }
                    onClick={() => {
                      setLanguage(item.value);
                      showMessage(`Dashboard language changed to ${item.label}.`);
                    }}
                  >
                    <span>{item.flag}</span>
                    <strong>{item.label}</strong>
                    <span className="language-check">
                      {language === item.value ? '✓' : ''}
                    </span>
                  </button>
                ))}
              </div>

              <div className="settings-information">
                <div>
                  <span>{t.currency}</span>
                  <strong>Ethiopian Birr (ETB)</strong>
                </div>
                <div>
                  <span>{t.system}</span>
                  <strong>Haramaya Online Pharmacy</strong>
                </div>
                <div>
                  <span>{t.project}</span>
                  <strong>DBMS Course Project</strong>
                </div>
              </div>

            </div>

          </section>
        )}

        {/* ABOUT PAGE */}
        {activePage === 'About' && (
          <section className="admin-page-content">

            <div className="about-hero">
              <div className="about-logo">✚</div>
              <h2>{t.aboutTitle}</h2>
              <p>{t.aboutText}</p>
            </div>

            <div className="about-cards">
              <div className="content-card">
                <span className="about-card-icon">🏥</span>
                <h3>Our System</h3>
                <p>
                  A pharmacy management platform for managing medicines,
                  customer orders, inventory, and administrator activities.
                </p>
              </div>

              <div className="content-card">
                <span className="about-card-icon">🎓</span>
                <h3>Academic Project</h3>
                <p>
                  Haramaya Online Pharmacy is developed as a Database
                  Management Systems course project.
                </p>
              </div>

              <div className="content-card">
                <span className="about-card-icon">💊</span>
                <h3>Our Services</h3>
                <p>
                  Medicine inventory management, order monitoring,
                  customer order processing, and pharmacy administration.
                </p>
              </div>
            </div>

            <div className="about-footer">
              <strong>Haramaya Online Pharmacy</strong>
              <span>Your Health, Our Priority</span>
              <small>Currency: Ethiopian Birr (ETB)</small>
            </div>

          </section>
        )}

      </motion.main>

      {/* PRESCRIPTION PREVIEW */}
      {prescriptionPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Prescription image"
          onClick={() => {
            URL.revokeObjectURL(prescriptionPreview);
            setPrescriptionPreview('');
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(10, 20, 35, 0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: 14,
              padding: 16,
              maxWidth: 'min(900px, 95vw)',
              maxHeight: '90vh',
              overflow: 'auto'
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              marginBottom: 12
            }}>
              <strong>Uploaded Prescription</strong>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(prescriptionPreview);
                  setPrescriptionPreview('');
                }}
              >
                Close ✕
              </button>
            </div>

            <img
              src={prescriptionPreview}
              alt="Customer uploaded prescription"
              style={{
                display: 'block',
                maxWidth: '100%',
                maxHeight: '75vh',
                objectFit: 'contain'
              }}
            />
          </div>
        </div>
      )}

      {/* PAYMENT RECEIPT PREVIEW */}
      {paymentReceiptPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Payment receipt"
          onClick={() => {
            URL.revokeObjectURL(paymentReceiptPreview);
            setPaymentReceiptPreview('');
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(10, 20, 35, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: 14,
              padding: 16,
              maxWidth: 'min(900px, 95vw)',
              maxHeight: '90vh',
              overflow: 'auto'
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              marginBottom: 12
            }}>
              <strong>Customer Payment Receipt</strong>

              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(paymentReceiptPreview);
                  setPaymentReceiptPreview('');
                }}
              >
                Close ✕
              </button>
            </div>

            <img
              src={paymentReceiptPreview}
              alt="Customer payment receipt"
              style={{
                display: 'block',
                maxWidth: '100%',
                maxHeight: '75vh',
                objectFit: 'contain'
              }}
            />
          </div>
        </div>
      )}

      {/* CUSTOM ARCHIVE ORDER CONFIRMATION MODAL */}
      <ArchiveOrderModal
        isOpen={showArchiveModal}
        order={selectedArchiveOrder}
        onClose={closeArchiveModal}
        onConfirm={archiveOrder}
      />

    </div>
  );
}

export default AdminDashboard;
