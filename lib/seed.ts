import type { AppState, Item, Supplier } from './types'

type Row = [name: string, unit: string, defaultQty: number, isDefault: boolean]

function items(prefix: string, categories: Record<string, Row[]>): Item[] {
  let i = 0
  return Object.entries(categories).flatMap(([category, rows]) =>
    rows.map(([name, unit, defaultQty, isDefault]) => ({
      id: `${prefix}-${++i}`,
      name,
      category,
      unit,
      defaultQty,
      isDefault,
    })),
  )
}

export const rahatSupplier: Supplier = {
  id: 'rahat',
  name: 'רהט',
  phone: '0500000000',
  greeting: 'היי, הזמנה מרהט:',
  footer: 'תודה!',
  items: items('rahat', {
    'כוסות ומכסים': [
      ['כוס אספרסו', 'שרוול', 1, false],
      ['כוס 9oz', 'שרוול', 1, false],
      ['מכסה 9', 'שרוול', 1, false],
      ['כוס 12oz', 'שרוול', 1, false],
      ['מכסה 12', 'שרוול', 1, false],
      ['כוס אייס', 'שרוול', 1, false],
      ['מכסה כיפה', 'שרוול', 1, false],
      ['מכסה 95 שטוח עם חור', 'שרוול', 1, false],
      ['מנשא כוסות', 'חבילה', 1, false],
      ['חבק', 'חבילה', 1, false],
      ['בוחשנים', 'חבילה', 1, false],
      ['קשים', 'חבילה', 1, false],
    ],
    'אריזות וקופסאות': [
      ['קערת נעם', 'חבילה', 1, false],
      ['מכסה נעם', 'חבילה', 1, false],
      ['קופסת פיצה', 'חבילה', 1, false],
      ['שקיות 12 לבן', 'חבילה', 1, false],
      ['שקית פיתה', 'חבילה', 1, false],
      ['שקית דליה', 'חבילה', 1, false],
      ['שקיות זבל', 'גליל', 1, false],
      ['נייר אפייה', 'חבילה', 1, false],
      ['נילון נצמד', 'גליל', 1, false],
    ],
    'נייר וניקיון': [
      ['נייר טואלט', 'חבילה', 1, false],
      ['תעשיית נייר', 'גליל', 1, false],
      ['צץ רץ', 'חבילה', 1, false],
      ['מפיות', 'חבילה', 1, false],
      ['מילוי מגבונים', 'חבילה', 1, false],
      ['אקונומיקה', 'ג׳ריקן', 1, false],
      ['נוזל כלים DG-731', 'ג׳ריקן', 1, false],
      ['סיגל 60', 'יח׳', 1, false],
      ['כפפות L', 'קופסה', 1, false],
    ],
  }),
  categories: ['כוסות ומכסים', 'אריזות וקופסאות', 'נייר וניקיון'],
}

export const SEED_VERSION = 2

const suppliers: Supplier[] = [
  {
    id: 'cohen',
    name: 'כהן',
    phone: '0500000000',
    greeting: 'היי כהן, אשמח להזמין:',
    footer: 'תודה!',
    items: items('cohen', {
      'חלב ותחליפים': [
        ['שיבולת שועל', 'שישייה', 1, true],
        ['סויה', 'שישיות', 1, true],
        ['חלב שקדים', 'שישייה', 1, true],
        ['מאצ׳ה שיבולת', 'יח׳', 1, false],
      ],
      'יבשים ואפייה': [
        ['גרנולה חמוציות', 'יח׳', 1, false],
        ['שמן זית 3 ל׳', 'יח׳', 1, true],
        ['דבש', 'ארגז', 1, false],
        ['טחינה 3 ק״ג', 'יח׳', 1, true],
        ['שקד פרוס', 'ארגז', 1, true],
        ['קינואה', 'יח׳', 1, true],
        ['פרלינים שוקולד', 'קופסה', 1, true],
        ['אבקת סוכר 1 ק״ג', 'יח׳', 1, false],
        ['שוקולית', 'ארגז', 1, false],
        ['אייס קפה', 'ארגז', 1, false],
        ['סוכר לבן 10 ק״ג', 'יח׳', 1, false],
      ],
      'רטבים וממרחים': [
        ['מיונז', 'יח׳', 1, false],
        ['רטבים בקילו', 'יח׳', 1, true],
        ['ממרח ארטישוק', 'ארגז', 2, true],
        ['ממרח זיתים', 'ארגז', 1, true],
        ['פסטו', 'ארגז', 1, true],
        ['עגבניות מיובשות', 'ארגז', 1, true],
        ['בלסמי מצומצם', 'יח׳', 1, false],
      ],
      'תבלינים וזרעים': [
        ['שומשום שחור', 'יח׳', 1, true],
        ['שומשום', 'יח׳', 1, false],
        ['שום גבישי', 'יח׳', 1, false],
        ['בצל יבש', 'יח׳', 1, false],
        ['חמניה', 'יח׳', 1, true],
        ['זעתר', 'יח׳', 1, false],
        ['אורגנו', 'יח׳', 1, false],
        ['פלפל שחור', 'יח׳', 1, false],
      ],
      תיונים: [
        ['תיונים - רגיל', 'קופסה', 1, false],
        ['תיונים - לימונית לואיזה', 'קופסה', 1, true],
        ['תיונים - ארל גריי', 'קופסה', 1, false],
        ['תיונים - קמומיל', 'קופסה', 1, true],
        ['תיונים - ירוק סיני', 'קופסה', 1, false],
      ],
    }),
  },
  {
    id: 'yarkan',
    name: 'ירקן',
    phone: '0500000000',
    greeting: 'למחר',
    footer: 'תודה',
    items: items('yarkan', {
      'ירקות וביצים': [
        ['עלי בייבי', 'יח׳', 1, true],
        ['עגבניה', 'ק״ג', 1, true],
        ['שרי', 'יח׳', 1, true],
        ['בצל ירוק', 'יח׳', 2, true],
        ['פטרוזיליה', 'יח׳', 1, true],
        ['פלפל אדום', 'ק״ג', 2, true],
        ['מלפפון גדול', 'ק״ג', 2, true],
        ['לימון', 'ק״ג', 3, true],
        ['צנונית', 'יח׳', 1, true],
        ['פיטריות', 'יח׳', 1, true],
        ['קישוא', 'ק״ג', 1, true],
        ['בצל יבש', 'ק״ג', 1, true],
        ['בטטה', 'ק״ג', 2, true],
        ['ביצים', 'תבנית', 2, true],
      ],
    }),
  },
  {
    id: 'dairy',
    name: 'מחלבה',
    phone: '0500000000',
    greeting: 'היי, הזמנת חלב למחר:',
    footer: 'תודה!',
    items: items('dairy', {
      'חלב ומוצריו': [
        ['חלב רגיל 3%', 'קרטון', 2, true],
        ['חלב דל 1%', 'קרטון', 1, false],
        ['שמנת מתוקה', 'יח׳', 2, false],
        ['חמאה', 'ק״ג', 1, false],
        ['גבינה צהובה פרוסה', 'ק״ג', 1, false],
      ],
    }),
  },
  {
    id: 'bakery',
    name: 'מאפייה',
    phone: '0500000000',
    greeting: 'היי, הזמנת מאפים לבוקר:',
    footer: 'תודה!',
    items: items('bakery', {
      'מאפים ולחמים': [
        ['קרואסון חמאה', 'יח׳', 15, true],
        ['קרואסון שקדים', 'יח׳', 10, true],
        ['לחם מחמצת', 'כיכר', 4, true],
        ['בייגל / לחמניות', 'יח׳', 20, false],
      ],
    }),
  },
  {
    id: 'packaging',
    name: 'חד-פעמי ואריזות',
    phone: '0500000000',
    greeting: 'היי, הזמנת אריזות:',
    footer: 'תודה!',
    items: items('packaging', {
      'כוסות ואריזות': [
        ['כוסות קפה חם 8oz', 'שרוול', 5, true],
        ['כוסות קפה קר', 'שרוול', 5, true],
      ],
    }),
  },
  rahatSupplier,
]

export const STORAGE_KEY = 'cafe-orders-v1'

export function createSeedState(): AppState {
  return {
    version: SEED_VERSION,
    suppliers,
    drafts: {},
    alerts: [
      {
        id: 'alert-yarkan',
        title: 'הזמנת חובה: ירקן למחר',
        supplierId: 'yarkan',
        frequency: 'daily',
        days: [0, 1, 2, 3, 4],
        time: '14:00',
        mandatory: true,
        enabled: true,
        escalate: true,
      },
      {
        id: 'alert-cohen',
        title: 'הזמנת חובה: יבשים וחלב - כהן',
        supplierId: 'cohen',
        frequency: 'weekly',
        days: [0, 3],
        time: '11:30',
        mandatory: true,
        enabled: true,
        escalate: true,
      },
    ],
    alertStatus: {},
    completions: {},
    history: [],
    scheduled: [],
    managerPhone: '',
  }
}
