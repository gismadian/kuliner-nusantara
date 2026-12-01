"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquare, RotateCcw, Send, UtensilsCrossed, X } from "lucide-react";
import { getIsland, getRecomendationMenu } from "@/app/components/route";

const FLAVOR_LABELS = [
  { key: "Spicy", label: "pedas" },
  { key: "Savory", label: "gurih" },
  { key: "Sweet", label: "manis" },
  { key: "Sour", label: "asam" },
];

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function buildRandomPrompts() {
  const islands = getIsland(8);
  const dishes = getRecomendationMenu(12);
  const prompts = [];

  if (islands.length > 0) {
    const shuffledIslands = [...islands].sort(() => 0.5 - Math.random());

    // 1. Rekomendasi rasa + pulau yang dipastikan ada di data.js
    for (const island of shuffledIslands) {
      const availableFlavors = FLAVOR_LABELS.filter((fl) =>
        island.makanan?.some((m) => m.flavor_profile?.includes(fl.key))
      );
      if (availableFlavors.length > 0) {
        const chosenFlavor = pickRandom(availableFlavors);
        prompts.push(`Makanan ${chosenFlavor.label} khas ${island.nama}`);
        break;
      }
    }

    // 2. Rekomendasi halal / kategori di pulau lain
    const secondIsland = shuffledIslands[1] || shuffledIslands[0];
    const categoryOptions = [`Kuliner halal dari ${secondIsland.nama}`];
    if (secondIsland.makanan?.some((m) => m.category === "Beverage")) {
      categoryOptions.push(`Minuman khas ${secondIsland.nama}`);
    }
    if (
      secondIsland.makanan?.some(
        (m) => m.category === "Snack" || m.category === "Dessert"
      )
    ) {
      categoryOptions.push(`Jajanan khas ${secondIsland.nama}`);
    }
    prompts.push(pickRandom(categoryOptions));
  }

  // 3. Dua rekomendasi menu acak dari database
  const pickedDishes = [];
  for (const dish of dishes) {
    if (pickedDishes.length >= 2) break;
    if (!pickedDishes.some((d) => d.id === dish.id)) {
      pickedDishes.push(dish);
      prompts.push(
        pickedDishes.length === 1
          ? `Info & harga ${dish.name}`
          : `Bahan utama ${dish.name}`
      );
    }
  }

  return [...new Set(prompts)];
}

// Parse markdown sederhana: [Label](/path) dan **tebal** tanpa library tambahan
function renderInlineSegments(line, onLinkClick) {
  const tokenRegex = /(\[[^\]]+\]\(\/[^)]+\)|\*\*[^*]+\*\*)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((\/[^)]+)\)$/);
    if (linkMatch) {
      const [, label, rawHref] = linkMatch;
      const href = rawHref.trim().replace(/ /g, "%20");
      return (
        <Link
          key={idx}
          href={href}
          onClick={onLinkClick}
          className="inline-flex items-center gap-1 rounded-md bg-[#fef3c7] px-2 py-0.5 text-xs font-semibold text-[#78350f] underline decoration-[#78350f]/40 underline-offset-2 transition-colors hover:bg-[#fde68a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78350f]"
        >
          <span>{label}</span>
          <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
        </Link>
      );
    }

    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={idx} className="font-semibold text-[#1c1917]">
          {boldMatch[1]}
        </strong>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

function MessageContent({ content, onLinkClick }) {
  const lines = content.split("\n");

  return (
    <div className="space-y-1.5 text-sm leading-relaxed wrap-break-word">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" aria-hidden="true" />;
        }
        return (
          <p key={idx} className="m-0">
            {renderInlineSegments(line, onLinkClick)}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatAI() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [quickPrompts, setQuickPrompts] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  const handleOpen = () => {
    // Acak rekomendasi sekali tiap kali modal dibuka setelah refresh halaman
    if (quickPrompts.length === 0) {
      setQuickPrompts(buildRandomPrompts());
    }
    setIsOpen(true);
  };

  // Tutup dengan tombol Escape & kunci scroll latar saat modal terbuka
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Auto-scroll ke pesan terbaru
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Batalkan request aktif saat komponen unmount
  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  const handleReset = () => {
    abortControllerRef.current?.abort();
    setMessages([]);
    setQuickPrompts(buildRandomPrompts());
    setErrorMsg("");
    setIsLoading(false);
    inputRef.current?.focus();
  };

  const sendMessage = async (rawText) => {
    const text = rawText.trim();
    if (!text || isLoading) return;

    setErrorMsg("");
    const userMessage = { role: "user", content: text };
    const nextHistory = [...messages, userMessage];

    // Tambahkan placeholder asisten untuk menampung streaming chunk
    setMessages([...nextHistory, { role: "assistant", content: "" }]);
    setInput("");
    setIsLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Batasi riwayat ke 8 pesan terakhir agar hemat token input
        body: JSON.stringify({ messages: nextHistory.slice(-8) }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let detail = "Gagal menghubungi asisten AI.";
        try {
          const data = await response.json();
          if (data?.error) detail = data.error;
        } catch {}
        throw new Error(detail);
      }

      if (!response.body) {
        throw new Error("Stream respons tidak tersedia.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      const appendChunk = (chunkText) => {
        if (!chunkText) return;
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === "assistant") {
            updated[lastIdx] = {
              role: "assistant",
              content: updated[lastIdx].content + chunkText,
            };
          }
          return updated;
        });
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        appendChunk(decoder.decode(value, { stream: true }));
      }
      appendChunk(decoder.decode());
    } catch (err) {
      if (err?.name === "AbortError") return;
      setErrorMsg(err?.message || "Terjadi kesalahan saat memproses jawaban.");
      // Hapus placeholder kosong jika gagal total sebelum ada teks
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && !last.content) {
          return prev.slice(0, -1);
        }
        return prev;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {/* Tombol pemicu mengambang di kanan bawah */}
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Buka panel tanya AI kuliner Ranusaji"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#c59b27]/60 bg-[#221f1e] px-4 py-3 font-[Montserrat] text-sm font-semibold text-[#faf7ef] shadow-lg transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#e5b94c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#221f1e]"
      >
        <MessageSquare className="h-4 w-4 text-[#e5b94c]" aria-hidden="true" />
        <span>Tanya Kuliner AI</span>
      </button>

      {/* Modal ke depan dengan latar belakang blur */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-md"
          onClick={() => setIsOpen(false)}
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-ai-title"
            onClick={(event) => event.stopPropagation()}
            className="flex h-[min(82vh,640px)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#e5dccb] bg-[#faf7ef] font-[Montserrat] text-[#1c1917] shadow-2xl"
          >
            {/* Header Panel */}
            <header className="flex items-center justify-between gap-3 bg-[#221f1e] px-5 py-4 text-[#faf7ef]">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#c59b27]/40 bg-[#2f2a28]">
                  <UtensilsCrossed className="h-4 w-4 text-[#e5b94c]" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="chat-ai-title"
                    className="font-[Playfair_Display] text-lg font-bold leading-tight text-[#faf7ef]"
                  >
                    Tanya Kuliner AI
                  </h2>
                  <p className="text-xs text-[#d6c7b2]">
                    Asisten Ranusaji · Jawaban ringkas hemat token
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Mulai percakapan baru"
                    title="Reset percakapan"
                    className="cursor-pointer rounded-lg p-2 text-[#d6c7b2] transition-colors hover:bg-white/10 hover:text-[#faf7ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5b94c]"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Tutup panel AI"
                  className="cursor-pointer rounded-lg p-2 text-[#d6c7b2] transition-colors hover:bg-white/10 hover:text-[#faf7ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5b94c]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Area Percakapan */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 scrollbar-custom">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col justify-center gap-4 px-2 py-4">
                  <div className="space-y-1">
                    <p className="font-[Playfair_Display] text-xl font-semibold text-[#1c1917]">
                      Mau cari kuliner Nusantara apa?
                    </p>
                    <p className="text-sm text-[#57534e]">
                      Tanyakan makanan khas pulau, bahan masakan, kisaran harga, atau status halal.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="cursor-pointer rounded-xl border border-[#d6ccc0] bg-white px-3 py-2 text-left text-xs font-medium text-[#1c1917] transition-colors hover:border-[#c59b27] hover:bg-[#fef3c7]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#221f1e]"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  const isStreamingEmpty =
                    !isUser && isLoading && idx === messages.length - 1 && !msg.content;

                  return (
                    <div
                      key={idx}
                      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                          isUser
                            ? "bg-[#221f1e] text-[#faf7ef]"
                            : "border border-[#e5dccb] bg-white text-[#1c1917]"
                        }`}
                      >
                        {isStreamingEmpty ? (
                          <p className="text-sm text-[#57534e] animate-pulse">
                            Mengetik jawaban...
                          </p>
                        ) : isUser ? (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        ) : (
                          <MessageContent
                            content={msg.content}
                            onLinkClick={() => setIsOpen(false)}
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
                >
                  {errorMsg}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Form Pertanyaan */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-[#e5dccb] bg-white px-4 py-3"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Tanya makanan khas, bahan, harga..."
                  disabled={isLoading}
                  aria-label="Pertanyaan kuliner"
                  className="w-full rounded-xl border border-[#d6ccc0] bg-[#faf7ef] px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-[#57534e] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#221f1e] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label="Kirim pertanyaan"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#221f1e] text-[#faf7ef] transition-colors hover:bg-[#3a3533] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#221f1e] disabled:cursor-not-allowed disabled:bg-[#e7e5e4] disabled:text-[#57534e]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
