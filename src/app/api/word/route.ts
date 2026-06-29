import { NextRequest, NextResponse } from "next/server";
import { OpenAI } from "openai";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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

async function fetchWordFromOpenAI(categoryName: string, usedWords: string[] = []): Promise<string> {
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your_openai_api_key_here") {
    throw new Error("OpenAI API key not configured");
  }

  const excludeInstruction = usedWords.length > 0
    ? ` The word MUST NOT be any of the following already used words (case-insensitive): ${usedWords.join(", ")}.`
    : "";

  const apiCall = openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a creative word generator helper for a party game called 'Imposter'. You need to suggest a single, simple, easy-to-understand word that belongs to the given category. It MUST be highly relevant to an Indian context (e.g. popular food, transport, places, items, movies, sports in India). Return ONLY the word itself, with no punctuation or markdown formatting, capitalize it." + excludeInstruction,
      },
      {
        role: "user",
        content: `Suggest a word for the category: ${categoryName}`,
      },
    ],
    temperature: 0.85,
    max_tokens: 10,
  });

  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Request timed out (15s)")), 15000)
  );

  const response = await Promise.race([apiCall, timeout]);
  const word = response.choices[0]?.message?.content?.trim() || "";

  if (!word) {
    throw new Error("Empty response from OpenAI");
  }

  // Remove any trailing period or spaces and capitalize
  return word.replace(/\./g, "").toUpperCase();
}

async function generateWord(usedWords: string[]) {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const upperUsed = usedWords.map((w) => w.toUpperCase());

  try {
    const word = await fetchWordFromOpenAI(category.name, upperUsed);
    if (upperUsed.includes(word.toUpperCase())) {
      throw new Error("OpenAI returned a duplicate word");
    }
    return NextResponse.json({
      category: category.name,
      word: word,
      source: "openai",
    });
  } catch (error: any) {
    console.warn("Failed to fetch word from OpenAI, falling back to offline list. Error:", error.message || error);
    const upperUsedSet = new Set(upperUsed);
    const availableWords = category.words.filter((w) => !upperUsedSet.has(w.toUpperCase()));
    const fallbackWord =
      availableWords.length > 0
        ? availableWords[Math.floor(Math.random() * availableWords.length)]
        : category.words[Math.floor(Math.random() * category.words.length)];

    return NextResponse.json({
      category: category.name,
      word: fallbackWord.toUpperCase(),
      source: "offline",
    });
  }
}

export async function GET() {
  return generateWord([]);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const usedWords = Array.isArray(body.usedWords) ? body.usedWords : [];
    return generateWord(usedWords);
  } catch (error) {
    return generateWord([]);
  }
}
