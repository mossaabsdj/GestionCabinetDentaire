"use client";

import * as React from "react";
import { Check, Plus, Stethoscope, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const TREATMENT_SEPARATOR = ", ";

export const PREDEFINED_TREATMENTS = [
  "Consultation",
  "Détartrage",
  "Polissage",
  "Plombage",
  "Composite",
  "Soins carie",
  "Pansement",
  "Dévitalisation",
  "Traitement canal",
  "Retraitement canalaire",
  "Pulpotomie",
  "Pulpectomie",
  "Extraction",
  "Extraction dent de sagesse",
  "Chirurgie dentaire",
  "Incision abcès",
  "Curetage",
  "Surfaçage radiculaire",
  "Gingivectomie",
  "Couronne",
  "Couronne céramique",
  "Couronne zircone",
  "Couronne métallique",
  "Inlay / Onlay",
  "Facette",
  "Bridge",
  "Implant",
  "Pilier implantaire",
  "Greffe osseuse",
  "Prothèse",
  "Prothèse amovible",
  "Prothèse complète",
  "Prothèse partielle",
  "Réparation prothèse",
  "Rebasage",
  "Empreinte",
  "Blanchiment",
  "Scellement",
  "Scellement de sillons",
  "Fluoration",
  "Mainteneur d'espace",
  "Orthodontie",
  "Gouttière",
  "Contention",
  "Radio dentaire",
  "Radio panoramique",
  "Ablation de points",
  "Contrôle",
];

// Minuscule + sans accents, caractère par caractère (les index restent alignés)
const norm = (s) =>
  Array.from(String(s || ""))
    .map((c) => c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().charAt(0) || c)
    .join("");

const parseValue = (value) =>
  String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

function Highlight({ text, query }) {
  const q = norm(query.trim());
  if (!q) return <>{text}</>;
  const idx = norm(text).indexOf(q);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-sm bg-[var(--color-100)] px-0.5 font-semibold text-[var(--color-800)]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

/**
 * Saisie multi-sélection des soins dentaires.
 * Interface : value (string) / onChange(string) — les soins sont joints par ", ".
 * Le texte en cours de saisie est aussi inclus dans la valeur émise, pour ne rien perdre
 * si l'utilisateur enregistre sans valider avec Entrée.
 */
export function TreatmentNameInput({
  value,
  onChange,
  placeholder = "Rechercher ou saisir un soin...",
  required = false,
  disabled = false,
  suggestions = PREDEFINED_TREATMENTS,
  className,
  id,
}) {
  const [tags, setTags] = React.useState(() => parseValue(value));
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [highlighted, setHighlighted] = React.useState(0);

  const containerRef = React.useRef(null);
  const inputRef = React.useRef(null);
  const listRef = React.useRef(null);
  const lastEmitted = React.useRef(value ?? "");

  const combined = (t, q) =>
    [...t, q.trim()].filter(Boolean).join(TREATMENT_SEPARATOR);

  // Synchroniser si la valeur change depuis l'extérieur (ouverture d'un autre traitement, reset…)
  React.useEffect(() => {
    if ((value ?? "") !== lastEmitted.current) {
      lastEmitted.current = value ?? "";
      setTags(parseValue(value));
      setQuery("");
    }
  }, [value]);

  const emit = (t, q) => {
    const v = combined(t, q);
    lastEmitted.current = v;
    onChange?.(v);
  };

  const isSelected = (name) => tags.some((t) => norm(t) === norm(name));

  // Suggestions filtrées : préfixe d'abord, puis « contient »
  const filtered = React.useMemo(() => {
    const q = norm(query.trim());
    const available = suggestions.filter((s) => !isSelected(s));
    if (!q) return available;
    const starts = [];
    const contains = [];
    for (const s of available) {
      const n = norm(s);
      if (n.startsWith(q)) starts.push(s);
      else if (n.includes(q)) contains.push(s);
    }
    return [...starts, ...contains];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, suggestions, tags]);

  const trimmed = query.trim();
  const canAddCustom =
    !!trimmed &&
    !isSelected(trimmed) &&
    !suggestions.some((s) => norm(s) === norm(trimmed));

  // Options navigables : suggestions + « Ajouter … »
  const options = React.useMemo(
    () => [
      ...filtered.map((s) => ({ type: "suggestion", label: s })),
      ...(canAddCustom ? [{ type: "custom", label: trimmed }] : []),
    ],
    [filtered, canAddCustom, trimmed]
  );

  React.useEffect(() => {
    setHighlighted(0);
  }, [query]);

  // Garder l'élément surligné visible
  React.useEffect(() => {
    const el = listRef.current?.querySelector(`[data-index="${highlighted}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [highlighted, open]);

  // Échap : fermer la liste sans fermer la boîte de dialogue parente
  // (capture sur window, avant l'écouteur de Radix sur document)
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && containerRef.current?.contains(document.activeElement)) {
        e.stopPropagation();
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  // Fermer au clic à l'extérieur
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!containerRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const addTag = (name) => {
    const n = String(name || "").trim();
    if (!n) return;
    const next = isSelected(n) ? tags : [...tags, n];
    setTags(next);
    setQuery("");
    emit(next, "");
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const removeTag = (index) => {
    const next = tags.filter((_, i) => i !== index);
    setTags(next);
    emit(next, query);
    inputRef.current?.focus();
  };

  const handleQueryChange = (e) => {
    const v = e.target.value;
    // Une virgule saisie valide le soin en cours
    if (v.includes(",")) {
      const parts = v.split(",");
      const last = parts.pop();
      let next = tags;
      for (const p of parts.map((s) => s.trim()).filter(Boolean)) {
        if (!next.some((t) => norm(t) === norm(p))) next = [...next, p];
      }
      setTags(next);
      setQuery(last);
      emit(next, last);
    } else {
      setQuery(v);
      emit(tags, v);
    }
    setOpen(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setHighlighted((i) => (options.length ? (i + 1) % options.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setHighlighted((i) =>
        options.length ? (i - 1 + options.length) % options.length : 0
      );
    } else if (e.key === "Enter") {
      // Ne pas soumettre le formulaire pendant la sélection
      if (open && options[highlighted]) {
        e.preventDefault();
        addTag(options[highlighted].label);
      } else if (trimmed) {
        e.preventDefault();
        addTag(trimmed);
      }
    } else if (e.key === "Backspace" && query === "" && tags.length > 0) {
      e.preventDefault();
      removeTag(tags.length - 1);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const showList = open && !disabled;


  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        onMouseDown={(e) => {
          if (e.target !== inputRef.current) e.preventDefault();
          if (!disabled) {
            inputRef.current?.focus();
            setOpen(true);
          }
        }}
        className={cn(
          "flex min-h-11 w-full cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm shadow-sm transition-all",
          "hover:border-[var(--color-300)]",
          showList &&
            "border-[var(--color-400)] ring-2 ring-[var(--color-400)]/30",
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        {tags.map((t, i) => (
          <span
            key={`${t}-${i}`}
            className="inline-flex max-w-full items-center gap-1 rounded-lg border border-[var(--color-200)] bg-[var(--color-50)] py-0.5 pl-2 pr-1 text-xs font-medium text-[var(--color-800)] animate-in fade-in-0 zoom-in-95 duration-150"
          >
            <span className="truncate">{t}</span>
            <button
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                removeTag(i);
              }}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--color-500)] transition-colors hover:bg-[var(--color-200)] hover:text-[var(--color-800)]"
              aria-label={`Retirer ${t}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={query}
          disabled={disabled}
          onChange={handleQueryChange}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? placeholder : "Ajouter un autre soin..."}
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-autocomplete="list"
          className="h-7 min-w-[8rem] flex-1 bg-transparent px-1 text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
      </div>

      {/* Champ caché pour la validation native « required » du formulaire */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={combined(tags, query)}
          onChange={() => {}}
          onFocus={() => inputRef.current?.focus()}
          className="pointer-events-none absolute bottom-0 left-4 h-px w-px opacity-0"
        />
      )}

      {showList && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200/80 bg-white/95 shadow-xl shadow-slate-900/10 backdrop-blur-md animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-150">
          <ul ref={listRef} role="listbox" className="max-h-60 overflow-y-auto p-1.5">
            {options.length === 0 ? (
              <li className="px-3 py-2.5 text-center text-xs text-slate-400">
                {tags.length > 0 && !trimmed
                  ? "Tous les soins proposés sont déjà sélectionnés"
                  : "Aucun soin trouvé"}
              </li>
            ) : (
              options.map((o, i) => (
                <li
                  key={`${o.type}-${o.label}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === highlighted}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setHighlighted(i)}
                  onClick={() => addTag(o.label)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 transition-colors",
                    i === highlighted &&
                      "bg-[var(--color-50)] text-[var(--color-800)]",
                    o.type === "custom" && i > 0 && "mt-1 border-t border-slate-100"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                      o.type === "custom"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-slate-100 text-slate-500",
                      i === highlighted &&
                        o.type !== "custom" &&
                        "bg-[var(--color-100)] text-[var(--color-700)]"
                    )}
                  >
                    {o.type === "custom" ? (
                      <Plus className="h-3.5 w-3.5" />
                    ) : (
                      <Stethoscope className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="flex-1 truncate">
                    {o.type === "custom" ? (
                      <>
                        Ajouter «{" "}
                        <span className="font-semibold">{o.label}</span> »
                      </>
                    ) : (
                      <Highlight text={o.label} query={query} />
                    )}
                  </span>
                  {i === highlighted && (
                    <Check className="h-3.5 w-3.5 text-[var(--color-500)]" />
                  )}
                </li>
              ))
            )}
          </ul>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-400">
            <span>↑↓ naviguer · Entrée valider · Échap fermer</span>
            {tags.length > 0 && <span>{tags.length} sélectionné(s)</span>}
          </div>
        </div>
      )}
    </div>
  );
}

export default TreatmentNameInput;
