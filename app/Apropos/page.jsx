"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Stethoscope,
  Users,
  Activity,
  FileText,
  Pill,
  TestTube,
  Syringe,
  ShieldCheck,
  Code2,
  Phone,
  Mail,
  MapPin,
  Star,
  MessageSquare,
  Send,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Layers,
  Heart,
  Globe,
  Database,
  Calendar,
  Clock,
  ThumbsUp,
  Cpu,
  Smartphone,
  ExternalLink,
  ArrowRight,
  Play,
  DollarSign,
  ImageIcon,
  Receipt,
  TrendingUp,
  Wallet,
  CreditCard,
  Banknote,
  Zap,
  Wifi,
  X,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

// === Custom SVG Dental Icons ===
export function ToothIcon({ className = "w-6 h-6", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M4.5 9c0-3.5 2.5-6 6-6 1 0 1.5.5 1.5.5s.5-.5 1.5-.5c3.5 0 6 2.5 6 6 0 3.5-.8 6.5-1.5 9.5-.5 2-2 2.5-3 1-1-1.5-1.5-4-2.5-4s-1.5 2.5-2.5 4c-1 1.5-2.5 1-3-1C5.3 15.5 4.5 12.5 4.5 9z" />
      <path d="M9 7c.8-.7 1.8-.8 3 0" />
    </svg>
  );
}

export function DentistIcon({ className = "w-6 h-6", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="9" cy="7" r="4" />
      <path d="M12 10l7.5 7.5" />
      <path d="M17 15l2.5 2.5" />
      <path d="M4 21v-2a4 4 0 0 1 4-4h1.5" />
      <circle cx="17.5" cy="5.5" r="2.5" />
    </svg>
  );
}

// === AI Assistant Badge (top section, theme colors) ===
function FloatingAI() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState(0);

  const tips = [
    "Rédige un certificat de dispense…",
    "Explique les soins au patient…",
    "Résume le plan de traitement…",
    "Courrier pour un confrère…",
  ];

  const features = [
    { icon: FileText, label: "Justifications & courriers" },
    { icon: MessageSquare, label: "Explications aux patients" },
    { icon: Stethoscope, label: "Synthèses cliniques" },
    { icon: Copy, label: "Copie en 1 clic" },
  ];

  useEffect(() => {
    const t = setInterval(() => setTip((p) => (p + 1) % tips.length), 3000);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      className="relative max-w-7xl mx-auto flex justify-end -mt-2 mb-6 z-30"
      initial={{ opacity: 0, y: -30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.4 }}
    >
      {/* Bobbing pill */}
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
        className="relative"
      >
        {/* Pulsing glow */}
        <motion.div
          className="absolute -inset-1 rounded-full bg-gradient-to-r from-[var(--color-400)] via-[var(--color-500)] to-[var(--color-700)] blur-md"
          animate={{ opacity: [0.35, 0.8, 0.35], scale: [1, 1.07, 1] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        />

        <motion.button
          type="button"
          onClick={() => setOpen((o) => !o)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="relative flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-white/90 backdrop-blur-xl border border-[var(--color-200)] shadow-xl cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-[var(--color-500)] to-[var(--color-700)] text-white overflow-hidden">
            <motion.span
              animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.15, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Sparkles className="w-5 h-5" />
            </motion.span>
            <motion.span
              className="absolute inset-0 bg-white/30"
              initial={{ x: "-120%" }}
              animate={{ x: ["-120%", "120%"] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.5 }}
              style={{ skewX: -20 }}
            />
          </span>

          <span className="text-left hidden sm:block">
            <span className="flex items-center gap-1.5 text-sm font-extrabold bg-gradient-to-r from-[var(--color-700)] to-[var(--color-500)] bg-clip-text text-transparent">
              Assistant IA
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            </span>
            <span className="block h-4 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.span
                  key={tip}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="block text-[11px] text-gray-500"
                >
                  {tips[tip]}
                </motion.span>
              </AnimatePresence>
            </span>
          </span>
        </motion.button>
      </motion.div>

      {/* Expandable panel (anchored under the pill) */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="absolute top-full right-0 mt-3 w-[300px] rounded-2xl bg-white/95 backdrop-blur-xl border border-[var(--color-200)] shadow-2xl overflow-hidden origin-top-right"
          >
            <div className="p-4 bg-gradient-to-br from-[var(--color-600)] to-[var(--color-800)] text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Sparkles className="w-4 h-4" /> Assistant IA Médical
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1 rounded-md hover:bg-white/20 cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
                Disponible partout dans l'application, en streaming temps réel.
              </p>
            </div>

            <div className="p-3 space-y-1.5">
              {features.map((f, i) => {
                const I = f.icon;
                return (
                  <motion.div
                    key={f.label}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 * i }}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[var(--color-50)] transition-colors"
                  >
                    <span className="p-1.5 rounded-md bg-[var(--color-100)] text-[var(--color-700)]">
                      <I className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-gray-700">{f.label}</span>
                  </motion.div>
                );
              })}
            </div>

            <div className="p-3 pt-0">
              <Button
                onClick={() => router.push("/Accueill")}
                className="w-full rounded-xl bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white text-xs font-bold h-9 cursor-pointer"
              >
                Essayer l'assistant <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// === Carousel Slides Data (Fonctionnalités Réelles du Cabinet Dentaire) ===
const CAROUSEL_SLIDES = [
  {
    id: 1,
    title: "Gestion des Soins Dentaires & Actes par Dent",
    subtitle: "Schéma dentaire FDI, multi-séances & suivi clinique",
    desc: "Création et suivi des plans de traitement avec numérotation dentaire internationale FDI (endodontie, prothèses, chirurgie, composites, implants). Enregistrement des actes réalisés par séance avec modal détaillée et reprise de traitement.",
    badge: "Soins & Actes FDI",
    icon: ToothIcon,
    color: "from-blue-600 to-cyan-500",
    image: "/apropos/Traitment.jpg",
  },
  {
    id: 2,
    title: "Statistiques & Tableau de Bord Financier",
    subtitle: "Bénéfice Net en direct, analyses d'activité & recettes",
    desc: "Suivi en direct de la performance du cabinet : calcul automatique du Bénéfice Net déduisant les charges des recettes réelles encaissées. Graphiques d'activité mensuelle, répartition des actes et flux horaire des visites.",
    badge: "Statistiques & Finances",
    icon: TrendingUp,
    color: "from-indigo-600 to-blue-500",
    image: "/apropos/Stats.jpg",
  },
  {
    id: 9,
    title: "Chat Assistant IA Médical",
    subtitle: "Aide à la rédaction et à la synthèse clinique en temps réel",
    desc: "Discutez avec l'assistant IA depuis n'importe quelle page : rédaction de justifications et de courriers pour confrères, explications claires aux patients sur les soins et les suites opératoires, et synthèse du plan de traitement, avec réponses en streaming et copie en 1 clic.",
    badge: "Chat IA",
    icon: Sparkles,
    color: "from-[var(--color-600)] to-[var(--color-800)]",
    image: "/apropos/chatia.png",
  },
  {
    id: 3,
    title: "Gestion des Dépenses & Charges du Cabinet",
    subtitle: "Consommables dentaires, laboratoire de prothèse & charges",
    desc: "Contrôle rigoureux des sorties d'argent du cabinet : consommables dentaires, matériel d'anesthésie, factures du laboratoire de prothèse, loyer et entretien. Interface CRUD complète avec filtres (ce mois, mois précédent, année).",
    badge: "Dépenses & Fournitures",
    icon: Receipt,
    color: "from-amber-600 to-rose-500",
    image: "/apropos/depenses.jpg",
  },
  {
    id: 4,
    title: "Règlements & Versements Échelonnés",
    subtitle: "Acomptes, Règlements par séance & Prévention des crédits",
    desc: "Suivi rigoureux de la trésorerie patient : calcul instantané du montant total des actes, total payé et crédit restant. Gestion des versements strictement rattachés aux traitements avec contrôle anti-dépassement.",
    badge: "Versements & Crédits",
    icon: DollarSign,
    color: "from-teal-600 to-emerald-700",
    image: "/apropos/credit.jpg",
  },
  {
    id: 5,
    title: "Consultations & Dossier Patient Intégré",
    subtitle: "Examen clinique, Motif & Synthèse en temps réel",
    desc: "Centralisation des antécédents médicaux, observations cliniques et synthèse directe (dernier traitement, dernier versement, traitement en cours et solde dû). Impression immédiate post-sauvegarde.",
    badge: "Consultation Pro",
    icon: Stethoscope,
    color: "from-indigo-600 to-violet-500",
    image: "/apropos/consultation.jpg",
  },
  {
    id: 6,
    title: "Prescriptions & Ordonnances Numériques",
    subtitle: "Recettes types prédéfinies & Impression instantanée",
    desc: "Génération rapide d'ordonnances avec posologies, fréquences et durées adaptées. Bibliothèque de recettes types (avulsion, abcès, implantologie) et impression avec en-tête officiel du cabinet.",
    badge: "Prescription Rapide",
    icon: Pill,
    color: "from-purple-600 to-pink-500",
    image: "/apropos/newordonnance.jpg",
  },
  {
    id: 7,
    title: "Nouvelle Consultation & Diagnostic Clinique",
    subtitle: "Interface d'examen médical intuitive et rapide",
    desc: "Saisie fluide des motifs de consultation, observations cliniques, planification des rendez-vous, bilans de laboratoire et radiographies numériques en haute résolution.",
    badge: "Examen & Diagnostic",
    icon: DentistIcon,
    color: "from-sky-600 to-blue-700",
    image: "/apropos/newconsulterpage.jpg",
  },
  {
    id: 8,
    title: "Paramètres, Identité & Sauvegardes Sécurisées",
    subtitle: "Personnalisation du cabinet, en-tête d'impression & export chiffré",
    desc: "Configuration complète de l'identité du praticien et du cabinet, en-tête officiel pour les impressions, personnalisation du thème et création / restauration de sauvegardes sécurisées chiffrées en un clic.",
    badge: "Paramètres & Sauvegardes",
    icon: ShieldCheck,
    color: "from-emerald-600 to-cyan-700",
    image: "/apropos/params.jpg",
  },
];

// === Real Features Data Grid ===
const FEATURES = [
  {
    icon: ToothIcon,
    title: "Soins Dentaires & Numérotation FDI",
    desc: "Schéma dentaire international FDI (dents 11 à 48), suivi des actes cliniques par séance (endodontie, composite, prothèses, chirurgie, implants) avec historique par dent et reprise de traitement.",
  },
  {
    icon: TrendingUp,
    title: "Finances & Bénéfice Net Mensuel",
    desc: "Indicateur financier stratégique : calcul en temps réel du Bénéfice Net = Total des encaissements du mois − Total des dépenses du mois. Suivi des recettes réelles et de la rentabilité en DZD.",
  },
  {
    icon: Receipt,
    title: "Gestion des Dépenses & Fournitures",
    desc: "Enregistrement exhaustif des charges du cabinet : achats de fournitures dentaires, facturation du laboratoire de prothèse, loyer et entretien, avec filtres temporels et totalisation automatique.",
  },
  {
    icon: DollarSign,
    title: "Versements Échelonnés & Crédits",
    desc: "Suivi des acomptes et tranches de règlement par patient, liaison stricte à chaque traitement, contrôle anti-dépassement, calcul automatique du crédit restant et reçu d'encaissement.",
  },
  {
    icon: DentistIcon,
    title: "Dossier Patient & Synthèse Clinique",
    desc: "Fiche médicale exhaustive avec antécédents, synthèse instantanée du traitement en cours, dernier versement et crédit en attente pour une prise en charge rapide au fauteuil.",
  },
  {
    icon: Pill,
    title: "Ordonnances & Recettes Types",
    desc: "Bibliothèque thérapeutique dentaire, protocoles d'ordonnances types pré-enregistrés, posologies automatiques et impression A4/A5 instantanée avec en-tête officiel du cabinet.",
  },
  {
    icon: ImageIcon,
    title: "Radiologie & Clichés Numériques",
    desc: "Archivage et visualisation haute résolution des radiographies (panoramiques OPG, rétro-alvéolaires, CBCT 3D) rattachées directement aux consultations et au patient.",
  },
  {
    icon: TestTube,
    title: "Bilans de Laboratoire & Analyses",
    desc: "Prescription d'examens complémentaires (hémostase, glycémie, NFS), modèles de bilans pré-chirurgicaux et attachement de fichiers PDF de laboratoire.",
  },
  {
    icon: FileText,
    title: "Justifications & Certificats Médicaux",
    desc: "Modèles types d'arrêts de travail et dispenses post-avulsion ou soins chirurgicaux avec impression personnalisée aux normes du cabinet.",
  },
  {
    icon: Calendar,
    title: "Agenda & Prise de Rendez-Vous",
    desc: "Organisation des visites, rendez-vous du jour, séances de soins planifiées et rappels de contrôle post-opératoire rattachés au patient.",
  },
  {
    icon: Activity,
    title: "Tableau de Bord & Statistiques",
    desc: "Statistiques en temps réel : nombre de consultations, actes les plus pratiqués, flux horaire des visites et suivi de l'activité du cabinet dentaire.",
  },
  {
    icon: ShieldCheck,
    title: "Sauvegardes & Impression Haute Fidélité",
    desc: "Sauvegarde sécurisée de la base de données PostgreSQL, export JSON, synchronisation sans perte et moteur d'impression professionnel configurable.",
  },
  {
    icon: Sparkles,
    title: "Assistant IA Médical Intégré",
    desc: "Rédaction de justifications, courriers pour confrères et explications claires aux patients sur les soins, accessible partout dans l'application.",
  },
  {
    icon: Zap,
    title: "IA en Streaming Temps Réel",
    desc: "Réponses affichées au fil de l'écriture avec arrêt instantané, rendu Markdown structuré et copie en 1 clic.",
  },
  {
    icon: Wifi,
    title: "IA Sécurisée & Détection Hors Ligne",
    desc: "Garde-fous médicaux (aucune donnée patient inventée) et détection automatique de l'état en ligne / hors connexion.",
  },
];

// === Hero highlights (shown under the app description) ===
const HERO_HIGHLIGHTS = [
  "Dossiers patients avec historique et notes",
  "Plans de traitement et suivi des soins",
  "Suivi des paiements, versements et soldes restants",
  "Interface moderne, intuitive, rapide et facile à utiliser",
];

// === Initial Reviews Data ===
const INITIAL_REVIEWS = [
  {
    id: 1,
    name: "Dr. Amine M.",
    role: "Chirurgien Dentiste Titulaire",
    avatar: "AM",
    rating: 5,
    date: "28 Août 2026",
    comment:
      "Une solution logicielle sur-mesure d'une efficacité remarquable. Le calcul direct du bénéfice net mensuel, le suivi des dépenses du cabinet et la gestion des soins par dent selon la norme FDI font gagner un temps précieux au quotidien.",
    verified: true,
  },
  {
    id: 2,
    name: "Secrétariat Médical Cabinet",
    role: "Gestion Accueil & Règlements",
    avatar: "SM",
    rating: 5,
    date: "25 Août 2026",
    comment:
      "L'interface est très agréable et réactive. La recherche des patients, l'enregistrement des versements avec contrôle des crédits et la saisie rapide des dépenses de fournitures se font en quelques secondes !",
    verified: true,
  },
  {
    id: 3,
    name: "Dr. Karim B.",
    role: "Chirurgien Dentiste Collaborateur",
    avatar: "KB",
    rating: 5,
    date: "15 Août 2026",
    comment:
      "Excellente gestion des plans de traitement multi-séances, de l'imagerie dentaire et de la trésorerie. La déduction automatique des charges pour calculer le résultat net mensuel est un vrai atout de gestion.",
    verified: true,
  },
];

// === Animation Variants with viewport once: false ===
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12 },
  },
};

export default function AproposPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [copiedField, setCopiedField] = useState(null);
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [filterRating, setFilterRating] = useState(0);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  // New review form state
  const [newReview, setNewReview] = useState({
    name: "",
    role: "Visiteur / Professionnel de santé",
    rating: 5,
    comment: "",
  });

  const [cabinetData, setCabinetData] = useState({
    cabinetName: "Cabinet Dentaire",
    doctorName: "Docteur",
  });

  useEffect(() => {
    fetch("/api/cabinet")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setCabinetData(data);
      })
      .catch(() => {});
  }, []);

  // Skeleton loading on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Auto slide carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCopy = (text, fieldName) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!newReview.name.trim() || !newReview.comment.trim()) return;

    const initials = newReview.name
      .trim()
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();

    const created = {
      id: Date.now(),
      name: newReview.name.trim(),
      role: newReview.role.trim() || "Utilisateur Web",
      avatar: initials || "US",
      rating: Number(newReview.rating),
      date: "Aujourd'hui",
      comment: newReview.comment.trim(),
      verified: true,
    };

    setReviews([created, ...reviews]);
    setNewReview({
      name: "",
      role: "Visiteur / Professionnel de santé",
      rating: 5,
      comment: "",
    });
    setFeedbackSuccess(true);
    setIsDialogOpen(false);
    setTimeout(() => setFeedbackSuccess(false), 4000);
  };

  const filteredReviews =
    filterRating === 0
      ? reviews
      : reviews.filter((r) => r.rating === filterRating);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[var(--color-50)] via-white to-[var(--color-100)] py-4 px-4 sm:px-6 lg:px-10 text-gray-800">
      {/* ======================================================== */}
      {/* 0. STANDALONE TOP NAVIGATION BAR */}
      {/* ======================================================== */}
      <header className="max-w-7xl mx-auto mb-8 p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-[var(--color-200)] shadow-md flex items-center justify-between sticky top-4 z-40">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-xl  flex items-center justify-center text-white shadow-md relative group">
            <Image
              src="/logo.png"
              alt="Cabinet Logo"
              width={45}
              height={45}
            />{" "}
            <span className="absolute -bottom-1 -right-1 bg-white text-[var(--color-600)] p-1 rounded-full shadow-sm border border-[var(--color-200)] flex items-center justify-center">
              <ToothIcon className="w-3.5 h-3.5 text-[var(--color-600)]" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-base sm:text-lg font-bold text-gray-900 leading-tight">
               MDentaire
              </h2>
              <ToothIcon className="w-4 h-4 text-[var(--color-600)] hidden sm:inline-block" />
            </div>
            <p className="text-xs text-[var(--color-600)] font-semibold flex items-center gap-1">
              <span>app</span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-500 font-normal">Chirurgie & Soins Dentaires</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => router.push("/Accueill")}
            className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white rounded-xl font-semibold shadow-md flex items-center gap-2 text-xs sm:text-sm px-4 py-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span className="hidden sm:inline">Accéder à</span> l'Application
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </header>

    

      <div className="max-w-7xl mx-auto space-y-16">
        {/* ======================================================== */}
        {/* 1. HERO HEADER SECTION WITH LOGO, NAME & DESCRIPTION */}
        {/* ======================================================== */}
        <motion.section
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.2 }}
          className="relative text-center space-y-6 pt-2 pb-6 overflow-hidden"
        >
          {/* App logo */}
      

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--color-100)] border border-[var(--color-300)] text-[var(--color-700)] text-sm font-semibold shadow-sm">
            <ToothIcon className="w-4 h-4 text-[var(--color-600)] animate-pulse" />
            <span>Plateforme Médicale Dentaire & Système de Gestion</span>
          </div>

          {/* App name */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-600)] to-[var(--color-400)]">
              MDentaire
            </span>
          </h1>

          {/* Tagline */}
          <p className="text-lg sm:text-xl font-semibold text-gray-800">
            Votre cabinet dentaire, simplifié.
          </p>

          {/* Description */}
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
            MDentaire est une application moderne conçue pour les dentistes et
            les cabinets dentaires. Gardez chaque dossier patient, chaque
            rendez-vous et chaque traitement organisés au même endroit, et
            consacrez moins de temps à la paperasse et plus de temps à vos
            patients.
          </p>

          {/* Highlights */}
          <ul className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-left text-sm text-gray-700">
            {HERO_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-[var(--color-600)] flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* PRIMARY CTA BUTTON: TESTER L'APPLICATION */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              onClick={() => router.push("/Accueill")}
              className="px-8 py-6 text-base sm:text-lg font-bold rounded-2xl bg-gradient-to-r from-[var(--color-600)] to-[var(--color-500)] hover:from-[var(--color-700)] hover:to-[var(--color-600)] text-white shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-200 flex items-center gap-3 cursor-pointer group"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Tester l'Application</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 shadow-sm">
              <ToothIcon className="w-3.5 h-3.5 text-cyan-600" />
              Soins Dentaires & FDI (11–48)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 shadow-sm">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              Finances & Bénéfice Net (DZD)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 shadow-sm">
              <Receipt className="w-3.5 h-3.5 text-rose-600" />
              Gestion des Dépenses Cabinet
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 shadow-sm">
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              Mode Web & Desktop Electron
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 shadow-sm">
              <Database className="w-3.5 h-3.5 text-indigo-600" />
              PostgreSQL Haute Performance
            </span>
          </div>
        </motion.section>

        {/* ======================================================== */}
        {/* 2. INTERACTIVE CAROUSEL SHOWCASE */}
        {/* ======================================================== */}
        <motion.section
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.2 }}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-[var(--color-200)] pb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
                <Layers className="w-6 h-6 text-[var(--color-600)]" />
                Galerie & Fonctionnalités Clés
              </h2>
              <p className="text-sm text-gray-500">
                Découvrez les écrans et modules réels intégrés dans le système
              </p>
            </div>

            {/* Carousel Navigation Buttons */}
            <div className="hidden md:flex items-center gap-2 ">
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  setCurrentSlide((prev) =>
                    prev === 0 ? CAROUSEL_SLIDES.length - 1 : prev - 1,
                  )
                }
                className="h-9 w-9 rounded-full border-gray-300 hover:bg-[var(--color-100)] text-gray-700 cursor-pointer"
                title="Diapositive précédente"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  setCurrentSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length)
                }
                className="h-9 w-9 rounded-full border-gray-300 hover:bg-[var(--color-100)] text-gray-700 cursor-pointer"
                title="Diapositive suivante"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {isLoading ? (
            <Card className="p-8 border border-gray-200">
              <div className="space-y-4">
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-64 w-full rounded-xl" />
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Main Carousel Card */}
              <div className="relative overflow-hidden rounded-2xl border border-[var(--color-200)] bg-white shadow-xl">
                <AnimatePresence mode="wait">
                  {CAROUSEL_SLIDES.map((slide, index) => {
                    if (index !== currentSlide) return null;
                    const Icon = slide.icon;

                    return (
                      <motion.div
                        key={slide.id}
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -40 }}
                        transition={{ duration: 0.4, ease: "easeInOut" }}
                        className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]"
                      >
                        {/* Left: Info details */}
                        <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6 bg-white">
                          <div className="space-y-4">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--color-100)] text-[var(--color-700)]">
                              <Icon className="w-3.5 h-3.5" />
                              {slide.badge}
                            </div>

                            <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight">
                              {slide.title}
                            </h3>

                            <h4 className="text-sm sm:text-base font-semibold text-[var(--color-600)]">
                              {slide.subtitle}
                            </h4>

                            <p className="text-gray-600 text-sm leading-relaxed">
                              {slide.desc}
                            </p>
                          </div>

                          {/* Slide Indicators & Actions */}
                          <div className="space-y-4 pt-4 border-t border-gray-100">
                            <div className="flex items-center justify-between">
                              {/* Dots navigation */}
                              <div className="flex items-center gap-1.5">
                                {CAROUSEL_SLIDES.map((_, i) => (
                                  <button
                                    key={i}
                                    onClick={() => setCurrentSlide(i)}
                                    className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                                      i === currentSlide
                                        ? "w-7 bg-[var(--color-600)]"
                                        : "w-2.5 bg-gray-200 hover:bg-gray-300"
                                    }`}
                                    aria-label={`Aller au slide ${i + 1}`}
                                  />
                                ))}
                              </div>

                              <span className="text-xs font-medium text-gray-400">
                                {currentSlide + 1} / {CAROUSEL_SLIDES.length}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                onClick={() => router.push("/Accueill")}
                                className="flex-1 bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white text-xs sm:text-sm font-semibold rounded-xl h-10 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-white" />
                                <span>Tester ce module</span>
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => setPreviewImage(slide)}
                                className="rounded-xl h-10 px-3 text-xs text-gray-700 hover:bg-gray-50 border-gray-200 flex items-center gap-1.5 cursor-pointer"
                                title="Agrandir l'image"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Agrandir</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className=" flex items-center  justify-center pb-2 md:hidden ">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              setCurrentSlide((prev) =>
                                prev === 0 ? CAROUSEL_SLIDES.length - 1 : prev - 1,
                              )
                            }
                            className="h-9 w-9 mx-2 rounded-full border-gray-300 hover:bg-[var(--color-100)] text-gray-700 cursor-pointer"
                            title="Diapositive précédente"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() =>
                              setCurrentSlide((prev) => (prev + 1) % CAROUSEL_SLIDES.length)
                            }
                            className="h-9 w-9 rounded-full border-gray-300 hover:bg-[var(--color-100)] text-gray-700 cursor-pointer"
                            title="Diapositive suivante"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Button>
                        </div>
                        {/* Right: Real App Screenshot Showcase Frame */}
                        <div
                          className={`lg:col-span-7 bg-gradient-to-br ${slide.color} p-4 sm:p-6 lg:p-8 flex items-center justify-center relative overflow-hidden`}
                        >
                          {/* Background decorative elements */}
                          <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/10 blur-xl" />
                          <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full bg-black/10 blur-xl" />

                          {/* App Window Frame Mockup */}
                          <div className="relative z-10 w-full max-w-2xl bg-gray-900 rounded-xl shadow-2xl border border-white/25 overflow-hidden group flex flex-col">
                            {/* Window Header Bar */}
                            <div className="flex items-center justify-between px-3.5 py-2.5 bg-gray-900 text-white text-xs border-b border-gray-800 select-none">
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5">
                                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                </div>
                                <span className="text-[11px] font-medium text-gray-300 ml-2 hidden sm:inline">
                                  Cabinet Dentaire • {slide.badge}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-gray-400 font-mono hidden sm:inline">
                                  public{slide.image}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setPreviewImage(slide)}
                                  className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                                  title="Agrandir la capture d'écran"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Screenshot Image Container */}
                            <div
                              onClick={() => setPreviewImage(slide)}
                              className="relative aspect-[16/10] w-full bg-gray-950 overflow-hidden cursor-pointer"
                            >
                              <img
                                src={slide.image}
                                alt={slide.title}
                                className="w-full h-full object-contain object-top transition-transform duration-500 group-hover:scale-[1.02]"
                              />

                              {/* Hover Action Badge */}
                              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[1px]">
                                <span className="px-3.5 py-2 rounded-xl bg-gray-900/90 text-white text-xs font-semibold shadow-xl border border-white/20 flex items-center gap-2">
                                  <ExternalLink className="w-4 h-4" />
                                  Cliquer pour voir en plein écran
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          )}
        </motion.section>

        {/* 3. CORE FEATURES GRID */}
        {/* ======================================================== */}
        <motion.section
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.15 }}
          className="space-y-6"
        >
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Architecture & Atouts Techniques
            </h2>
            <p className="text-sm text-gray-600">
              Des technologies de pointe garantissant rapidité, ergonomie et
              sécurité
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="p-6">
                    <Skeleton className="h-10 w-10 rounded-xl mb-4" />
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-12 w-full" />
                  </Card>
                ))
              : FEATURES.map((feat, i) => {
                  const Icon = feat.icon;
                  return (
                    <motion.div key={i} variants={fadeInUp}>
                      <Card className="h-full border border-gray-200 hover:border-[var(--color-300)] hover:shadow-lg transition-all duration-300 group bg-white/80 backdrop-blur-sm">
                        <CardHeader className="space-y-3">
                          <div className="p-3 rounded-xl bg-[var(--color-100)] text-[var(--color-600)] w-fit group-hover:bg-[var(--color-600)] group-hover:text-white transition-colors duration-300 shadow-sm">
                            <Icon className="w-6 h-6" />
                          </div>
                          <CardTitle className="text-lg font-bold text-gray-900">
                            {feat.title}
                          </CardTitle>
                          <CardDescription className="text-sm text-gray-600 leading-relaxed">
                            {feat.desc}
                          </CardDescription>
                        </CardHeader>
                      </Card>
                    </motion.div>
                  );
                })}
          </div>
        </motion.section>

        {/* ======================================================== */}
        {/* 4. DEVELOPER PROFILE SECTION */}
        {/* ======================================================== */}
        <motion.section
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.2 }}
          className="space-y-6"
        >
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-100)] text-[var(--color-700)]">
              <Code2 className="w-3.5 h-3.5" />
              <span>Ingénierie & Développement</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Informations du Développeur
            </h2>
            <p className="text-sm text-gray-600">
              Conception, réalisation et maintenance logicielle
            </p>
          </div>

          <Card className="border border-[var(--color-200)] shadow-xl overflow-hidden bg-white">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Dev Info Column */}
              <div className="lg:col-span-5 bg-gradient-to-br from-[var(--color-700)] to-[var(--color-900)] p-8 sm:p-10 text-white flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-3xl font-bold shadow-inner">
                    MS
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      Mossaab SDJ
                    </h3>
                    <p className="text-sm text-[var(--color-200)] font-medium">
                      Mossaab Saad Djaballah
                    </p>
                    <p className="text-xs text-white/70 mt-1">
                      Full-Stack Software Engineer & Dental Medical Systems Architect
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/10 text-xs">
                  <div className="flex items-center gap-2 text-white/80">
                    <MapPin className="w-4 h-4 text-[var(--color-300)] flex-shrink-0" />
                    <span>Algérie / Skikda</span>
                  </div>
                  <div className="flex items-center gap-2 text-white/80">
                    <Phone className="w-4 h-4 text-[var(--color-300)] flex-shrink-0" />
                    <span>+213 (0) 556 27 03 94</span>
                  </div>
                  <div className="flex items-center gap-2 text-white/80">
                    <Mail className="w-4 h-4 text-[var(--color-300)] flex-shrink-0" />
                    <span>saadsdj0@gmail.com</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {[
                    "Next.js",
                    "React",
                    "Tailwind CSS",
                    "PostgreSQL",
                    "Node.js",
                    "Prisma",
                    "Framer Motion",
                    "Electron",
                    "Odontologie FDI",
                    "Finances & Dépenses",
                  ].map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-0.5 rounded-md bg-white/15 text-[11px] font-medium text-white/90"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Dev Contact Action Cards Column */}
              <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <h4 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-[var(--color-600)]" />
                    Coordonnées Directes & Support
                  </h4>
                  <p className="text-sm text-gray-600">
                    Pour toute assistance technique, personnalisation de modules
                    ou développement de fonctionnalités spécifiques pour votre
                    cabinet, vous pouvez contacter directement le développeur :
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone Contact Card */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-white hover:border-[var(--color-300)] hover:shadow-md transition-all space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                        <Phone className="w-5 h-5" />
                      </div>
                      <button
                        onClick={() => handleCopy("0556270394", "phone")}
                        className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1 font-medium"
                        title="Copier le numéro"
                      >
                        {copiedField === "phone" ? (
                          <span className="text-emerald-600 flex items-center gap-0.5 font-bold">
                            <Check className="w-3 h-3" /> Copié !
                          </span>
                        ) : (
                          <span className="flex items-center gap-0.5">
                            <Copy className="w-3 h-3" /> Copier
                          </span>
                        )}
                      </button>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">
                        Téléphone direct
                      </div>
                      <a
                        href="tel:0556270394"
                        className="text-base font-bold text-gray-900 hover:text-[var(--color-600)] transition-colors"
                      >
                        0556 27 03 94
                      </a>
                    </div>
                  </div>

                  {/* Email Contact Card */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-white hover:border-[var(--color-300)] hover:shadow-md transition-all space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
                        <Mail className="w-5 h-5" />
                      </div>
                      <button
                        onClick={() =>
                          handleCopy("saadsdj0@gmail.com", "email")
                        }
                        className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1 font-medium"
                        title="Copier l'email"
                      >
                        {copiedField === "email" ? (
                          <span className="text-blue-600 flex items-center gap-0.5 font-bold">
                            <Check className="w-3 h-3" /> Copié !
                          </span>
                        ) : (
                          <span className="flex items-center gap-0.5">
                            <Copy className="w-3 h-3" /> Copier
                          </span>
                        )}
                      </button>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 font-medium">
                        Email professionnel
                      </div>
                      <a
                        href="mailto:saadsdj0@gmail.com"
                        className="text-sm font-bold text-gray-900 hover:text-[var(--color-600)] transition-colors truncate block"
                      >
                        saadsdj0@gmail.com
                      </a>
                    </div>
                  </div>

                  {/* Location Card */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1">
                    <div className="p-2 rounded-lg bg-purple-100 text-purple-700 w-fit mb-2">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-gray-500 font-medium">
                      Localisation
                    </div>
                    <div className="text-sm font-bold text-gray-900">
                      Algérie / Skikda
                    </div>
                  </div>

                  {/* Availability Card */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-1">
                    <div className="p-2 rounded-lg bg-amber-100 text-amber-700 w-fit mb-2">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="text-xs text-gray-500 font-medium">
                      Disponibilité
                    </div>
                    <div className="text-sm font-bold text-gray-900">
                      Support technique & Mises à jour
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </motion.section>

        {/* ======================================================== */}
        {/* 5. REVIEWS & FEEDBACKS SECTION */}
        {/* ======================================================== */}
        <motion.section
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.15 }}
          className="space-y-8"
        >
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 border-b border-[var(--color-200)] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 border border-amber-200 text-amber-800 mb-2">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>Retours d'Expérience & Avis</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Avis & Témoignages
              </h2>
              <p className="text-sm text-gray-600">
                Découvrez les retours des praticiens et laissez votre propre
                évaluation
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Rating Filter Buttons */}
              <div className="flex items-center bg-gray-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setFilterRating(0)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    filterRating === 0
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Tous ({reviews.length})
                </button>
                <button
                  onClick={() => setFilterRating(5)}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                    filterRating === 5
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  5 <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                </button>
              </div>

              {/* Add Feedback Button */}
              <Button
                onClick={() => setIsDialogOpen(true)}
                className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white flex items-center gap-2 rounded-xl shadow-md cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Donner mon avis
              </Button>
            </div>
          </div>

          {/* Feedback Success Notification */}
          {feedbackSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              Merci pour votre précieux retour ! Votre avis a été publié avec
              succès.
            </motion.div>
          )}

          {/* Reviews Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-36" />
                      </div>
                    </div>
                    <Skeleton className="h-16 w-full" />
                  </Card>
                ))
              : filteredReviews.map((rev) => (
                  <motion.div
                    key={rev.id}
                    variants={fadeInUp}
                    layout
                    className="h-full"
                  >
                    <Card className="h-full flex flex-col justify-between border border-gray-200 bg-white hover:shadow-lg transition-all duration-300">
                      <CardHeader className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[var(--color-100)] text-[var(--color-700)] font-bold flex items-center justify-center text-sm shadow-sm">
                              {rev.avatar}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                {rev.name}
                                {rev.verified && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                                )}
                              </div>
                              <div className="text-xs text-gray-500 line-clamp-1 flex items-center gap-1">
                                <ToothIcon className="w-3 h-3 text-[var(--color-600)] flex-shrink-0" />
                                <span>{rev.role}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < rev.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-gray-300"
                              }`}
                            />
                          ))}
                          <span className="text-xs font-bold text-gray-700 ml-1.5">
                            {rev.rating}.0
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 leading-relaxed italic">
                          "{rev.comment}"
                        </p>
                      </CardHeader>

                      <CardFooter className="pt-0 text-xs text-gray-400 font-medium flex items-center justify-between border-t border-gray-50 mt-4 pt-3">
                        <span>Publié le {rev.date}</span>
                        <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                          <ThumbsUp className="w-3 h-3" /> Recommandé
                        </span>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
          </div>
        </motion.section>

        {/* ======================================================== */}
        {/* 6. DIALOG MODAL FOR SUBMITTING FEEDBACK */}
        {/* ======================================================== */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-[var(--color-700)] flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[var(--color-600)]" />
                Partagez votre avis sur l'application
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-600">
                Vos commentaires permettent d'améliorer continuellement
                l'expérience d'utilisation du cabinet.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleReviewSubmit} className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Votre Nom & Prénom *
                </label>
                <Input
                  required
                  placeholder="Ex: Dr. Ahmed S."
                  value={newReview.name}
                  onChange={(e) =>
                    setNewReview({ ...newReview, name: e.target.value })
                  }
                  className="rounded-xl border-gray-300 focus:ring-2 focus:ring-[var(--color-500)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Votre Rôle ou Titre
                </label>
                <Input
                  placeholder="Ex: Chirurgien Dentiste / Secrétaire / Visiteur"
                  value={newReview.role}
                  onChange={(e) =>
                    setNewReview({ ...newReview, role: e.target.value })
                  }
                  className="rounded-xl border-gray-300 focus:ring-2 focus:ring-[var(--color-500)]"
                />
              </div>

              {/* Star Rating Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Votre Note Globale *
                </label>
                <div className="flex items-center gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() =>
                        setNewReview({ ...newReview, rating: star })
                      }
                      className="p-1 hover:scale-125 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= newReview.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-bold text-gray-700 ml-2">
                    {newReview.rating} / 5 étoiles
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">
                  Votre Commentaire / Avis *
                </label>
                <Textarea
                  required
                  rows={4}
                  placeholder="Partagez vos impressions sur la rapidité, l'ergonomie, l'impression ou les fonctionnalités..."
                  value={newReview.comment}
                  onChange={(e) =>
                    setNewReview({ ...newReview, comment: e.target.value })
                  }
                  className="rounded-xl border-gray-300 focus:ring-2 focus:ring-[var(--color-500)]"
                />
              </div>

              <DialogFooter className="mt-6 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  className="rounded-xl"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white rounded-xl shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Publier l'avis
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {/* ======================================================== */}
        {/* FULLSCREEN IMAGE PREVIEW DIALOG */}
        {/* ======================================================== */}
        <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
          <DialogContent className="max-w-5xl w-[95vw] max-h-[92vh] p-0 overflow-hidden bg-gray-950 border-gray-800 text-white rounded-2xl flex flex-col shadow-2xl">
            {previewImage && (
              <>
                <div className="p-4 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
                  <div>
                    <DialogTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <span>{previewImage.title}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--color-500)]/20 text-[var(--color-300)] border border-[var(--color-500)]/30">
                        {previewImage.badge}
                      </span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-gray-400 mt-0.5">
                      {previewImage.subtitle}
                    </DialogDescription>
                  </div>
                </div>

                <div className="relative flex-1 overflow-auto p-2 sm:p-4 flex items-center justify-center bg-black/80 min-h-[300px] max-h-[70vh]">
                  <img
                    src={previewImage.image}
                    alt={previewImage.title}
                    className="max-h-[66vh] w-auto max-w-full object-contain rounded-lg shadow-2xl border border-gray-800"
                  />
                </div>

                <div className="p-3 sm:p-4 bg-gray-900 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-300">
                  <p className="line-clamp-2 text-center sm:text-left flex-1 text-gray-400">
                    {previewImage.desc}
                  </p>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      onClick={() => {
                        setPreviewImage(null);
                        router.push("/Accueill");
                      }}
                      className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white text-xs h-8 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Accéder au module</span>
                    </Button>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}