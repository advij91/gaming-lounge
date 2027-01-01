import { NextRequest, NextResponse } from "next/server";
import { OpenAI } from "openai";

// OpenAI client is instantiated lazily inside fetchWordFromOpenAI when OPENAI_API_KEY is configured

interface Category {
  name: string;
  words: string[];
}

const CATEGORIES: Category[] = [
  {
    name: "Indian Food",
    words: [
      "Samosa",
      "Biryani",
      "Dosa",
      "Paneer Tikka",
      "Gulab Jamun",
      "Jalebi",
      "Pani Puri",
      "Chole Bhature",
      "Idli",
      "Butter Chicken",
      "Pav Bhaji",
      "Kachori",
      "Rasgulla",
      "Tandoori Chicken",
      "Dhokla",
      "Rasmalai",
      "Lassi",
      "Dal Makhani",
      "Kulfi",
      "Aloo Paratha",
      "Papad"
    ],
  },
  {
    name: "Bollywood & Cinema",
    words: [
      "Sholay",
      "Lagaan",
      "Dangal",
      "Rajinikanth",
      "Amitabh Bachchan",
      "Shah Rukh Khan",
      "Bahubali",
      "Gabbar Singh",
      "3 Idiots",
      "Oscar",
      "Mughal-E-Azam",
      "Dilwale Dulhania Le Jayenge",
      "Salman Khan",
      "Karan Johar",
      "Item Song",
      "Popcorn",
      "Nepotism",
      "Interval"
    ],
  },
  {
    name: "Indian Cities & Places",
    words: [
      "Mumbai",
      "Taj Mahal",
      "Goa",
      "Delhi",
      "Bengaluru",
      "Jaipur",
      "Kolkata",
      "Varanasi",
      "Kerala",
      "Kashmir",
      "Shimla",
      "Amritsar",
      "Darjeeling",
      "Agra",
      "Hyderabad",
      "Chennai",
      "Manali",
      "Pune",
      "Ladakh",
      "Udaipur"
    ],
  },
  {
    name: "Indian Household Items",
    words: [
      "Belan",
      "Kadhai",
      "Balti",
      "Jharoo",
      "Chimta",
      "Tawa",
      "Pressure Cooker",
      "Matka",
      "Agarbatti",
      "Lota",
      "Pikdan",
      "Okhli",
      "Mortein",
      "Godrej Almirah",
      "Pochha",
      "Thermos",
      "Channi",
      "Macchar Agarbatti",
      "KFC"
    ],
  },
  {
    name: "Indian Sports & Games",
    words: [
      "Cricket",
      "Kabaddi",
      "Carrom",
      "Ludo",
      "Gilli Danda",
      "Kho Kho",
      "Pithoo",
      "Kite Flying",
      "Badminton",
      "Chess",
      "Snakes and Ladders",
      "Hockey",
      "Wrestling",
      "Gully Cricket"
    ],
  },
  {
    name: "Transportation in India",
    words: [
      "Auto Rickshaw",
      "Metro Train",
      "Local Train",
      "Bullet Train",
      "Royal Enfield Bullet",
      "Cycle Rickshaw",
      "Tata Truck",
      "Tractor",
      "Tempo",
      "Ola",
      "Uber",
      "Scooty",
      "Activa",
      "Hero Honda",
      "Sleeper Bus",
      "Scooty",
      "Challan",
      "Black and Yellow Taxi",
      "Jugaad Vehicle"
    ],
  },
  {
    name: "Indian Tech & Corporate Culture",
    words: [
      "Notice Period",
      "Appraisal",
      "Work From Home",
      "CTC package",
      "Bengaluru Traffic",
      "LinkedIn Post",
      "Tea Break",
      "Onsite Opportunity",
      "Resignation",
      "SaaS Startup",
      "Manager",
      "HR Rangoli"
    ],
  },
  {
    name: "Brands & Companies in India",
    words: [
      "Tata",
      "Reliance Jio",
      "Amul",
      "Maggi",
      "Parle-G",
      "Haldiram's",
      "Infosys",
      "Zomato",
      "Maruti Suzuki",
      "Thums Up",
      "Bata",
      "Airtel"
    ],
  },
  {
    name: "Indian Festivals & Celebrations",
    words: [
      "Diwali",
      "Holi",
      "Eid",
      "Christmas",
      "Navratri",
      "Ganesh Chaturthi",
      "Durga Puja",
      "Janmashtami",
      "Pongal",
      "Baisakhi",
      "Raksha Bandhan",
      "Karwa Chauth",
      "Onam",
      "Lohri",
      "New Year",
      "Birthday",
      "Anniversary",
      "Wedding",
      "Farewell",
      "Kitty Party"
    ],
  },
  {
    name: "Indian Street Food & Snacks",
    words: [
      "Chai",
      "Vada Pav",
      "Pakoda",
      "Bhel Puri",
      "Sev Puri",
      "Jalebi",
      "Samosa",
      "Kachori",
      "Golgappa",
      " Pani Puri",
      "Bhutta",
      "Mirchi Bada",
      "Masala Dosa",
      "Cutting Chai",
      "Chaat",
      "Bread Pakoda"
    ],
  },
  {
    name: "Indian Kitchen Items",
    words: [
      "Tawa",
      "Kadhai",
      "Rolling Pin (Belan)",
      "Mortar & Pestle (Okhli/Sil Batta)",
      "Pressure Cooker",
      "Lota",
      "Channi",
      "Chimta (Tongs)",
      "Matka (Clay Pot)",
      "Gas Cylinder",
      "Chai Strainer"
    ],
  },
  {
    name: "Indian Household & Cleaning Items",
    words: [
      "Jharoo (Broom)",
      "Pochha (Mop)",
      "Mortein (Mosquito Coil/Spray)",
      "Lizol",
      "Phenyle",
      "Toilet Brush",
      "Buckets",
      "Terry Towels",
      "Washing Soap (Nirma/Lifebuoy)",
      "Detergent Powder (Surf/Nirma)"
    ],
  },
  {
    name: "Indian Drinks & Beverages",
    words: [
      "Masala Chai",
      "Filter Coffee",
      "Lassi",
      "Buttermilk (Chaas)",
      "Suleimani Chai",
      "Nimbu Pani",
      "Sugarcane Juice (Ganne ka Ras)",
      "Rose Milk",
      "Sharbat",
      "Turmeric Milk (Haldi Doodh)"
    ],
  },
  {
    name: "Indian Wedding & Event Elements",
    words: [
      "DJ",
      "Photographer",
      "Barat",
      "Safa (Turban)",
      "Sehra",
      "Firecrackers",
      "Rangoli",
      "Bouquet",
      "Reception",
      "Return Gifts",
      "Catering"
    ],
  },
  {
    name: "Indian Street Foods",
    words: [
      "Chaat",
      "Pav Bhaji",
      "Jalebi",
      "Samosa",
      "Kachori",
      "Vada Pav",
      "Gol Gappa",
      "Pani Puri",
      "Bhel Puri",
      "Mirchi Bada"
    ],
  },
  {
    name: "Indian Vehicles & Transport",
    words: [
      "Auto Rickshaw",
      "Cycle Rickshaw",
      "Tata Truck",
      "Tempo",
      "Activa",
      "Bullet (Motorcycle)",
      "Challan",
      "Indian Railways",
      "Metro",
      "Jugaad"
    ],
  },
];

const OFFLINE_HINTS: Record<string, string> = {
  "3 IDIOTS": "CAMPUS",
  "ACTIVA": "SCOOTER",
  "AGARBATTI": "SMOKE",
  "AGRA": "MONUMENT",
  "AIRTEL": "NETWORK",
  "ALOO PARATHA": "STUFFED",
  "AMITABH BACHCHAN": "BARITONE",
  "AMRITSAR": "SHRINE",
  "AMUL": "DAIRY",
  "ANNIVERSARY": "MILESTONE",
  "APPRAISAL": "REVIEW",
  "AUTO RICKSHAW": "METER",
  "BADMINTON": "RACKET",
  "BAHUBALI": "KINGDOM",
  "BAISAKHI": "HARVEST",
  "BALTI": "PLASTIC",
  "BARAT": "PROCESSION",
  "BATA": "FOOTWEAR",
  "BELAN": "WOODEN",
  "BENGALURU": "GARDENS",
  "BENGALURU TRAFFIC": "GRIDLOCK",
  "BHEL PURI": "CRUNCHY",
  "BHUTTA": "ROASTED",
  "BIRTHDAY": "CANDLES",
  "BIRYANI": "SAFFRON",
  "BLACK AND YELLOW TAXI": "CAB",
  "BOUQUET": "PETALS",
  "BREAD PAKODA": "BATTER",
  "BUCKETS": "WATER",
  "BULLET (MOTORCYCLE)": "THUMP",
  "BULLET TRAIN": "SPEED",
  "BUTTER CHICKEN": "CREAMY",
  "BUTTERMILK (CHAAS)": "SPICED",
  "CARROM": "STRIKER",
  "CATERING": "BUFFET",
  "CHAAT": "TANGY",
  "CHAI": "KETTLE",
  "CHAI STRAINER": "MESH",
  "CHALLAN": "TICKET",
  "CHANNI": "SIEVE",
  "CHENNAI": "COAST",
  "CHESS": "CHECKMATE",
  "CHIMTA": "METAL",
  "CHIMTA (TONGS)": "GRIP",
  "CHOLE BHATURE": "FLUFFY",
  "CHRISTMAS": "STOCKING",
  "CRICKET": "WICKET",
  "CTC PACKAGE": "SALARY",
  "CUTTING CHAI": "HALF",
  "CYCLE RICKSHAW": "PEDAL",
  "DAL MAKHANI": "SIMMERED",
  "DANGAL": "AKHADA",
  "DARJEELING": "HILLS",
  "DELHI": "CAPITAL",
  "DETERGENT POWDER (SURF/NIRMA)": "FOAM",
  "DHOKLA": "STEAMED",
  "DILWALE DULHANIA LE JAYENGE": "TRAIN",
  "DIWALI": "LIGHTS",
  "DJ": "SPEAKERS",
  "DOSA": "CRISPY",
  "DURGA PUJA": "PANDAL",
  "EID": "CRESCENT",
  "FAREWELL": "GOODBYE",
  "FILTER COFFEE": "DECOCTION",
  "FIRECRACKERS": "SPARK",
  "GABBAR SINGH": "VILLAIN",
  "GANESH CHATURTHI": "MODAK",
  "GAS CYLINDER": "STOVE",
  "GILLI DANDA": "STICK",
  "GOA": "BEACH",
  "GODREJ ALMIRAH": "LOCKER",
  "GOL GAPPA": "HOLLOW",
  "GOLGAPPA": "HOLLOW",
  "GULAB JAMUN": "SYRUP",
  "GULLY CRICKET": "LANE",
  "HALDIRAM'S": "SNACKS",
  "HERO HONDA": "MILEAGE",
  "HOCKEY": "TURF",
  "HOLI": "SPLASH",
  "HR RANGOLI": "FRIDAY",
  "HYDERABAD": "PEARLS",
  "IDLI": "SOFT",
  "INDIAN RAILWAYS": "BERTH",
  "INFOSYS": "CAMPUS",
  "INTERVAL": "BREAK",
  "ITEM SONG": "CHORUS",
  "JAIPUR": "PINK",
  "JALEBI": "SPIRAL",
  "JANMASHTAMI": "FLUTE",
  "JHAROO": "DUST",
  "JHAROO (BROOM)": "SWEEP",
  "JUGAAD": "HACK",
  "JUGAAD VEHICLE": "MAKESHIFT",
  "KABADDI": "RAID",
  "KACHORI": "FLAKY",
  "KADHAI": "IRON",
  "KARAN JOHAR": "COUCH",
  "KARWA CHAUTH": "MOON",
  "KASHMIR": "VALLEY",
  "KERALA": "BACKWATERS",
  "KFC": "BUCKET",
  "KHO KHO": "CHASE",
  "KITE FLYING": "TERRACE",
  "KITTY PARTY": "GOSSIP",
  "KOLKATA": "TRAM",
  "KULFI": "STICK",
  "LADAKH": "PASS",
  "LAGAAN": "MATCH",
  "LASSI": "CHURNED",
  "LINKEDIN POST": "HUMBLEBRAG",
  "LIZOL": "FLOOR",
  "LOCAL TRAIN": "RUSH",
  "LOHRI": "BONFIRE",
  "LOTA": "BRASS",
  "LUDO": "TOKEN",
  "MACCHAR AGARBATTI": "COIL",
  "MAGGI": "NOODLES",
  "MANAGER": "DEADLINE",
  "MANALI": "SNOW",
  "MARUTI SUZUKI": "HATCHBACK",
  "MASALA CHAI": "GINGER",
  "MASALA DOSA": "POTATO",
  "MATKA": "EARTHEN",
  "MATKA (CLAY POT)": "COOL",
  "METRO": "TOKEN",
  "METRO TRAIN": "SUBWAY",
  "MIRCHI BADA": "PEPPER",
  "MORTAR & PESTLE (OKHLI/SIL BATTA)": "GRIND",
  "MORTEIN": "MOSQUITO",
  "MORTEIN (MOSQUITO COIL/SPRAY)": "BUZZ",
  "MUGHAL-E-AZAM": "EPIC",
  "MUMBAI": "HARBOUR",
  "NAVRATRI": "GARBA",
  "NEPOTISM": "DYNASTY",
  "NEW YEAR": "COUNTDOWN",
  "NIMBU PANI": "CITRUS",
  "NOTICE PERIOD": "EXIT",
  "OKHLI": "POUND",
  "OLA": "PICKUP",
  "ONAM": "FEAST",
  "ONSITE OPPORTUNITY": "PASSPORT",
  "OSCAR": "STATUETTE",
  "PAKODA": "MONSOON",
  "PANEER TIKKA": "SKEWER",
  "PANI PURI": "SPLASH",
  "PAPAD": "ROAST",
  "PARLE-G": "BISCUIT",
  "PAV BHAJI": "MASHED",
  "PHENYLE": "WASH",
  "PHOTOGRAPHER": "FLASH",
  "PIKDAN": "BRASS",
  "PITHOO": "STONES",
  "POCHHA": "DAMP",
  "POCHHA (MOP)": "FLOOR",
  "PONGAL": "SUN",
  "POPCORN": "CINEMA",
  "PRESSURE COOKER": "WHISTLE",
  "PUNE": "CAMPUS",
  "RAJINIKANTH": "SHADES",
  "RAKSHA BANDHAN": "THREAD",
  "RANGOLI": "POWDER",
  "RASGULLA": "SPONGY",
  "RASMALAI": "PISTACHIO",
  "RECEPTION": "STAGE",
  "RELIANCE JIO": "DATA",
  "RESIGNATION": "LETTER",
  "RETURN GIFTS": "FAVOURS",
  "ROLLING PIN (BELAN)": "DOUGH",
  "ROSE MILK": "CHILLED",
  "ROYAL ENFIELD BULLET": "HIGHWAY",
  "SAAS STARTUP": "SUBSCRIPTION",
  "SAFA (TURBAN)": "FOLD",
  "SALMAN KHAN": "BRACELET",
  "SAMOSA": "TRIANGLE",
  "SCOOTY": "STORAGE",
  "SEHRA": "VEIL",
  "SEV PURI": "FLAT",
  "SHAH RUKH KHAN": "ROMANCE",
  "SHARBAT": "SYRUP",
  "SHIMLA": "RIDGE",
  "SHOLAY": "COINS",
  "SLEEPER BUS": "OVERNIGHT",
  "SNAKES AND LADDERS": "BOARD",
  "SUGARCANE JUICE (GANNE KA RAS)": "CRUSHED",
  "SULEIMANI CHAI": "LEMON",
  "TAJ MAHAL": "MARBLE",
  "TANDOORI CHICKEN": "CLAY",
  "TATA": "STEEL",
  "TATA TRUCK": "HORN",
  "TAWA": "FLAT",
  "TEA BREAK": "STRETCH",
  "TEMPO": "CARGO",
  "TERRY TOWELS": "COTTON",
  "THERMOS": "FLASK",
  "THUMS UP": "FIZZ",
  "TOILET BRUSH": "SCRUB",
  "TRACTOR": "FIELD",
  "TURMERIC MILK (HALDI DOODH)": "WARM",
  "UBER": "DROP",
  "UDAIPUR": "LAKES",
  "VADA PAV": "SLIDER",
  "VARANASI": "GHATS",
  "WASHING SOAP (NIRMA/LIFEBUOY)": "BAR",
  "WEDDING": "GARLAND",
  "WORK FROM HOME": "LAPTOP",
  "WRESTLING": "MAT",
  "ZOMATO": "DELIVERY",
};

const CATEGORY_FALLBACK_HINTS: Record<string, string> = {
  "Indian Food": "SAVOURY",
  "Bollywood & Cinema": "SPOTLIGHT",
  "Indian Cities & Places": "MAP",
  "Indian Household Items": "SHELF",
  "Indian Sports & Games": "SCORE",
  "Transportation in India": "ROUTE",
  "Indian Tech & Corporate Culture": "OFFICE",
  "Brands & Companies in India": "LOGO",
  "Indian Festivals & Celebrations": "CROWD",
  "Indian Street Food & Snacks": "STALL",
  "Indian Kitchen Items": "COUNTER",
  "Indian Household & Cleaning Items": "CHORE",
  "Indian Drinks & Beverages": "SIP",
  "Indian Wedding & Event Elements": "GUESTS",
  "Indian Street Foods": "CART",
  "Indian Vehicles & Transport": "WHEEL",
};

function getOfflineHint(word: string, categoryName: string): string {
  const normalized = word.trim().toUpperCase();
  const mapped = OFFLINE_HINTS[normalized];
  if (mapped && mapped !== normalized) {
    return mapped;
  }
  const fallback = CATEGORY_FALLBACK_HINTS[categoryName];
  if (fallback && fallback !== normalized) {
    return fallback;
  }
  return "CLUE";
}

function sanitizeHint(rawHint: unknown, secretWord: string, categoryName: string): string {
  if (typeof rawHint !== "string") {
    return getOfflineHint(secretWord, categoryName);
  }
  const cleaned = rawHint
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .split(/\s+/)[0]
    ?.toUpperCase();

  if (
    !cleaned ||
    cleaned === secretWord ||
    secretWord.includes(cleaned) ||
    cleaned.includes(secretWord)
  ) {
    return getOfflineHint(secretWord, categoryName);
  }
  return cleaned;
}

async function fetchWordFromOpenAI(
  categoryName: string,
  usedWords: string[] = [],
  includeHint: boolean = false
): Promise<{ word: string; hint?: string }> {
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your_openai_api_key_here") {
    throw new Error("OpenAI API key not configured");
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const excludeInstruction = usedWords.length > 0
    ? ` The word MUST NOT be any of the following already used words (case-insensitive): ${usedWords.join(", ")}.`
    : "";

  const systemPrompt = includeHint
    ? "You are a creative word generator helper for a party game called 'Imposter'. Pick a simple, easy-to-understand word belonging to the given category that is highly relevant to an Indian context (popular food, transport, places, items, movies, sports in India). Also generate a subtle, clever ONE-WORD hint clue for the imposter: loosely associated so the imposter can bluff, NOT obvious, NOT the category name, and NOT sharing the secret word itself. Respond ONLY with raw JSON in this exact format: {\"word\":\"SECRET\",\"hint\":\"CLUE\"}." + excludeInstruction
    : "You are a creative word generator helper for a party game called 'Imposter'. You need to suggest a single, simple, easy-to-understand word that belongs to the given category. It MUST be highly relevant to an Indian context (e.g. popular food, transport, places, items, movies, sports in India). Return ONLY the word itself, with no punctuation or markdown formatting, capitalize it." + excludeInstruction;

  const apiCall = openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: `Suggest a word${includeHint ? " and subtle one-word hint" : ""} for the category: ${categoryName}`,
      },
    ],
    ...(includeHint ? { response_format: { type: "json_object" as const } } : {}),
    temperature: 0.85,
    max_tokens: includeHint ? 45 : 10,
  });

  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Request timed out (15s)")), 15000)
  );

  const response = await Promise.race([apiCall, timeout]);
  const content = response.choices[0]?.message?.content?.trim() || "";

  if (!content) {
    throw new Error("Empty response from OpenAI");
  }

  if (includeHint) {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as { word?: unknown; hint?: unknown };
      const word = typeof parsed.word === "string"
        ? parsed.word.replace(/\./g, "").trim().toUpperCase()
        : "";
      if (!word) {
        throw new Error("Empty word in OpenAI JSON response");
      }
      return {
        word,
        hint: sanitizeHint(parsed.hint, word, categoryName),
      };
    }
    const word = content.replace(/\./g, "").trim().toUpperCase();
    return {
      word,
      hint: getOfflineHint(word, categoryName),
    };
  }

  // Remove any trailing period or spaces and capitalize
  return { word: content.replace(/\./g, "").trim().toUpperCase() };
}

async function generateWord(usedWords: string[], includeHint: boolean = false) {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const upperUsed = usedWords.map((w) => w.trim().toUpperCase());

  try {
    const result = await fetchWordFromOpenAI(category.name, upperUsed, includeHint);
    if (upperUsed.includes(result.word.toUpperCase())) {
      throw new Error("OpenAI returned a duplicate word");
    }
    return NextResponse.json({
      category: category.name,
      word: result.word,
      ...(includeHint ? { hint: result.hint ?? getOfflineHint(result.word, category.name) } : {}),
      source: "openai",
    });
  } catch (error: any) {
    console.warn("Failed to fetch word from OpenAI, falling back to offline list. Error:", error.message || error);
    const upperUsedSet = new Set(upperUsed);
    const availableWords = category.words.filter((w) => !upperUsedSet.has(w.trim().toUpperCase()));
    const fallbackWord = (
      availableWords.length > 0
        ? availableWords[Math.floor(Math.random() * availableWords.length)]
        : category.words[Math.floor(Math.random() * category.words.length)]
    )
      .trim()
      .toUpperCase();

    return NextResponse.json({
      category: category.name,
      word: fallbackWord,
      ...(includeHint ? { hint: getOfflineHint(fallbackWord, category.name) } : {}),
      source: "offline",
    });
  }
}

export async function GET() {
  return generateWord([], false);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const usedWords = Array.isArray(body.usedWords) ? body.usedWords : [];
    const includeHint = Boolean(body.includeHint);
    return generateWord(usedWords, includeHint);
  } catch (error) {
    return generateWord([], false);
  }
}
