import { NextResponse } from "next/server";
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
      "Dhokla"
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
      "Dilwale Dulhania Le Jayenge"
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
      "Agra"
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
      "Okhli"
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
      "Chess"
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
      "Tempo"
    ],
  },
];

async function fetchWordFromOpenAI(categoryName: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your_openai_api_key_here") {
    throw new Error("OpenAI API key not configured");
  }

  const apiCall = openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a creative word generator helper for a party game called 'Imposter'. You need to suggest a single, simple, easy-to-understand word that belongs to the given category. It MUST be highly relevant to an Indian context (e.g. popular food, transport, places, items, movies, sports in India). Return ONLY the word itself, with no punctuation or markdown formatting, capitalize it.",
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

export async function GET() {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

  try {
    const word = await fetchWordFromOpenAI(category.name);
    return NextResponse.json({
      category: category.name,
      word: word,
      source: "openai",
    });
  } catch (error: any) {
    console.warn("Failed to fetch word from OpenAI, falling back to offline list. Error:", error.message || error);
    const fallbackWord = category.words[Math.floor(Math.random() * category.words.length)];
    return NextResponse.json({
      category: category.name,
      word: fallbackWord.toUpperCase(),
      source: "offline",
    });
  }
}
