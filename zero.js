/* من الصفر — الحروف والأصوات. كل تعليمة بالمصري، والصورة إيموجي عشان تشتغل على أي موبايل */
window.ZERO = [
  { id: 'letters', title: 'الحروف', sub: '٢٦ حرف وصوتهم', items: [
    { k: 'a', letter: 'A', say: 'ay', sound: 'أَ', ex: 'apple', exAr: 'تفاحة', emoji: '🍎' },
    { k: 'b', letter: 'B', say: 'bee', sound: 'ب', ex: 'ball', exAr: 'كورة', emoji: '⚽' },
    { k: 'c', letter: 'C', say: 'see', sound: 'ك', ex: 'cat', exAr: 'قطة', emoji: '🐱' },
    { k: 'd', letter: 'D', say: 'dee', sound: 'د', ex: 'dog', exAr: 'كلب', emoji: '🐶' },
    { k: 'e', letter: 'E', say: 'ee', sound: 'إِ', ex: 'egg', exAr: 'بيضة', emoji: '🥚' },
    { k: 'f', letter: 'F', say: 'ef', sound: 'ف', ex: 'fish', exAr: 'سمكة', emoji: '🐟' },
    { k: 'g', letter: 'G', say: 'jee', sound: 'ج', ex: 'goat', exAr: 'عنزة', emoji: '🐐' },
    { k: 'h', letter: 'H', say: 'aitch', sound: 'ه', ex: 'hand', exAr: 'إيد', emoji: '✋' },
    { k: 'i', letter: 'I', say: 'eye', sound: 'آي', ex: 'ice', exAr: 'تلج', emoji: '🧊' },
    { k: 'j', letter: 'J', say: 'jay', sound: 'دْج', ex: 'juice', exAr: 'عصير', emoji: '🧃' },
    { k: 'k', letter: 'K', say: 'kay', sound: 'ك', ex: 'key', exAr: 'مفتاح', emoji: '🔑' },
    { k: 'l', letter: 'L', say: 'el', sound: 'ل', ex: 'lion', exAr: 'أسد', emoji: '🦁' },
    { k: 'm', letter: 'M', say: 'em', sound: 'م', ex: 'milk', exAr: 'لبن', emoji: '🥛' },
    { k: 'n', letter: 'N', say: 'en', sound: 'ن', ex: 'nose', exAr: 'مناخير', emoji: '👃' },
    { k: 'o', letter: 'O', say: 'oh', sound: 'أو', ex: 'open', exAr: 'يفتح', emoji: '🚪' },
    { k: 'p', letter: 'P', say: 'pee', sound: 'پ', ex: 'pen', exAr: 'قلم', emoji: '🖊️' },
    { k: 'q', letter: 'Q', say: 'kyoo', sound: 'كْو', ex: 'queen', exAr: 'ملكة', emoji: '👑' },
    { k: 'r', letter: 'R', say: 'ar', sound: 'ر', ex: 'rice', exAr: 'رز', emoji: '🍚' },
    { k: 's', letter: 'S', say: 'es', sound: 'س', ex: 'sun', exAr: 'شمس', emoji: '☀️' },
    { k: 't', letter: 'T', say: 'tee', sound: 'ت', ex: 'tea', exAr: 'شاي', emoji: '🍵' },
    { k: 'u', letter: 'U', say: 'you', sound: 'أَ', ex: 'umbrella', exAr: 'شمسية', emoji: '☂️' },
    { k: 'v', letter: 'V', say: 'vee', sound: 'ڤ', ex: 'van', exAr: 'عربية نقل', emoji: '🚐' },
    { k: 'w', letter: 'W', say: 'double you', sound: 'و', ex: 'water', exAr: 'ميه', emoji: '💧' },
    { k: 'x', letter: 'X', say: 'ex', sound: 'إكْس', ex: 'box', exAr: 'كرتونة', emoji: '📦' },
    { k: 'y', letter: 'Y', say: 'why', sound: 'ي', ex: 'yogurt', exAr: 'زبادي', emoji: '🥣' },
    { k: 'z', letter: 'Z', say: 'zee', sound: 'ز', ex: 'zebra', exAr: 'حمار وحشي', emoji: '🦓' }
  ]},
  { id: 'pairs', title: 'أصوات مركبة', sub: 'حرفين بيطلعوا صوت واحد', items: [
    { k: 'sh', letter: 'sh', say: 'sh', sound: 'ش', ex: 'ship', exAr: 'سفينة', emoji: '🚢' },
    { k: 'ch', letter: 'ch', say: 'ch', sound: 'تش', ex: 'chair', exAr: 'كرسي', emoji: '🪑' },
    { k: 'th', letter: 'th', say: 'th', sound: 'ث', ex: 'three', exAr: 'تلاتة', emoji: '3️⃣' },
    { k: 'ck', letter: 'ck', say: 'ck', sound: 'ك', ex: 'duck', exAr: 'بطة', emoji: '🦆' },
    { k: 'ee', letter: 'ee', say: 'ee', sound: 'إِي', ex: 'see', exAr: 'يشوف', emoji: '👀' },
    { k: 'oo', letter: 'oo', say: 'oo', sound: 'أُو', ex: 'moon', exAr: 'قمر', emoji: '🌙' },
    { k: 'ai', letter: 'ai', say: 'ai', sound: 'إيه', ex: 'rain', exAr: 'مطر', emoji: '🌧️' },
    { k: 'oa', letter: 'oa', say: 'oa', sound: 'أو', ex: 'boat', exAr: 'مركب', emoji: '⛵' },
    { k: 'ar', letter: 'ar', say: 'ar', sound: 'آر', ex: 'car', exAr: 'عربية', emoji: '🚗' },
    { k: 'er', letter: 'er', say: 'er', sound: 'إِر', ex: 'water', exAr: 'ميه', emoji: '💧' },
    { k: 'ou', letter: 'ou', say: 'ou', sound: 'آو', ex: 'house', exAr: 'بيت', emoji: '🏠' },
    { k: 'igh', letter: 'igh', say: 'igh', sound: 'آي', ex: 'light', exAr: 'نور', emoji: '💡' }
  ]}
];

window.ZERO.push(
  { id: 'words', title: 'أول كلمات', sub: 'كلمة واحدة بمعناها', items: [
    { k: 'hi', en: 'hi', ar: 'أهلاً', emoji: '👋' },
    { k: 'egg', en: 'egg', ar: 'بيضة', emoji: '🥚' },
    { k: 'fish', en: 'fish', ar: 'سمكة', emoji: '🐟' },
    { k: 'hand', en: 'hand', ar: 'إيد', emoji: '✋' },
    { k: 'job', en: 'job', ar: 'شغل', emoji: '💼' },
    { k: 'key', en: 'key', ar: 'مفتاح', emoji: '🔑' },
    { k: 'milk', en: 'milk', ar: 'لبن', emoji: '🥛' },
    { k: 'pen', en: 'pen', ar: 'قلم', emoji: '🖊️' },
    { k: 'video', en: 'video', ar: 'فيديو', emoji: '🎬' },
    { k: 'send', en: 'send', ar: 'يبعت', emoji: '📤' },
    { k: 'text', en: 'text', ar: 'رسالة', emoji: '💬' },
    { k: 'time', en: 'time', ar: 'وقت', emoji: '⏰' },
    { k: 'price', en: 'price', ar: 'سعر', emoji: '🏷️' },
    { k: 'client', en: 'client', ar: 'عميل', emoji: '🤝' },
    { k: 'call', en: 'call', ar: 'مكالمة', emoji: '📞' },
    { k: 'pay', en: 'pay', ar: 'يدفع', emoji: '💵' }
  ]},
  { id: 'phrases', title: 'كلمتين مع بعض', sub: 'أول جمل قصيرة', items: [
    { k: 'thankyou', en: 'thank you', ar: 'شكرًا', emoji: '🙏' },
    { k: 'goodmorning', en: 'good morning', ar: 'صباح الخير', emoji: '🌅' },
    { k: 'howmuch', en: 'how much', ar: 'بكام؟', emoji: '💰' },
    { k: 'myname', en: 'my name', ar: 'اسمي', emoji: '🙋' },
    { k: 'goodbye', en: 'good bye', ar: 'مع السلامة', emoji: '👋' },
    { k: 'sendvideo', en: 'send video', ar: 'ابعت الفيديو', emoji: '📤' },
    { k: 'oneweek', en: 'one week', ar: 'أسبوع', emoji: '📅' },
    { k: 'no problem', en: 'no problem', ar: 'مفيش مشكلة', emoji: '👌' }
  ]}
);

/* الدروس: التلاتة الأولانيين مجانيين. كل درس 8 حروف + 4 كلمات أو جمل قصيرة */
window.ZLESSONS = [
  { id: 'l1', title: 'الدرس الأول', sub: 'الحروف A–H وأول 4 كلمات',
    letters: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], words: ['hi', 'egg', 'fish', 'hand'], phrases: [] },
  { id: 'l2', title: 'الدرس التاني', sub: 'الحروف I–P وأول 4 كلمات شغل',
    letters: ['i', 'j', 'k', 'l', 'm', 'n', 'o', 'p'], words: ['job', 'key', 'milk', 'pen'], phrases: [] },
  { id: 'l3', title: 'الدرس التالت', sub: 'الحروف Q–X وكلمتين وجملتين',
    letters: ['q', 'r', 's', 't', 'u', 'v', 'w', 'x'], words: ['video', 'send'], phrases: ['thankyou', 'goodmorning'] },
  { id: 'l4', title: 'الدرس الرابع', sub: 'آخر حرفين وأصوات مركبة',
    letters: ['y', 'z'], pairs: ['sh', 'ch', 'th', 'ck', 'ee', 'oo', 'ai', 'oa'], words: ['text', 'time'], phrases: [] },
  { id: 'l5', title: 'الدرس الخامس', sub: 'باقي الأصوات وكلمات الشغل',
    pairs: ['ar', 'er', 'ou', 'igh'], words: ['price', 'client', 'call', 'pay'], phrases: ['howmuch', 'myname'] },
  { id: 'l6', title: 'الدرس السادس', sub: 'جمل قصيرة للعميل',
    words: [], phrases: ['goodbye', 'sendvideo', 'oneweek', 'no problem'] }
];
window.ZFREE_LESSONS = 3;
