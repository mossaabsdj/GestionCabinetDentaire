"use client";

import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trash2,
  Plus,
  Search,
  Pill,
  TestTube,
  FlaskConical,
  Loader2,
  FileText,
  ClipboardList,
  Edit2,
  RefreshCw,
  Layers,
  X,
} from "lucide-react";
import DialogPage from "@/app/component/DialogPage/page";
import Swal from "sweetalert2";

// Animations (identiques à la modale d'ordonnance)
const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};
const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, x: 20, transition: { duration: 0.2 } },
};

export default function TypesPage() {
  const [activeTab, setActiveTab] = useState("ord");
  const [ordTypes, setOrdTypes] = useState([]);
  const [bilanTypes, setBilanTypes] = useState([]);
  const [justifTypes, setJustifTypes] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [modal, setModal] = useState({
    open: false,
    section: "ord",
    mode: "add",
    type: null,
  });

  const [typeLabel, setTypeLabel] = useState("");
  const [medQuery, setMedQuery] = useState("");
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [bilanQuery, setBilanQuery] = useState("");
  const [selectedBilans, setSelectedBilans] = useState([]);
  const [MEDICAMENTS, setMedicaments] = useState([]);
  const [BILANS, setBilans] = useState([]);
  const [openMedDialog, setOpenMedDialog] = useState(false);
  const [selectedMed, setSelectedMed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Navigation clavier dans les listes déroulantes (UI uniquement)
  const [hiMed, setHiMed] = useState(0);
  const [hiBilan, setHiBilan] = useState(0);

  // Justifications
  const [newJustif, setNewJustif] = useState({ nom: "", texte: "" });
  const [justifList, setJustifList] = useState([]);
  const [Dejaexist, setDejaExistDialog] = useState(false);
  const [DejaexistB, setDejaExistDialogB] = useState(false);

  const openAdd = (section = activeTab) => {
    setModal({ open: true, section, mode: "add", type: null });
    setTypeLabel("");
    setSelectedMeds([]);
    setSelectedBilans([]);
    setNewJustif({ nom: "", texte: "" });
    setJustifList([]);
    setMedQuery("");
    setBilanQuery("");
  };

  async function fetchJustifTypes() {
    try {
      const response = await fetch("/api/JustificationsType", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(
          err.error || "Erreur lors du chargement des justifications types"
        );
      }

      const data = await response.json();
      setJustifTypes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("❌ fetchJustifTypes error:", err);
    }
  }

  async function fetchBilanTypes() {
    try {
      const response = await fetch("/api/BilansType", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(
          err.error || "Erreur lors du chargement des bilans types"
        );
      }

      const data = await response.json();
      setBilanTypes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("❌ fetchBilanTypes error:", err);
    }
  }

  async function fetchRecettes() {
    try {
      const response = await fetch("/api/OrdanaceType", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        let message = "Erreur lors du chargement des recettes types";
        try {
          const error = await response.json();
          message = error.error || message;
        } catch {}
        throw new Error(message);
      }

      return await response.json();
    } catch (err) {
      console.error("❌ fetchRecettes error:", err);
      throw err;
    }
  }

  const loadRecettes = async () => {
    try {
      const data = await fetchRecettes();
      setOrdTypes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadRecettes(),
        fetchBilanTypes(),
        fetchJustifTypes(),
        (async () => {
          try {
            const res = await fetch("/api/medicaments");
            const data = await res.json();
            if (Array.isArray(data)) setMedicaments(data);
          } catch (err) {
            console.error("Erreur de chargement des médicaments", err);
          }
        })(),
        (async () => {
          try {
            const res = await fetch("/api/bilans");
            const data = await res.json();
            if (Array.isArray(data)) setBilans(data);
          } catch (err) {
            console.error("Erreur de chargement des bilans", err);
          }
        })(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEdit = (section, type) => {
    setModal({ open: true, section, mode: "edit", type });
    setTypeLabel(type.nom || "");
    setMedQuery("");
    setBilanQuery("");
    if (section === "ord") {
      setSelectedMeds(type.items || []);
    }
    if (section === "bilan") {
      setSelectedBilans(type.items || []);
    }
    if (section === "justif") {
      setNewJustif({ nom: type.nom || "", texte: type.texte || "" });
    }
  };

  async function createRecette(data) {
    const payload = {
      nom: data.label,
      items: data.meds.map((item) => ({
        medicamentId: item.id,
        frequence:
          item.tmpDose === "custom" ? item.tmpCustomDose : item.tmpDose,
        dosage:
          item.tmpStrength === "custom"
            ? item.tmpCustomStrength
            : item.tmpStrength,
        duree:
          item.tmpDuration === "custom"
            ? item.tmpCustomDuration
            : item.tmpDuration,
        quantite: item.tmpQuantite,
      })),
    };

    const response = await fetch("/api/OrdanaceType", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la création de la recette";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  }

  async function createBilanType(data) {
    const payload = {
      nom: data.label,
      items: data.bilans.map((item) => ({
        bilanId: item.id,
        remarque: item.remarque || null,
      })),
    };

    const response = await fetch("/api/BilansType", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la création du type de bilan";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  }

  async function updateBilanType(data) {
    const payload = {
      id: data.id,
      nom: data.label,
      items: data.bilans.map((item) => ({
        bilanId: item.id,
        remarque: item.remarque || null,
      })),
    };

    const response = await fetch("/api/BilansType", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la mise à jour du type de bilan";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  }

  async function updateRecette(data) {
    const payload = {
      id: data.id,
      nom: data.label,
      items: data.meds.map((item) => ({
        medicamentId: item.id,
        dosage:
          item.tmpDose === "custom"
            ? item.tmpCustomDose
            : item.tmpDose || item.dosage || null,
        frequence:
          item.tmpStrength === "custom"
            ? item.tmpCustomStrength
            : item.tmpStrength || item.frequence || null,
        duree:
          item.tmpDuration === "custom"
            ? item.tmpCustomDuration
            : item.tmpDuration || item.duree || null,
        quantite: item.tmpQuantite || item.quantite || null,
      })),
    };

    const response = await fetch("/api/OrdanaceType", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let message = "Erreur lors de la mise à jour de la recette";
      try {
        const error = await response.json();
        message = error.error || error.message || message;
      } catch {}
      throw new Error(message);
    }

    return await response.json();
  }

  async function deleteBilanType(id) {
    if (!id) throw new Error("ID est requis pour la suppression");

    const response = await fetch(`/api/BilansType?id=${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la suppression du type de bilan";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  }

  async function deleteRecetteType(id) {
    if (!id) throw new Error("ID de la recette requis");

    const response = await fetch(`/api/OrdanaceType?id=${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la suppression de la recette";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    const result = await response.json();
    return result.message || "Recette supprimée avec succès";
  }

  async function createJustifType(data) {
    const payload = {
      nom: data.label,
      texte: newJustif.texte || "",
    };

    const response = await fetch("/api/JustificationsType", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la création du type de justification";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  }

  async function updateJustifType(data) {
    const payload = {
      id: data.id,
      nom: data.label,
      texte: newJustif.texte || "",
    };

    const response = await fetch("/api/JustificationsType", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la mise à jour du type de justification";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    return await response.json();
  }

  async function deleteJustifType(id) {
    if (!id) throw new Error("ID requis pour la suppression");

    const response = await fetch(`/api/JustificationsType?id=${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      let errorMsg = "Erreur lors de la suppression du type de justification";
      try {
        const error = await response.json();
        errorMsg = error.error || error.message || errorMsg;
      } catch {}
      throw new Error(errorMsg);
    }

    const result = await response.json();
    return result.message || "Supprimé avec succès";
  }

  const handleSave = async () => {
    if (!typeLabel.trim()) return;

    const newType = {
      id: modal.type?.id || Date.now().toString(),
      label: typeLabel.trim(),
      meds: selectedMeds,
      bilans: selectedBilans,
      justifs: justifList,
    };

    setSaving(true);
    try {
      if (modal.section === "ord") {
        if (modal.mode === "add") {
          await createRecette(newType);
        } else {
          await updateRecette(newType);
        }
        await loadRecettes();
      }

      if (modal.section === "bilan") {
        if (modal.mode === "add") {
          await createBilanType(newType);
        } else {
          await updateBilanType(newType);
        }
        await fetchBilanTypes();
      }

      if (modal.section === "justif") {
        if (modal.mode === "add") {
          await createJustifType(newType);
        } else {
          await updateJustifType(newType);
        }
        await fetchJustifTypes();
      }

      setModal({ open: false, section: activeTab, mode: "add", type: null });
      Swal.fire({
        icon: "success",
        title: modal.mode === "add" ? "Modèle ajouté" : "Modèle modifié",
        text:
          modal.mode === "add"
            ? "Le nouveau modèle a été enregistré avec succès."
            : "Le modèle a été mis à jour avec succès.",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("❌ handleSave error:", err);
      Swal.fire({
        icon: "error",
        title: "Erreur",
        text: err?.message || "Erreur lors de l'enregistrement.",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (section, id) => {
    try {
      if (section === "ord") {
        await deleteRecetteType(id);
        await loadRecettes();
      }
      if (section === "bilan") {
        await deleteBilanType(id);
        await fetchBilanTypes();
      }
      if (section === "justif") {
        await deleteJustifType(id);
        await fetchJustifTypes();
      }
      Swal.fire({
        icon: "success",
        title: "Supprimé !",
        text: "Le modèle a été supprimé avec succès.",
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("❌ handleDelete error:", err);
      Swal.fire({
        icon: "error",
        title: "Erreur de suppression",
        text: err?.message || "Impossible de supprimer cet élément.",
        confirmButtonColor: "#2563eb",
      });
    }
  };

  const addMedication = () => {
    if (!selectedMed) return;
    if (!selectedMeds.some((sm) => sm.id === selectedMed.id)) {
      setSelectedMeds([...selectedMeds, selectedMed]);
    }
    setOpenMedDialog(false);
  };

  // Listes filtrées pour les recherches de la modale
  const filteredMeds = MEDICAMENTS.filter((m) =>
    (m.nom || "").toLowerCase().includes(medQuery.toLowerCase())
  );
  const filteredBilans = BILANS.filter((b) =>
    (b.nom || "").toLowerCase().includes(bilanQuery.toLowerCase())
  );

  // Même logique qu'avant (anciens onClick des puces)
  const pickMed = (m) => {
    if (!selectedMeds.some((sm) => sm.id === m.id)) {
      setSelectedMed({
        ...m,
        tmpStrength: m.tmpStrength || "",
        tmpDose: m.tmpDose || "1 fois / jour",
        tmpDuration: m.tmpDuration || "5 jours",
        tmpQuantite: m.tmpQuantite || 1,
      });
      setOpenMedDialog(true);
    } else {
      setDejaExistDialog(true);
    }
  };

  const pickBilan = (b) => {
    if (!selectedBilans.some((sm) => sm.id === b.id)) {
      setSelectedBilans([...selectedBilans, b]);
    } else {
      setDejaExistDialogB(true);
    }
  };

  // Filtered items per section
  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (activeTab === "ord") {
      return ordTypes.filter((t) =>
        (t.nom || "").toLowerCase().includes(q)
      );
    }
    if (activeTab === "bilan") {
      return bilanTypes.filter((t) =>
        (t.nom || "").toLowerCase().includes(q)
      );
    }
    return justifTypes.filter(
      (t) =>
        (t.nom || "").toLowerCase().includes(q) ||
        (t.texte || "").toLowerCase().includes(q)
    );
  }, [activeTab, ordTypes, bilanTypes, justifTypes, searchQuery]);

  const sectionMeta = {
    ord: {
      title: "Types d'ordonnance",
      singular: "une ordonnance type",
      addLabel: "Nouvelle ordonnance",
      emptyIcon: Pill,
      emptyText: "Aucun type d'ordonnance enregistré",
    },
    bilan: {
      title: "Types de bilan",
      singular: "un bilan type",
      addLabel: "Nouveau bilan",
      emptyIcon: TestTube,
      emptyText: "Aucun type de bilan enregistré",
    },
    justif: {
      title: "Types de justification",
      singular: "une justification type",
      addLabel: "Nouvelle justification",
      emptyIcon: FileText,
      emptyText: "Aucun type de justification enregistré",
    },
  }[activeTab];

  const EmptyIcon = sectionMeta.emptyIcon;

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-gradient-to-br from-[var(--color-50)] via-white to-slate-50 p-4 md:p-8">
      <div className="max-w-7xl w-full mx-auto flex flex-col flex-1 min-h-0 gap-4">
        {/* ======================================================== */}
        {/* HEADER (avec onglets, recherche, ajout et rafraîchir)    */}
        {/* ======================================================== */}
        <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--color-600)] text-white shadow-md">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
                Modèles & Protocoles Types
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-medium">
                Configuration des ordonnances, bilans et certificats prédéfinis
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Rechercher un modèle..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 h-9 rounded-xl border-slate-200 bg-white text-xs focus:ring-1 focus:ring-[var(--color-500)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Switcher */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("ord");
                  setSearchQuery("");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "ord"
                    ? "bg-white text-[var(--color-700)] shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Pill className="w-3.5 h-3.5" />
                <span>Ordonnances</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("bilan");
                  setSearchQuery("");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "bilan"
                    ? "bg-white text-[var(--color-700)] shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <TestTube className="w-3.5 h-3.5" />
                <span>Bilans</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("justif");
                  setSearchQuery("");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "justif"
                    ? "bg-white text-[var(--color-700)] shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Justifs</span>
              </button>
            </div>

            <Button
              onClick={() => openAdd(activeTab)}
              className="h-9 rounded-xl bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white shadow-sm flex items-center gap-2 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              {sectionMeta.addLabel}
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={fetchAllData}
              disabled={loading}
              className="h-9 w-9 rounded-xl border-slate-200 hover:bg-slate-50 text-slate-600"
              title="Rafraîchir"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* SUMMARY CARDS (identique à DepensesPage)                 */}
        {/* La carte de l'onglet actif est pleine, les autres douces */}
        {/* ======================================================== */}
        <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Ordonnances Types */}
          <Card
            onClick={() => setActiveTab("ord")}
            className={`rounded-xl shadow-xs bg-white overflow-hidden px-3.5 py-2.5 flex-row items-center gap-3 cursor-pointer transition-all ${
              activeTab === "ord"
                ? "border-[var(--color-400)] ring-1 ring-[var(--color-200)]"
                : "border-[var(--color-200)] hover:border-[var(--color-300)]"
            }`}
          >
            <div
              className={`p-2 rounded-lg shrink-0 ${
                activeTab === "ord"
                  ? "bg-[var(--color-600)] text-white"
                  : "bg-[var(--color-100)] text-[var(--color-700)]"
              }`}
            >
              <Pill className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-[11px] font-semibold uppercase tracking-wider leading-none ${
                  activeTab === "ord"
                    ? "text-[var(--color-700)]"
                    : "text-slate-500"
                }`}
              >
                Ordonnances Types
              </p>
              <div
                className={`mt-1 text-lg font-extrabold leading-tight ${
                  activeTab === "ord"
                    ? "text-[var(--color-700)]"
                    : "text-slate-800"
                }`}
              >
                {loading ? (
                  <div className="h-5 w-16 bg-[var(--color-100)] animate-pulse rounded" />
                ) : (
                  `${ordTypes.length} modèle${ordTypes.length > 1 ? "s" : ""}`
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Prescriptions pré-configurées
              </p>
            </div>
          </Card>

          {/* Bilans Types */}
          <Card
            onClick={() => setActiveTab("bilan")}
            className={`rounded-xl shadow-xs bg-white overflow-hidden px-3.5 py-2.5 flex-row items-center gap-3 cursor-pointer transition-all ${
              activeTab === "bilan"
                ? "border-[var(--color-400)] ring-1 ring-[var(--color-200)]"
                : "border-[var(--color-200)] hover:border-[var(--color-300)]"
            }`}
          >
            <div
              className={`p-2 rounded-lg shrink-0 ${
                activeTab === "bilan"
                  ? "bg-[var(--color-600)] text-white"
                  : "bg-[var(--color-100)] text-[var(--color-700)]"
              }`}
            >
              <TestTube className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-[11px] font-semibold uppercase tracking-wider leading-none ${
                  activeTab === "bilan"
                    ? "text-[var(--color-700)]"
                    : "text-slate-500"
                }`}
              >
                Bilans Types
              </p>
              <div
                className={`mt-1 text-lg font-extrabold leading-tight ${
                  activeTab === "bilan"
                    ? "text-[var(--color-700)]"
                    : "text-slate-800"
                }`}
              >
                {loading ? (
                  <div className="h-5 w-16 bg-[var(--color-100)] animate-pulse rounded" />
                ) : (
                  `${bilanTypes.length} modèle${bilanTypes.length > 1 ? "s" : ""}`
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Examens et analyses groupés
              </p>
            </div>
          </Card>

          {/* Justifications Types */}
          <Card
            onClick={() => setActiveTab("justif")}
            className={`rounded-xl shadow-xs bg-white overflow-hidden px-3.5 py-2.5 flex-row items-center gap-3 cursor-pointer transition-all ${
              activeTab === "justif"
                ? "border-[var(--color-400)] ring-1 ring-[var(--color-200)]"
                : "border-[var(--color-200)] hover:border-[var(--color-300)]"
            }`}
          >
            <div
              className={`p-2 rounded-lg shrink-0 ${
                activeTab === "justif"
                  ? "bg-[var(--color-600)] text-white"
                  : "bg-[var(--color-100)] text-[var(--color-700)]"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-[11px] font-semibold uppercase tracking-wider leading-none ${
                  activeTab === "justif"
                    ? "text-[var(--color-700)]"
                    : "text-slate-500"
                }`}
              >
                Justifications Types
              </p>
              <div
                className={`mt-1 text-lg font-extrabold leading-tight ${
                  activeTab === "justif"
                    ? "text-[var(--color-700)]"
                    : "text-slate-800"
                }`}
              >
                {loading ? (
                  <div className="h-5 w-16 bg-[var(--color-100)] animate-pulse rounded" />
                ) : (
                  `${justifTypes.length} modèle${justifTypes.length > 1 ? "s" : ""}`
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Certificats et textes types
              </p>
            </div>
          </Card>
        </div>

        {/* ======================================================== */}
        {/* TYPES TABLE (style tableau des dépenses)                 */}
        {/* ======================================================== */}
        <div className="flex-1 min-h-0 flex flex-col bg-white rounded-xl shadow-lg overflow-hidden border border-[var(--color-100)]">
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[var(--color-600)] text-white">
                  <th className="bg-[var(--color-600)] text-left px-6 py-4 font-semibold text-sm uppercase tracking-wider w-[280px]">
                    Nom du modèle
                  </th>
                  <th className="bg-[var(--color-600)] text-left px-6 py-4 font-semibold text-sm uppercase tracking-wider">
                    Contenu / Aperçu
                  </th>
                  <th className="bg-[var(--color-600)] text-right px-6 py-4 font-semibold text-sm uppercase tracking-wider w-[150px]">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={`type-skel-${i}`} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 w-44 bg-[var(--color-200)]/60 rounded" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-6 w-56 bg-[var(--color-200)]/60 rounded-full" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 w-16 bg-[var(--color-200)]/60 rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <EmptyIcon className="w-10 h-10 text-gray-300" />
                        <p className="text-sm font-semibold text-gray-700">
                          {sectionMeta.emptyText}
                        </p>
                        <p className="text-xs text-gray-500 max-w-xs">
                          {searchQuery
                            ? "Aucun résultat ne correspond à votre recherche."
                            : `Créez ${sectionMeta.singular} pour accélérer vos consultations.`}
                        </p>
                        <Button
                          size="sm"
                          onClick={() => openAdd(activeTab)}
                          className="mt-2 text-xs rounded-xl bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          {sectionMeta.addLabel}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredData.map((t, index) => (
                    <tr
                      key={t.id}
                      className={`transition-colors hover:bg-[var(--color-50)] ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-gray-800">
                          {activeTab === "ord" && (
                            <Pill className="w-4 h-4 text-[var(--color-500)] shrink-0" />
                          )}
                          {activeTab === "bilan" && (
                            <TestTube className="w-4 h-4 text-[var(--color-500)] shrink-0" />
                          )}
                          {activeTab === "justif" && (
                            <FileText className="w-4 h-4 text-[var(--color-500)] shrink-0" />
                          )}
                          <span>{t.nom}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-700">
                        {activeTab === "ord" && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-50)] text-[var(--color-700)] border border-[var(--color-200)]">
                              {t.items?.length || 0} médicament
                              {(t.items?.length || 0) > 1 ? "s" : ""}
                            </span>
                            {t.items?.slice(0, 3).map((item, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                              >
                                {item.nom}
                              </span>
                            ))}
                            {(t.items?.length || 0) > 3 && (
                              <span className="text-xs text-slate-400 font-medium">
                                +{t.items.length - 3} autre(s)
                              </span>
                            )}
                          </div>
                        )}

                        {activeTab === "bilan" && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-50)] text-[var(--color-700)] border border-[var(--color-200)]">
                              {t.items?.length || 0} bilan
                              {(t.items?.length || 0) > 1 ? "s" : ""}
                            </span>
                            {t.items?.slice(0, 3).map((item, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                              >
                                {item.nom}
                              </span>
                            ))}
                            {(t.items?.length || 0) > 3 && (
                              <span className="text-xs text-slate-400 font-medium">
                                +{t.items.length - 3} autre(s)
                              </span>
                            )}
                          </div>
                        )}

                        {activeTab === "justif" && (
                          <p className="text-sm text-gray-600 max-w-xl truncate">
                            {t.texte || "Modèle de texte vide"}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(activeTab, t)}
                            className="h-8 w-8 rounded-lg text-slate-500 hover:text-[var(--color-700)] hover:bg-[var(--color-50)]"
                            title="Modifier"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <DialogPage
                            title="Supprimer ce modèle"
                            triggerText="Supprimer"
                            description={`Êtes-vous sûr de vouloir supprimer "${t.nom}" ? Cette action est irréversible.`}
                            onConfirm={() => handleDelete(activeTab, t.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ADD / EDIT TYPE MODAL (même UI/UX que NewOrdanance)       */}
      {/* ======================================================== */}
      <Dialog
        open={modal.open}
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
      >
        <DialogContent className="w-full sm:max-w-4xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4">
           

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Tabs
                value={modal.section}
                onValueChange={(val) =>
                  setModal((m) => ({ ...m, section: val }))
                }
              >
                <TabsList className="grid grid-cols-3 bg-gradient-to-r from-[var(--color-100)] to-[var(--color-50)] text-[var(--color-700)] rounded-xl p-1 shadow-sm">
                  <TabsTrigger
                    value="ord"
                    className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-md transition-all duration-200"
                  >
                    <Pill className="w-4 h-4 mr-2" />
                    Ordonnance
                  </TabsTrigger>
                  <TabsTrigger
                    value="bilan"
                    className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-md transition-all duration-200"
                  >
                    <FlaskConical className="w-4 h-4 mr-2" />
                    Bilans
                  </TabsTrigger>
                  <TabsTrigger
                    value="justif"
                    className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-md transition-all duration-200"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Justifications
                  </TabsTrigger>
                </TabsList>

                {/* ORD */}
                <TabsContent value="ord">
                  <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <Card className="mt-3 border-[var(--color-300)] shadow-lg hover:shadow-xl transition-shadow duration-300">
                      <CardHeader className="bg-gradient-to-r from-[var(--color-50)] to-white rounded-t-lg">
                        <CardTitle className="text-[var(--color-700)] flex items-center gap-2">
                          <Plus size={20} className="text-[var(--color-500)]" />
                          Rédiger un modèle d'ordonnance
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                          <div>
                            <Label
                              htmlFor="type-label-ord"
                              className="text-[var(--color-700)] font-medium"
                            >
                              Nom du type d'ordonnance{" "}
                              <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="type-label-ord"
                              value={typeLabel}
                              onChange={(e) => setTypeLabel(e.target.value)}
                              placeholder="Ex: Antibiothérapie..."
                              className="focus:ring-2 focus:ring-[var(--color-400)] border-[var(--color-200)] transition-all duration-200"
                              autoComplete="off"
                            />
                          </div>

                          <div className="md:col-span-2 relative">
                            <Label
                              htmlFor="med-search"
                              className="text-[var(--color-700)] font-medium"
                            >
                              Médicament
                            </Label>
                            <div className="relative">
                              <Input
                                id="med-search"
                                value={medQuery}
                                onChange={(e) => {
                                  setMedQuery(e.target.value);
                                  setHiMed(0);
                                }}
                                onKeyDown={(e) => {
                                  if (!filteredMeds.length) return;
                                  if (e.key === "ArrowDown") {
                                    e.preventDefault();
                                    setHiMed((i) =>
                                      Math.min(i + 1, filteredMeds.length - 1)
                                    );
                                  } else if (e.key === "ArrowUp") {
                                    e.preventDefault();
                                    setHiMed((i) => Math.max(i - 1, 0));
                                  } else if (
                                    e.key === "Enter" &&
                                    filteredMeds[hiMed]
                                  ) {
                                    e.preventDefault();
                                    pickMed(filteredMeds[hiMed]);
                                  }
                                }}
                                placeholder="Tapez le nom du médicament..."
                                className="focus:ring-2 focus:ring-[var(--color-400)] border-[var(--color-200)] transition-all duration-200"
                                autoComplete="off"
                              />
                              <motion.div
                                className="absolute right-3 top-3 pointer-events-none text-[var(--color-500)]"
                                animate={{ scale: medQuery ? 1.1 : 1 }}
                                transition={{ duration: 0.2 }}
                              >
                                <Search size={16} />
                              </motion.div>
                            </div>

                            <AnimatePresence>
                              {medQuery && (
                                <motion.ul
                                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                  transition={{ duration: 0.2 }}
                                  className="absolute z-50 w-full mt-2 bg-white border border-[var(--color-200)] rounded-xl shadow-2xl max-h-56 overflow-auto"
                                >
                                  {filteredMeds.length > 0 ? (
                                    filteredMeds.map((m, idx) => (
                                      <motion.li
                                        key={m.id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.03 }}
                                        className={`px-4 py-3 flex justify-between items-center cursor-pointer transition-all duration-150 ${
                                          idx === hiMed
                                            ? "bg-[var(--color-100)] border-l-4 border-[var(--color-500)]"
                                            : "hover:bg-[var(--color-50)]"
                                        }`}
                                        onMouseEnter={() => setHiMed(idx)}
                                        onClick={() => pickMed(m)}
                                        ref={(el) => {
                                          if (idx === hiMed && el)
                                            el.scrollIntoView({
                                              block: "nearest",
                                            });
                                        }}
                                      >
                                        <span className="font-semibold text-[var(--color-700)]">
                                          {m.nom}
                                        </span>
                                        <span className="text-xs text-[var(--color-500)] font-medium bg-[var(--color-50)] px-2 py-1 rounded">
                                          sélectionner
                                        </span>
                                      </motion.li>
                                    ))
                                  ) : (
                                    <li className="py-4 text-center text-sm text-gray-500 italic">
                                      Aucun médicament trouvé
                                    </li>
                                  )}
                                </motion.ul>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Aperçu */}
                  <Card className="mt-1 border-[var(--color-200)] h-[300px] flex flex-col shadow-md rounded-xl">
                    <CardHeader className="py-1 bg-gradient-to-r from-[var(--color-50)] to-white">
                      <CardTitle className="text-[var(--color-700)] flex items-center justify-between text-sm sm:text-base">
                        <span>Modèle — Aperçu</span>
                        <span className="text-xs sm:text-sm bg-[var(--color-100)] text-[var(--color-700)] px-2 py-0.5 rounded-full">
                          {selectedMeds.length} médicament
                          {selectedMeds.length > 1 ? "s" : ""}
                        </span>
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="flex-1 overflow-hidden p-3 sm:p-0">
                      {selectedMeds.length === 0 ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="h-full flex flex-col items-center justify-center text-gray-400 text-sm"
                        >
                          <Pill size={36} className="mb-3 opacity-30" />
                          <p className="font-medium">Aucun médicament ajouté</p>
                          <p className="text-xs mt-1">
                            Ajoutez un médicament ci-dessus
                          </p>
                        </motion.div>
                      ) : (
                        <ul className="space-y-3 h-full overflow-y-auto p-1 sm:p-6 scroll-smooth">
                          <AnimatePresence>
                            {selectedMeds.map((m, index) => {
                              const strength =
                                m.tmpStrength === "custom"
                                  ? m.tmpCustomStrength
                                  : m.tmpStrength || m.frequence || "";
                              const dose =
                                m.tmpDose === "custom"
                                  ? m.tmpCustomDose
                                  : m.tmpDose || m.dosage || "";
                              const duration =
                                m.tmpDuration === "custom"
                                  ? m.tmpCustomDuration
                                  : m.tmpDuration || m.duree || "";
                              const qty = m.tmpQuantite || m.quantite || 1;

                              return (
                                <motion.li
                                  key={m.id}
                                  variants={itemVariants}
                                  initial="hidden"
                                  animate="visible"
                                  exit="exit"
                                  layout
                                  className="flex items-center justify-between bg-white border border-[var(--color-100)] rounded-xl p-3 shadow-sm hover:shadow-md hover:border-[var(--color-300)] transition-all duration-300"
                                >
                                  <div className="flex flex-col flex-1">
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--color-400)] to-[var(--color-600)] flex items-center justify-center text-white font-semibold text-xs">
                                        {index + 1}
                                      </div>
                                      <div>
                                        <span className="text-sm font-semibold text-[var(--color-700)]">
                                          {m.nom}
                                        </span>
                                        {strength ? (
                                          <span className="text-xs text-gray-500 font-medium ml-1">
                                            {strength}
                                          </span>
                                        ) : null}
                                      </div>
                                    </div>

                                    <div className="text-xs text-gray-600 mt-1 ml-8 flex flex-wrap gap-1 items-center">
                                      {dose ? (
                                        <span className="bg-[var(--color-50)] px-1.5 py-0.5 rounded">
                                          {dose}
                                        </span>
                                      ) : null}
                                      {duration ? (
                                        <span className="bg-[var(--color-50)] px-1.5 py-0.5 rounded">
                                          {`pendant ${duration}`}
                                        </span>
                                      ) : null}
                                      <span className="bg-[var(--color-100)] px-1.5 py-0.5 rounded text-[var(--color-700)] font-semibold">
                                        {qty} boîte{qty > 1 ? "s" : ""}
                                      </span>
                                    </div>
                                  </div>

                                  <motion.div
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      className="hover:bg-red-100 transition rounded-full"
                                      onClick={() =>
                                        setSelectedMeds(
                                          selectedMeds.filter(
                                            (x) => x.id !== m.id
                                          )
                                        )
                                      }
                                    >
                                      <Trash2
                                        size={16}
                                        className="text-red-500"
                                      />
                                    </Button>
                                  </motion.div>
                                </motion.li>
                              );
                            })}
                          </AnimatePresence>
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* BILANS */}
                <TabsContent value="bilan">
                  <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <Card className="mt-3 border-[var(--color-300)] shadow-lg hover:shadow-xl transition-shadow duration-300">
                      <CardHeader className="bg-gradient-to-r from-[var(--color-50)] to-white rounded-t-lg">
                        <CardTitle className="text-[var(--color-700)] flex items-center gap-2">
                          <Plus size={20} className="text-[var(--color-500)]" />
                          Rédiger un modèle de bilan
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                          <div>
                            <Label
                              htmlFor="type-label-bilan"
                              className="text-[var(--color-700)] font-medium"
                            >
                              Nom du type de bilan{" "}
                              <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="type-label-bilan"
                              value={typeLabel}
                              onChange={(e) => setTypeLabel(e.target.value)}
                              placeholder="Ex: Bilan standard..."
                              className="focus:ring-2 focus:ring-[var(--color-400)] border-[var(--color-200)] transition-all duration-200"
                              autoComplete="off"
                            />
                          </div>

                          <div className="md:col-span-2 relative">
                            <Label
                              htmlFor="bilan-search"
                              className="text-[var(--color-700)] font-medium"
                            >
                              Examen / Analyse
                            </Label>
                            <div className="relative">
                              <Input
                                id="bilan-search"
                                value={bilanQuery}
                                onChange={(e) => {
                                  setBilanQuery(e.target.value);
                                  setHiBilan(0);
                                }}
                                onKeyDown={(e) => {
                                  if (!filteredBilans.length) return;
                                  if (e.key === "ArrowDown") {
                                    e.preventDefault();
                                    setHiBilan((i) =>
                                      Math.min(i + 1, filteredBilans.length - 1)
                                    );
                                  } else if (e.key === "ArrowUp") {
                                    e.preventDefault();
                                    setHiBilan((i) => Math.max(i - 1, 0));
                                  } else if (
                                    e.key === "Enter" &&
                                    filteredBilans[hiBilan]
                                  ) {
                                    e.preventDefault();
                                    pickBilan(filteredBilans[hiBilan]);
                                  }
                                }}
                                placeholder="Tapez le nom de l'examen..."
                                className="focus:ring-2 focus:ring-[var(--color-400)] border-[var(--color-200)] transition-all duration-200"
                                autoComplete="off"
                              />
                              <motion.div
                                className="absolute right-3 top-3 pointer-events-none text-[var(--color-500)]"
                                animate={{ scale: bilanQuery ? 1.1 : 1 }}
                                transition={{ duration: 0.2 }}
                              >
                                <Search size={16} />
                              </motion.div>
                            </div>

                            <AnimatePresence>
                              {bilanQuery && (
                                <motion.ul
                                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                  transition={{ duration: 0.2 }}
                                  className="absolute z-50 w-full mt-2 bg-white border border-[var(--color-200)] rounded-xl shadow-2xl max-h-56 overflow-auto"
                                >
                                  {filteredBilans.length > 0 ? (
                                    filteredBilans.map((b, idx) => (
                                      <motion.li
                                        key={b.id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.03 }}
                                        className={`px-4 py-3 flex justify-between items-center cursor-pointer transition-all duration-150 ${
                                          idx === hiBilan
                                            ? "bg-[var(--color-100)] border-l-4 border-[var(--color-500)]"
                                            : "hover:bg-[var(--color-50)]"
                                        }`}
                                        onMouseEnter={() => setHiBilan(idx)}
                                        onClick={() => pickBilan(b)}
                                        ref={(el) => {
                                          if (idx === hiBilan && el)
                                            el.scrollIntoView({
                                              block: "nearest",
                                            });
                                        }}
                                      >
                                        <span className="font-semibold text-[var(--color-700)]">
                                          {b.nom}
                                        </span>
                                        <span className="text-xs text-[var(--color-500)] font-medium bg-[var(--color-50)] px-2 py-1 rounded">
                                          ajouter
                                        </span>
                                      </motion.li>
                                    ))
                                  ) : (
                                    <li className="py-4 text-center text-sm text-gray-500 italic">
                                      Aucun examen trouvé
                                    </li>
                                  )}
                                </motion.ul>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Aperçu */}
                  <Card className="mt-1 border-[var(--color-200)] h-[300px] flex flex-col shadow-md rounded-xl">
                    <CardHeader className="py-1 bg-gradient-to-r from-[var(--color-50)] to-white">
                      <CardTitle className="text-[var(--color-700)] flex items-center justify-between text-sm sm:text-base">
                        <span>Bilans & Analyses — Aperçu</span>
                        <span className="text-xs sm:text-sm bg-[var(--color-100)] text-[var(--color-700)] px-2 py-0.5 rounded-full">
                          {selectedBilans.length} examen
                          {selectedBilans.length > 1 ? "s" : ""}
                        </span>
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="flex-1 overflow-hidden p-3 sm:p-0">
                      {selectedBilans.length === 0 ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="h-full flex flex-col items-center justify-center text-gray-400 text-sm"
                        >
                          <FlaskConical size={36} className="mb-3 opacity-30" />
                          <p className="font-medium">Aucun examen ajouté</p>
                          <p className="text-xs mt-1">
                            Recherchez et ajoutez des examens ci-dessus
                          </p>
                        </motion.div>
                      ) : (
                        <ul className="space-y-2 h-full overflow-y-auto p-1 sm:p-4 scroll-smooth">
                          <AnimatePresence>
                            {selectedBilans.map((b, index) => (
                              <motion.li
                                key={b.id}
                                variants={itemVariants}
                                initial="hidden"
                                animate="visible"
                                exit="exit"
                                layout
                                className="flex items-center justify-between border border-[var(--color-100)] rounded-xl p-3 hover:bg-[var(--color-50)] hover:border-[var(--color-300)] transition-all duration-300 bg-white shadow-sm"
                              >
                                <div className="flex items-center gap-2 flex-1">
                                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--color-400)] to-[var(--color-600)] flex items-center justify-center text-white font-bold text-xs">
                                    {index + 1}
                                  </div>
                                  <div className="font-semibold text-[var(--color-700)] text-sm">
                                    {b.nom}
                                  </div>
                                </div>

                                <motion.div
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                >
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="hover:bg-red-100 transition rounded-full"
                                    onClick={() =>
                                      setSelectedBilans(
                                        selectedBilans.filter(
                                          (x) => x.id !== b.id
                                        )
                                      )
                                    }
                                  >
                                    <Trash2
                                      size={16}
                                      className="text-red-500"
                                    />
                                  </Button>
                                </motion.div>
                              </motion.li>
                            ))}
                          </AnimatePresence>
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* JUSTIFS */}
                <TabsContent value="justif">
                  <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <Card className="mt-3 border-[var(--color-300)] shadow-lg">
                      <CardHeader className="bg-gradient-to-r from-[var(--color-50)] to-white rounded-t-lg">
                        <CardTitle className="text-[var(--color-700)] flex items-center gap-2">
                          <FileText
                            size={20}
                            className="text-[var(--color-500)]"
                          />
                          Modèle de justification médicale
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <Label
                              htmlFor="type-label-justif"
                              className="text-[var(--color-700)] font-medium"
                            >
                              Nom du type de justification{" "}
                              <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="type-label-justif"
                              value={typeLabel}
                              onChange={(e) => setTypeLabel(e.target.value)}
                              placeholder="Ex: Arrêt 7 jours, Certificat de présence..."
                              className="mt-1 focus:ring-2 focus:ring-[var(--color-400)] border-[var(--color-200)] transition-all duration-200"
                              autoComplete="off"
                            />
                          </div>

                          <div>
                            <Label
                              htmlFor="justif-text"
                              className="text-[var(--color-700)] font-medium"
                            >
                              Texte prédéfini de la justification
                            </Label>
                            <Textarea
                              id="justif-text"
                              rows={8}
                              value={newJustif.texte}
                              onChange={(e) =>
                                setNewJustif((j) => ({
                                  ...j,
                                  texte: e.target.value,
                                }))
                              }
                              placeholder="Ex : Je soussigné(e), Docteur en médecine, certifie que l'état de santé de l'enfant nécessite un arrêt..."
                              className="w-full border-2 border-[var(--color-200)] rounded-xl p-4 mt-2 focus:ring-2 focus:ring-[var(--color-400)] focus:border-[var(--color-400)] transition-all"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </TabsContent>
              </Tabs>
            </motion.div>
          </div>

          {/* Footer collant (identique à la modale d'ordonnance) */}
          <motion.div
            className="border-t bg-white p-4 flex justify-end gap-3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() =>
                setModal({
                  open: false,
                  section: activeTab,
                  mode: "add",
                  type: null,
                })
              }
              className="border-[var(--color-300)] text-[var(--color-700)] hover:bg-[var(--color-50)]"
            >
              Annuler
            </Button>
            <Button
              type="button"
              disabled={saving || !typeLabel.trim()}
              className="bg-gradient-to-r from-[var(--color-600)] to-[var(--color-700)] hover:from-[var(--color-700)] hover:to-[var(--color-800)] shadow-lg hover:shadow-xl transition-all duration-200 inline-flex items-center gap-2"
              onClick={handleSave}
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {modal.mode === "add" ? "Ajout..." : "Mise à jour..."}
                </>
              ) : modal.mode === "add" ? (
                "Enregistrer le modèle"
              ) : (
                "Enregistrer les modifications"
              )}
            </Button>
          </motion.div>
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* MEDICATION DOSAGE CONFIGURATION DIALOG                   */}
      {/* ======================================================== */}
      <Dialog open={openMedDialog} onOpenChange={setOpenMedDialog}>
        <DialogContent className="sm:max-w-lg rounded-2xl p-6 bg-white shadow-xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="p-2 rounded-xl bg-[var(--color-100)] text-[var(--color-700)]">
                <Pill className="w-5 h-5" />
              </div>
              <DialogTitle className="text-lg font-bold text-slate-800">
                {selectedMed?.nom} {selectedMed?.form ? `(${selectedMed.form})` : ""}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Choisissez le dosage, la posologie, la durée et la quantité.
            </DialogDescription>
          </DialogHeader>

          {selectedMed && (
            <div className="space-y-3.5 pt-2">
              {/* Dosage */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Dosage</Label>
                <select
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white focus:ring-1 focus:ring-[var(--color-500)] outline-none"
                  value={selectedMed.tmpStrength || ""}
                  onChange={(e) =>
                    setSelectedMed({
                      ...selectedMed,
                      tmpStrength: e.target.value,
                    })
                  }
                >
                  <option value="">-- Sélectionner --</option>
                  {selectedMed?.strengths?.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                  <option value="250 mg">250 mg</option>
                  <option value="500 mg">500 mg</option>
                  <option value="1 g">1 g</option>
                  <option value="custom">Autre...</option>
                </select>

                {selectedMed.tmpStrength === "custom" && (
                  <Input
                    type="text"
                    className="mt-1.5 rounded-xl border-slate-200 text-sm"
                    placeholder="Entrer un dosage personnalisé..."
                    value={selectedMed.tmpCustomStrength || ""}
                    onChange={(e) =>
                      setSelectedMed({
                        ...selectedMed,
                        tmpCustomStrength: e.target.value,
                      })
                    }
                  />
                )}
              </div>

              {/* Posologie */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  Posologie (rythme de prise)
                </Label>
                <select
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white focus:ring-1 focus:ring-[var(--color-500)] outline-none"
                  value={selectedMed.tmpDose || ""}
                  onChange={(e) =>
                    setSelectedMed({
                      ...selectedMed,
                      tmpDose: e.target.value,
                    })
                  }
                >
                  <option value="">-- Sélectionner --</option>
                  <option value="1 fois / jour">1 fois / jour</option>
                  <option value="2 fois / jour">2 fois / jour</option>
                  <option value="3 fois / jour">3 fois / jour</option>
                  <option value="Toutes les 8 heures">Toutes les 8 heures</option>
                  <option value="Toutes les 12 heures">Toutes les 12 heures</option>
                  <option value="Avant repas">Avant repas</option>
                  <option value="Après repas">Après repas</option>
                  <option value="Selon besoin">Selon besoin</option>
                  <option value="custom">Autre...</option>
                </select>

                {selectedMed.tmpDose === "custom" && (
                  <Input
                    type="text"
                    className="mt-1.5 rounded-xl border-slate-200 text-sm"
                    placeholder="Entrer une posologie personnalisée..."
                    value={selectedMed.tmpCustomDose || ""}
                    onChange={(e) =>
                      setSelectedMed({
                        ...selectedMed,
                        tmpCustomDose: e.target.value,
                      })
                    }
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Durée */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Durée</Label>
                  <select
                    className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white focus:ring-1 focus:ring-[var(--color-500)] outline-none"
                    value={selectedMed.tmpDuration || ""}
                    onChange={(e) =>
                      setSelectedMed({
                        ...selectedMed,
                        tmpDuration: e.target.value,
                      })
                    }
                  >
                    <option value="">-- Sélectionner --</option>
                    <option value="3 jours">3 jours</option>
                    <option value="5 jours">5 jours</option>
                    <option value="7 jours">7 jours</option>
                    <option value="10 jours">10 jours</option>
                    <option value="14 jours">14 jours</option>
                    <option value="1 mois">1 mois</option>
                    <option value="custom">Autre...</option>
                  </select>

                  {selectedMed.tmpDuration === "custom" && (
                    <Input
                      type="text"
                      className="mt-1.5 rounded-xl border-slate-200 text-sm"
                      placeholder="Durée personnalisée..."
                      value={selectedMed.tmpCustomDuration || ""}
                      onChange={(e) =>
                        setSelectedMed({
                          ...selectedMed,
                          tmpCustomDuration: e.target.value,
                        })
                      }
                    />
                  )}
                </div>

                {/* Quantité */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">
                    Quantité (boîtes)
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    value={selectedMed.tmpQuantite || 1}
                    onChange={(e) =>
                      setSelectedMed({
                        ...selectedMed,
                        tmpQuantite: e.target.value,
                      })
                    }
                    className="h-10 rounded-xl border-slate-200 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-3 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpenMedDialog(false)}
              className="rounded-xl text-xs border-slate-200"
            >
              Annuler
            </Button>
            <Button
              type="button"
              className="rounded-xl text-xs bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white shadow font-semibold"
              onClick={addMedication}
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Duplicate Alerts */}
      <Dialog open={Dejaexist} onOpenChange={setDejaExistDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-800">
              Médicament déjà existant
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Ce médicament est déjà présent dans votre sélection. Vous ne
              pouvez pas l’ajouter deux fois.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => setDejaExistDialog(false)}
              className="rounded-xl text-xs bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white"
            >
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={DejaexistB} onOpenChange={setDejaExistDialogB}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-800">
              Bilan déjà existant
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Ce bilan est déjà présent dans votre sélection. Vous ne pouvez pas
              l’ajouter deux fois.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => setDejaExistDialogB(false)}
              className="rounded-xl text-xs bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white"
            >
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}