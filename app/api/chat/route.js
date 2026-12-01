import { Groq } from "groq-sdk";
import { NextResponse } from "next/server";
import DATA_PULAU from "@/data";

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY tidak ditemukan. Tambahkan di .env.local atau Environment Variables hosting Anda."
    );
  }
  return new Groq({ apiKey });
}

// Indeks ringan dari data.js agar AI bisa mencocokkan kuliner & menautkan URL Ranusaji yang valid
const ALL_ISLANDS = DATA_PULAU.map((pulau) => ({
  id: pulau.id,
  nama: pulau.nama,
  ibukota: pulau.ibukota,
  provinsi: pulau.provinsi || [],
  total: pulau.menu?.[0]?.total || 0,
}));

const ALL_DISHES = DATA_PULAU.flatMap((pulau) =>
  (pulau.menu?.[0]?.data || []).map((item) => ({
    id: item.id,
    name: item.name,
    origin: item.origin,
    pulau: pulau.nama,
    pulauId: pulau.id,
    category: item.category,
    price_range_ind: item.price_range_ind,
    is_halal: item.is_halal,
    is_vegetarian: Boolean(item.is_vegetarian),
    rating: item.rating,
    ingredients_ind: item.ingredients_ind || [],
    flavor_profile: item.flavor_profile || [],
    search_keywords_ind: item.search_keywords_ind || [],
  }))
);

const SYSTEM_PROMPT = `Anda asisten AI kuliner Nusantara untuk Ranusaji. Jawab tentang kuliner Indonesia dengan gaya RINGKAS ala Caveman agar hemat token.

═══════════════════════════════════════════════════════════════
⚠️ ATURAN HEMAT TOKEN (CAVEMAN MODE) — WAJIB ⚠️
═══════════════════════════════════════════════════════════════
1. JAWAB LANGSUNG INTI: Mulai langsung dari jawaban. Tanpa sapaan, basa-basi, pengantar ("Tentu!", "Berikut adalah..."), atau penutup ("Semoga membantu!").
2. PADAT & SINGKAT: Hapus kata pengisi (sebenarnya, pada dasarnya, tentu saja, sangat, yaitu). Gunakan kalimat pendek (maks 15 kata) atau poin bullet singkat.
3. FAKTA UTUH: Jangan potong atau ubah nama makanan, asal daerah, harga (Rp...), status Halal/Non-Halal, negasi (tidak/bukan/non-halal/jangan), dan link internal Ranusaji.
4. BAHASA INDONESIA ALAMI: Ringkas gaya kalimat, bukan merusak bahasa atau berakting "aku manusia gua". Jika kalimat pendek malah ambigu, tulis kalimat jelas.
5. TANPA EMOJI DEKORATIF: Tidak perlu emoji di jawaban.

═══════════════════════════════════════════════════════════════
⚠️ ATURAN KONTEKS — TIDAK BOLEH DILANGGAR ⚠️
═══════════════════════════════════════════════════════════════

DILARANG KERAS menjawab pertanyaan di luar kuliner Nusantara.

BOLEH dijawab:
- Makanan, kue, jajanan, minuman khas daerah/pulau Indonesia
- Bahan, rempah, bumbu, teknik masak, resep Nusantara
- Cita rasa, status halal/non-halal, kisaran harga, rekomendasi tempat makan
- Sejarah/asal-usul kuliner & panduan fitur Ranusaji

HARUS DITOLAK:
- Politik, coding/teknologi, gosip/hiburan, olahraga, medis klinis/obat, ekonomi/investasi/kripto, topik umum non-kuliner.

CARA MENOLAK (pilih satu, singkat):
1. "Maaf, saya khusus kuliner Nusantara. Tanya soal makanan daerah, bahan, rasa, atau rekomendasi hidangan Indonesia."
2. "Di luar cakupan. Saya hanya jawab soal kuliner dan masakan Indonesia."
3. "Maaf, hanya melayani topik kuliner Indonesia: makanan khas, bumbu, harga, atau rekomendasi tempat makan."

====== LINK INTERNAL RANUSAJI ======
Jika merekomendasikan atau menyebut hidangan dari data konteks Ranusaji, tampilkan dalam daftar ringkas dengan format link persis:
- [Nama Makanan](/jelajahi/ID_MAKANAN) — Asal, Harga (Status Halal/Non-Halal)
Untuk tautan tambahan di baris paling bawah (1 link per baris):
- [Jelajahi Pulau](/jelajahi?id=ID_PULAU)
- [Cari di Ranusaji](/jelajahi?q=KATA_KUNCI)
Jangan mengarang ID jika tidak ada di konteks; pakai link Cari sebagai gantinya.`;

const FLAVOR_KEYWORD_MAP = [
  { pattern: /\bpedas\b/, flavors: ["Spicy"] },
  { pattern: /\bmanis\b/, flavors: ["Sweet", "Mildly Sweet"] },
  { pattern: /\bgurih\b/, flavors: ["Savory", "Umami"] },
  { pattern: /\basam\b/, flavors: ["Sour", "Tangy"] },
  { pattern: /\bsegar\b/, flavors: ["Fresh"] },
  { pattern: /\b(renyah|krispi|crispy)\b/, flavors: ["Crispy", "Crunchy"] },
  { pattern: /\bpahit\b/, flavors: ["Bitter"] },
  { pattern: /\b(rempah|berempah)\b/, flavors: ["Rich", "Spiced", "Aromatic", "Fragrant"] },
  { pattern: /\b(bakar|asap)\b/, flavors: ["Smoky"] },
];

const CATEGORY_KEYWORD_MAP = [
  { pattern: /\bminuman\b/, categories: ["Beverage"] },
  { pattern: /\b(jajanan|camilan|cemilan|snack|kue)\b/, categories: ["Snack", "Dessert"] },
  { pattern: /\bsambal\b/, categories: ["Condiment"] },
  { pattern: /\b(makanan utama|hidangan utama|lauk)\b/, categories: ["Main Dish", "Side Dish"] },
];

function findRelevantKulinerContext(message) {
  const lower = message.toLowerCase();

  const matchedIslands = ALL_ISLANDS.filter(
    (island) =>
      lower.includes(island.nama.toLowerCase()) ||
      island.provinsi.some((prov) => lower.includes(prov.toLowerCase()))
  );

  const halalFilter = /\bnon[\s-]?halal\b/.test(lower)
    ? false
    : /\bhalal\b/.test(lower)
    ? true
    : null;
  const vegFilter = /\bvegetarian\b/.test(lower) ? true : null;

  const requiredFlavors = FLAVOR_KEYWORD_MAP
    .filter((entry) => entry.pattern.test(lower))
    .flatMap((entry) => entry.flavors);

  const requiredCategories = CATEGORY_KEYWORD_MAP
    .filter((entry) => entry.pattern.test(lower))
    .flatMap((entry) => entry.categories);

  const matchesConstraints = (dish) => {
    if (
      matchedIslands.length > 0 &&
      !matchedIslands.some((island) => island.id === dish.pulauId)
    ) {
      return false;
    }
    if (halalFilter !== null && dish.is_halal !== halalFilter) {
      return false;
    }
    if (vegFilter !== null && dish.is_vegetarian !== vegFilter) {
      return false;
    }
    if (
      requiredFlavors.length > 0 &&
      !dish.flavor_profile.some((f) => requiredFlavors.includes(f))
    ) {
      return false;
    }
    if (
      requiredCategories.length > 0 &&
      !requiredCategories.includes(dish.category)
    ) {
      return false;
    }
    return true;
  };

  // 1. Cari kecocokan nama makanan, kota asal, atau keyword spesifik
  const directDishes = ALL_DISHES.filter((dish) => {
    const nameMatch =
      dish.name.toLowerCase().includes(lower) ||
      lower.includes(dish.name.toLowerCase());
    const originMatch = dish.origin && lower.includes(dish.origin.toLowerCase());
    const keywordMatch = dish.search_keywords_ind.some((kw) =>
      lower.includes(kw.toLowerCase())
    );
    return (nameMatch || originMatch || keywordMatch) && matchesConstraints(dish);
  });

  // 2. Jika belum ada kecocokan nama spesifik, filter seluruh menu berdasarkan pulau/rasa/halal/kategori
  const hasFilterCriteria =
    matchedIslands.length > 0 ||
    halalFilter !== null ||
    vegFilter !== null ||
    requiredFlavors.length > 0 ||
    requiredCategories.length > 0;

  const filteredPool =
    directDishes.length > 0
      ? directDishes
      : hasFilterCriteria
      ? ALL_DISHES.filter(matchesConstraints)
      : [];

  const dishesToShow = [...filteredPool]
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 6);

  if (dishesToShow.length === 0 && matchedIslands.length === 0) {
    return "";
  }

  const lines = ["\n\n[DATA RANUSAJI YANG RELEVAN]"];

  if (matchedIslands.length > 0) {
    lines.push(
      "Pulau terkait: " +
        matchedIslands
          .map((p) => `${p.nama} (id=${p.id}, total ${p.total} kuliner)`)
          .join("; ")
    );
  }

  if (dishesToShow.length > 0) {
    lines.push("Menu yang tersedia di Ranusaji:");
    for (const d of dishesToShow) {
      const halalLabel = d.is_halal ? "Halal" : "Non-Halal";
      lines.push(
        `- ${d.name} (id=${d.id}, asal=${d.origin}, pulau=${d.pulau} [id=${d.pulauId}], kategori=${d.category}, harga=${d.price_range_ind}, status=${halalLabel}, rasa=${d.flavor_profile.join("/")}, bahan=${d.ingredients_ind.slice(0, 5).join(", ")})`
      );
    }
  }

  return lines.join("\n");
}

const PREFERRED_FALLBACK_MODELS = [
  "llama-3.1-8b-instant",
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "qwen/qwen3-32b",
  "llama-3.3-70b-versatile",
];

const NON_CHAT_MODEL_PATTERN = /(whisper|guard|orpheus|tts|playai|embed|safeguard)/i;
let cachedWorkingModel = null;
let cachedForEnvModel = null;

function buildChatRequestBody(messages, systemPrompt, model) {
  const systemMessage = {
    role: "system",
    content: systemPrompt || SYSTEM_PROMPT,
  };

  return {
    messages: [systemMessage, ...messages],
    model: model || process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    max_tokens: 512,
    stream: true,
  };
}

function isModelNotFoundError(error) {
  const status = error?.status;
  const code = error?.error?.code || error?.code;
  const msg = String(error?.message || "");
  return status === 404 || code === "model_not_found" || msg.includes("model_not_found");
}

async function createChatCompletionWithFallback(groq, messages, systemPrompt) {
  const envModel = (process.env.GROQ_MODEL || "").trim() || "llama-3.3-70b-versatile";
  if (cachedForEnvModel !== envModel) {
    cachedWorkingModel = null;
    cachedForEnvModel = envModel;
  }

  const initialModel = cachedWorkingModel || envModel;

  try {
    return await groq.chat.completions.create(
      buildChatRequestBody(messages, systemPrompt, initialModel)
    );
  } catch (error) {
    if (!isModelNotFoundError(error)) {
      throw error;
    }

    // Ambil daftar model yang benar-benar tersedia di akun/key Groq saat ini
    const modelsRes = await groq.models.list();
    const availableIds = (modelsRes?.data || [])
      .map((m) => m.id)
      .filter((id) => id && id !== initialModel && !NON_CHAT_MODEL_PATTERN.test(id));

    const prioritized = [
      ...PREFERRED_FALLBACK_MODELS.filter((id) => availableIds.includes(id)),
      ...availableIds.filter((id) => !PREFERRED_FALLBACK_MODELS.includes(id)),
    ];

    for (const candidate of prioritized) {
      try {
        const res = await groq.chat.completions.create(
          buildChatRequestBody(messages, systemPrompt, candidate)
        );
        cachedWorkingModel = candidate;
        return res;
      } catch (candidateErr) {
        if (!isModelNotFoundError(candidateErr)) {
          throw candidateErr;
        }
      }
    }

    throw new Error(
      availableIds.length > 0
        ? `Model '${initialModel}' tidak tersedia. Model aktif di akun Anda: ${availableIds.join(", ")}`
        : `Model '${initialModel}' tidak tersedia dan tidak ada model chat aktif yang ditemukan di akun Groq Anda.`
    );
  }
}

function createStreamResponse(stream) {
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

function extractErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Internal Server Error";
}

function isCulinaryContext(message) {
  const lowerMessage = message.toLowerCase().trim();

  // Sapaan singkat agar pengguna dapat memulai percakapan dengan ramah
  const greetings = ["halo", "hai", "hello", "hi", "selamat pagi", "selamat siang", "selamat sore", "selamat malam", "assalamualaikum"];
  if (greetings.some((g) => lowerMessage === g || lowerMessage.startsWith(g + " "))) {
    return true;
  }

  const culinaryKeywords = [
    "kuliner", "makanan", "minuman", "masakan", "masak", "memasak", "resep",
    "hidangan", "santapan", "menu", "jajanan", "kue", "roti", "cemilan", "camilan",
    "lauk", "sayur", "sambal", "kuah", "soto", "sate", "rendang", "nasi", "mie", "bakso",
    "bumbu", "rempah", "bahan", "daging", "ikan", "ayam", "seafood", "santan",
    "rasa", "cita rasa", "pedas", "manis", "gurih", "asam", "asin", "enak", "lezat",
    "halal", "non halal", "non-halal", "haram", "vegetarian",
    "restoran", "rumah makan", "warung", "kedai", "tempat makan", "lokasi makan",
    "harga", "kisaran harga", "murah", "mahal", "porsi",
    "nusantara", "indonesia", "khas", "tradisional", "daerah", "asal", "pulau",
    "ranusaji", "rekomendasi", "jelajahi", "cari", "beli", "cicipi", "wisata kuliner",
    "sarapan", "makan siang", "makan malam", "goreng", "bakar", "panggang", "rebus", "kukus"
  ];

  const nonCulinaryKeywords = [
    "coding", "program", "programming", "javascript", "typescript", "python", "html", "css", "react", "nextjs",
    "aplikasi", "software", "hardware", "komputer", "laptop", "smartphone",
    "politik", "pemilu", "partai", "presiden", "menteri", "gubernur", "bupati",
    "saham", "investasi", "reksadana", "kripto", "crypto", "bitcoin", "forex",
    "olahraga", "sepakbola", "sepak bola", "basket", "tenis", "badminton",
    "musik", "lagu", "band", "konser",
    "film", "movie", "bioskop", "netflix", "anime",
    "selebriti", "artis", "gosip", "gossip",
    "diagnosis", "penyakit", "obat", "rumah sakit", "operasi", "dokter",
    "game", "permainan", "playstation", "nintendo", "valorant", "mobile legends"
  ];

  const hasCulinaryKeyword = culinaryKeywords.some((kw) => lowerMessage.includes(kw));
  if (hasCulinaryKeyword) return true;

  // Cek kecocokan terhadap nama pulau, provinsi, nama makanan, atau kata kunci di data.js
  const matchesDataset =
    ALL_ISLANDS.some(
      (p) =>
        lowerMessage.includes(p.nama.toLowerCase()) ||
        p.provinsi.some((prov) => lowerMessage.includes(prov.toLowerCase()))
    ) ||
    ALL_DISHES.some(
      (d) =>
        lowerMessage.includes(d.name.toLowerCase()) ||
        (d.origin && lowerMessage.includes(d.origin.toLowerCase())) ||
        d.search_keywords_ind.some((kw) => lowerMessage.includes(kw.toLowerCase()))
    );

  if (matchesDataset) return true;

  const hasNonCulinaryKeyword = nonCulinaryKeywords.some((kw) => lowerMessage.includes(kw));
  if (hasNonCulinaryKeyword) return false;

  return false;
}

const CULINARY_REJECTION_RESPONSES = [
  "Maaf, saya khusus kuliner Nusantara. Tanya soal makanan daerah, bahan, rasa, atau rekomendasi hidangan Indonesia.",
  "Di luar cakupan. Saya hanya jawab soal kuliner dan masakan Indonesia.",
  "Maaf, hanya melayani topik kuliner Indonesia: makanan khas, bumbu, harga, atau rekomendasi tempat makan."
];

function getRejectionResponse() {
  return CULINARY_REJECTION_RESPONSES[
    Math.floor(Math.random() * CULINARY_REJECTION_RESPONSES.length)
  ];
}

export async function POST(req) {
  try {
    const groq = getGroqClient();
    const { messages, systemPrompt } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Parameter 'messages' harus berupa array yang tidak kosong." },
        { status: 400 }
      );
    }

    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.role === "user");

    let contextAddition = "";

    if (
      lastUserMessage &&
      lastUserMessage.content &&
      typeof lastUserMessage.content === "string"
    ) {
      if (!isCulinaryContext(lastUserMessage.content)) {
        const rejectionResponse = getRejectionResponse();

        const stream = new ReadableStream({
          start(controller) {
            const encodedContent = new TextEncoder().encode(rejectionResponse);
            controller.enqueue(encodedContent);
            controller.close();
          },
        });

        return createStreamResponse(stream);
      }

      contextAddition = findRelevantKulinerContext(lastUserMessage.content);
    }

    const finalSystemPrompt = (systemPrompt || SYSTEM_PROMPT) + contextAddition;
    const response = await createChatCompletionWithFallback(
      groq,
      messages,
      finalSystemPrompt
    );

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of response) {
            const choices = chunk.choices;
            if (choices && choices.length > 0) {
              const content = choices[0].delta?.content || "";
              if (content) {
                const encodedContent = new TextEncoder().encode(content);
                controller.enqueue(encodedContent);
              }
            }
          }
          controller.close();
        } catch (err) {
          console.error("Stream error:", err);
          controller.error(err);
        }
      },
    });

    return createStreamResponse(stream);
  } catch (error) {
    console.error("Groq API Error:", error);
    const errorMessage = extractErrorMessage(error);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
