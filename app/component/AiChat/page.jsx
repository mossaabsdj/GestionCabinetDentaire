"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sparkles,
  Send,
  Square,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
  WifiOff,
  Wifi,
} from "lucide-react";

const SUGGESTIONS = [
  "Rédige une justification médicale pour 3 jours de repos",
  "Résume les signes de gravité d'une bronchiolite du nourrisson",
  "Propose un modèle de courrier pour un confrère",
  "Aide-moi à expliquer un traitement aux parents",
];

/* ---------- Mini rendu Markdown (gras, code, listes, titres) ---------- */
function Inline({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.length > 4 && p.startsWith("**") && p.endsWith("**")) {
      return <strong key={i}>{p.slice(2, -2)}</strong>;
    }
    if (p.length > 2 && p.startsWith("`") && p.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-[var(--color-50)] text-[var(--color-800)] text-[0.85em]"
        >
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

function Markdown({ text }) {
  const blocks = [];
  let list = null;

  text.split("\n").forEach((line, i) => {
    const ul = line.match(/^\s*[-*•]\s+(.*)/);
    const ol = line.match(/^\s*(\d+)[.)]\s+(.*)/);
    if (ul || ol) {
      const type = ul ? "ul" : "ol";
      if (!list || list.type !== type) {
        list = { type, items: [], key: i };
        blocks.push(list);
      }
      list.items.push(ul ? ul[1] : ol[2]);
      return;
    }
    list = null;
    if (!line.trim()) return;
    const h = line.match(/^#{1,3}\s+(.*)/);
    blocks.push({ type: h ? "h" : "p", text: h ? h[1] : line, key: i });
  });

  return (
    <div className="space-y-2">
      {blocks.map((b) => {
        if (b.type === "ul")
          return (
            <ul key={b.key} className="list-disc pl-5 space-y-1">
              {b.items.map((it, j) => (
                <li key={j}>
                  <Inline text={it} />
                </li>
              ))}
            </ul>
          );
        if (b.type === "ol")
          return (
            <ol key={b.key} className="list-decimal pl-5 space-y-1">
              {b.items.map((it, j) => (
                <li key={j}>
                  <Inline text={it} />
                </li>
              ))}
            </ol>
          );
        if (b.type === "h")
          return (
            <p key={b.key} className="font-semibold text-[var(--color-700)]">
              <Inline text={b.text} />
            </p>
          );
        return (
          <p key={b.key}>
            <Inline text={b.text} />
          </p>
        );
      })}
    </div>
  );
}

/* ---------- Composant principal : bouton flottant + modale ---------- */
export default function AiChatLauncher({
  className = "fixed top-2 right-3 z-40 ",
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);

  // Connexion internet
  const [online, setOnline] = useState(true);
  const [justReconnected, setJustReconnected] = useState(false);

  const abortRef = useRef(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const reconnectTimer = useRef(null);

  const focusInput = useCallback(() => {
    // Double passage pour passer après les re-rendus / désactivations
    inputRef.current?.focus();
    setTimeout(() => inputRef.current?.focus(), 30);
  }, []);

  // Suivi de l'état de connexion
  useEffect(() => {
    setOnline(navigator.onLine);

    const goOffline = () => {
      clearTimeout(reconnectTimer.current);
      setJustReconnected(false);
      setOnline(false);
    };
    const goOnline = () => {
      setOnline(true);
      setJustReconnected(true);
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = setTimeout(() => setJustReconnected(false), 2500);
      setTimeout(() => inputRef.current?.focus(), 80);
    };

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
      clearTimeout(reconnectTimer.current);
    };
  }, []);

  // Désactive les raccourcis clavier globaux de l'application (Ctrl+C, Ctrl+A,
  // Ctrl+S, Ctrl+P, Ctrl+I...) tant que le focus est dans cette modale.
  // On ne bloque PAS l'action par défaut : copier / coller / tout sélectionner
  // fonctionnent normalement.
  useEffect(() => {
    if (!open) return;
    const blockAppShortcuts = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (!e.target?.closest?.("[data-ai-chat]")) return;
      e.stopPropagation();
    };
    window.addEventListener("keydown", blockAppShortcuts, true);
    return () => window.removeEventListener("keydown", blockAppShortcuts, true);
  }, [open]);

  // Défilement automatique vers le dernier message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  // Focus à l'ouverture
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(t);
  }, [open]);

  // Hauteur automatique du champ de saisie
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [input, open]);

  const send = useCallback(
    async (text) => {
      const content = (text ?? input).trim();
      if (!content || streaming) return;

      if (!navigator.onLine) {
        setOnline(false);
        setError("Vous êtes hors connexion. Reconnectez-vous pour envoyer ce message.");
        focusInput();
        return;
      }

      setError("");
      setInput("");
      focusInput(); // le curseur reste dans le champ après l'envoi

      const history = [...messages, { role: "user", content }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Erreur du service IA.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, content: last.content + chunk };
            return copy;
          });
        }
      } catch (e) {
        if (e.name !== "AbortError") {
          if (!navigator.onLine || e instanceof TypeError) {
            setError("Connexion perdue. Réessayez une fois de nouveau en ligne.");
          } else {
            setError(e.message || "Impossible de contacter l'assistant.");
          }
        }
      } finally {
        // Supprime la bulle vide si rien n'a été reçu
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          return last?.role === "assistant" && !last.content
            ? prev.slice(0, -1)
            : prev;
        });
        setStreaming(false);
        abortRef.current = null;
        focusInput(); // et reste dans le champ à la fin de la réponse
      }
    },
    [input, messages, streaming, focusInput]
  );

  const stop = () => {
    abortRef.current?.abort();
    focusInput();
  };

  const reset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError("");
    setInput("");
    focusInput();
  };

  const copy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {}
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  // Empêche les boutons de voler le focus au champ de saisie
  const keepFocus = (e) => e.preventDefault();

  return (
    <>
      {/* Bouton flottant en haut à droite */}
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.92 }}
        title={online ? "Assistant IA" : "Assistant IA (hors connexion)"}
        aria-label="Ouvrir l'assistant IA"
        className={`${className} p-3 rounded-full text-white shadow-lg hover:shadow-xl transition-all ${
          online
            ? "bg-gradient-to-br from-[var(--color-500)] to-[var(--color-700)]"
            : "bg-gradient-to-br from-gray-400 to-gray-500"
        }`}
      >
        <Sparkles size={20} />
        {!online && (
          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-gray-300 text-gray-500 flex items-center justify-center shadow-sm">
            <WifiOff className="w-3 h-3" />
          </span>
        )}
      </motion.button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          data-ai-chat
          className="w-full sm:max-w-2xl p-0 gap-0 h-[80vh] max-h-[90vh] flex flex-col overflow-hidden rounded-2xl"
        >
          {/* En-tête */}
          <DialogHeader
            className={`shrink-0 px-4 py-3 pr-12 border-b space-y-0 transition-colors duration-300 ${
              online
                ? "border-[var(--color-100)] bg-gradient-to-r from-[var(--color-50)] to-white"
                : "border-gray-200 bg-gradient-to-r from-gray-100 to-white"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`p-2 rounded-xl text-white shadow-sm shrink-0 transition-colors duration-300 ${
                    online
                      ? "bg-gradient-to-br from-[var(--color-500)] to-[var(--color-700)]"
                      : "bg-gradient-to-br from-gray-400 to-gray-500"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <DialogTitle
                    className={`text-base font-bold leading-tight transition-colors ${
                      online ? "text-[var(--color-700)]" : "text-gray-500"
                    }`}
                  >
                    Assistant IA
                  </DialogTitle>
                  <DialogDescription className="text-xs text-gray-500 truncate">
                    {online
                      ? "Posez une question ou demandez un brouillon de document."
                      : "Indisponible hors connexion."}
                  </DialogDescription>
                </div>
              </div>

              <button
                type="button"
                onClick={reset}
                disabled={!messages.length && !input}
                title="Nouvelle conversation"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--color-700)] border border-[var(--color-200)] hover:bg-[var(--color-50)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Nouvelle
              </button>
            </div>
          </DialogHeader>

          {/* Bandeau de connexion */}
          <AnimatePresence initial={false}>
            {!online && (
              <motion.div
                key="offline"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="shrink-0 overflow-hidden"
              >
                <div className="flex items-center gap-2.5 px-4 py-2.5 bg-gray-100 border-b border-gray-200 text-gray-600 text-xs">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <div>
                    <span className="font-semibold">Hors connexion.</span>{" "}
                    L'assistant IA nécessite internet. Vous pourrez écrire à
                    nouveau dès le retour du réseau.
                  </div>
                </div>
              </motion.div>
            )}
            {online && justReconnected && (
              <motion.div
                key="online"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="shrink-0 overflow-hidden"
              >
                <div className="flex items-center gap-2.5 px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-700 text-xs">
                  <Wifi className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">Connexion rétablie.</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages */}
          <div
            className={`flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-white to-[var(--color-50)]/40 transition-all duration-300 ${
              online ? "" : "grayscale opacity-60"
            }`}
          >
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full flex flex-col items-center justify-center text-center gap-4"
              >
                <div className="p-4 rounded-2xl bg-[var(--color-100)] text-[var(--color-600)]">
                  <Sparkles size={32} />
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-700)]">
                    Comment puis-je vous aider ?
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Rédaction, recherche d'informations, reformulation...
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={!online}
                      onMouseDown={keepFocus}
                      onClick={() => send(s)}
                      className="text-left text-xs px-3 py-2.5 rounded-xl border border-[var(--color-200)] bg-white text-[var(--color-700)] hover:bg-[var(--color-50)] hover:border-[var(--color-300)] disabled:cursor-not-allowed disabled:hover:bg-white transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((m, idx) => {
                  const isUser = m.role === "user";
                  const isLast = idx === messages.length - 1;
                  const waiting = !isUser && !m.content && streaming && isLast;

                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex gap-2.5 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--color-400)] to-[var(--color-600)] text-white flex items-center justify-center shrink-0 mt-0.5">
                          <Sparkles className="w-3.5 h-3.5" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] min-w-0 ${
                          isUser ? "" : "flex flex-col items-start"
                        }`}
                      >
                        {isUser ? (
                          <div className="rounded-2xl rounded-br-md bg-[var(--color-600)] text-white px-4 py-2.5 text-sm whitespace-pre-wrap break-words shadow-sm">
                            {m.content}
                          </div>
                        ) : (
                          <div className="rounded-2xl rounded-bl-md bg-white border border-[var(--color-100)] shadow-sm px-4 py-3 text-sm text-gray-800 break-words">
                            {waiting ? (
                              <div className="flex items-center gap-1 py-1">
                                {[0, 1, 2].map((d) => (
                                  <motion.span
                                    key={d}
                                    className="w-1.5 h-1.5 rounded-full bg-[var(--color-400)]"
                                    animate={{ opacity: [0.3, 1, 0.3] }}
                                    transition={{
                                      duration: 1,
                                      repeat: Infinity,
                                      delay: d * 0.2,
                                    }}
                                  />
                                ))}
                              </div>
                            ) : (
                              <Markdown text={m.content} />
                            )}
                          </div>
                        )}

                        {!isUser && m.content && !(streaming && isLast) && (
                          <button
                            type="button"
                            onMouseDown={keepFocus}
                            onClick={() => copy(m.content, idx)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-[var(--color-600)] transition-colors"
                          >
                            {copiedIdx === idx ? (
                              <>
                                <Check className="w-3 h-3" /> Copié
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Copier
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
            <div ref={endRef} />
          </div>

          {/* Erreur */}
          {error && (
            <div className="shrink-0 mx-4 mb-2 flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
              <span>{error}</span>
            </div>
          )}

          {/* Saisie */}
          <div
            className={`shrink-0 border-t p-3 transition-colors duration-300 ${
              online
                ? "border-[var(--color-100)] bg-white"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={!online}
                placeholder={
                  !online
                    ? "Hors connexion..."
                    : streaming
                      ? "Réponse en cours... vous pouvez déjà écrire la suite"
                      : "Écrivez votre message... (Entrée pour envoyer)"
                }
                className="flex-1 resize-none rounded-xl border border-[var(--color-200)] px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-400)] disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-200 disabled:cursor-not-allowed transition-all"
              />
              {streaming ? (
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={stop}
                  title="Arrêter"
                  className="h-10 w-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md transition-colors shrink-0"
                >
                  <Square className="w-4 h-4" fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => send()}
                  disabled={!online || !input.trim()}
                  title={online ? "Envoyer" : "Hors connexion"}
                  className="h-10 w-10 rounded-xl bg-gradient-to-r from-[var(--color-600)] to-[var(--color-700)] hover:from-[var(--color-700)] hover:to-[var(--color-800)] text-white flex items-center justify-center shadow-md disabled:from-gray-300 disabled:to-gray-300 disabled:shadow-none disabled:cursor-not-allowed transition-all shrink-0"
                >
                  {online ? (
                    <Send className="w-4 h-4" />
                  ) : (
                    <WifiOff className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-gray-400 text-center">
              L'IA peut se tromper. Vérifiez toujours les informations
              médicales (doses, contre-indications).
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}