"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useMemo } from "react";
import {
  DollarSign,
  TrendingUp,
  Receipt,
  TrendingDown,
  CreditCard,
  AlertCircle,
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Filter,
  RefreshCw,
  Search,
  User,
  ChevronRight,
  Wallet,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  FileText,
  X,
  PieChart,
  BarChart3,
  CalendarDays,
  Percent,
  Loader2,
  ChevronDown,
  Check,
  Stethoscope,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import Swal from "sweetalert2";

const PERIODS = [
  { id: "today", label: "Aujourd'hui" },
  { id: "week", label: "Cette semaine" },
  { id: "month", label: "Ce mois" },
  { id: "select_month", label: "Sélectionner un mois" },
  { id: "all", label: "Toutes les dates" },
];

export default function FinanceDashboardPage() {
  // Navigation / Tabs state: 'finance' | 'statistiques'
  const [activeTab, setActiveTab] = useState("finance");

  // Date filter state: 'today' | 'week' | 'month' (default) | 'select_month' | 'all'
  const [period, setPeriod] = useState("month");
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);

  // Month picker state (for 'select_month')
  const currentYearMonth = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  const [selectedMonth, setSelectedMonth] = useState(currentYearMonth());

  // Data states
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search queries for lists
  const [versementsSearch, setVersementsSearch] = useState("");
  const [depensesSearch, setDepensesSearch] = useState("");

  // Profit breakdown modal state
  const [profitModalOpen, setProfitModalOpen] = useState(false);
  const [profitModalSearch, setProfitModalSearch] = useState("");

  // Versement Modal states (Add / Edit)
  const [versementModalOpen, setVersementModalOpen] = useState(false);
  const [editingVersement, setEditingVersement] = useState(null); // null if adding
  const [patientsList, setPatientsList] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [versementTargetType, setVersementTargetType] = useState("traitement"); // "traitement" | "consultation"
  const [patientTreatments, setPatientTreatments] = useState([]);
  const [selectedTraitementId, setSelectedTraitementId] = useState("");
  const [patientConsultations, setPatientConsultations] = useState([]);
  const [selectedConsultationId, setSelectedConsultationId] = useState("");
  const [deleteVersementTargetId, setDeleteVersementTargetId] = useState(null);
  const [deletingVersement, setDeletingVersement] = useState(false);
  const [financeToast, setFinanceToast] = useState("");
  const [versementMontant, setVersementMontant] = useState("");
  const [versementDate, setVersementDate] = useState("");
  const [versementNote, setVersementNote] = useState("");
  const [versementSubmitting, setVersementSubmitting] = useState(false);
  const [patientSearchInModal, setPatientSearchInModal] = useState("");
  const [versementFormError, setVersementFormError] = useState("");
  const [loadingPatientItems, setLoadingPatientItems] = useState(false);

  const selectedPatient = useMemo(() => {
    return (
      patientsList.find((p) => p.id === Number(selectedPatientId)) || null
    );
  }, [patientsList, selectedPatientId]);

  const selectedTraitement = useMemo(() => {
    return (
      patientTreatments.find((t) => t.id === Number(selectedTraitementId)) ||
      null
    );
  }, [patientTreatments, selectedTraitementId]);

  const selectedConsultation = useMemo(() => {
    return (
      patientConsultations.find((c) => c.id === Number(selectedConsultationId)) ||
      null
    );
  }, [patientConsultations, selectedConsultationId]);

  const maxAllowedAmount = useMemo(() => {
    if (editingVersement) {
      const currentPaid = Number(editingVersement.montant) || 0;
      if (versementTargetType === "traitement") {
        return (selectedTraitement?.resteAPayer || 0) + currentPaid;
      } else {
        return (selectedConsultation?.resteAPayer || 0) + currentPaid;
      }
    }
    if (versementTargetType === "traitement") {
      return selectedTraitement?.resteAPayer !== undefined
        ? Number(selectedTraitement.resteAPayer)
        : undefined;
    }
    return selectedConsultation?.resteAPayer !== undefined
      ? Number(selectedConsultation.resteAPayer)
      : undefined;
  }, [editingVersement, versementTargetType, selectedTraitement, selectedConsultation]);

  // Depense Modal states (Add / Edit)
  const [depenseModalOpen, setDepenseModalOpen] = useState(false);
  const [editingDepense, setEditingDepense] = useState(null); // null if adding
  const [depenseMontant, setDepenseMontant] = useState("");
  const [depenseDescription, setDepenseDescription] = useState("");
  const [depenseDate, setDepenseDate] = useState("");
  const [depenseSubmitting, setDepenseSubmitting] = useState(false);

  // Helper to compute date range from current period
  const computeDateRange = () => {
    const now = new Date();
    if (period === "today") {
      const startStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      return {
        startDate: startStr,
        endDate: startStr,
        shortLabel: "Aujourd'hui",
        label: `Aujourd'hui (${now.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })})`,
      };
    }
    if (period === "week") {
      const day = now.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

      const startStr = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
      const endStr = `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, "0")}-${String(sunday.getDate()).padStart(2, "0")}`;

      return {
        startDate: startStr,
        endDate: endStr,
        shortLabel: "Cette semaine",
        label: `Cette semaine (${monday.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} au ${sunday.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })})`,
      };
    }
    if (period === "month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const startStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-01`;
      const endStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;

      const monthName = start.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      const formatted = monthName.charAt(0).toUpperCase() + monthName.slice(1);
      return {
        startDate: startStr,
        endDate: endStr,
        shortLabel: "Ce mois",
        label: formatted,
      };
    }
    if (period === "select_month") {
      const [yearStr, monthStr] = (selectedMonth || currentYearMonth()).split("-");
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10); // 1-12
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);

      const startStr = `${year}-${String(month).padStart(2, "0")}-01`;
      const endStr = `${year}-${String(month).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;

      const monthName = start.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      const formatted = monthName.charAt(0).toUpperCase() + monthName.slice(1);
      return {
        startDate: startStr,
        endDate: endStr,
        shortLabel: formatted,
        label: formatted,
      };
    }
    // "all"
    return {
      startDate: null,
      endDate: null,
      shortLabel: "Toutes les dates",
      label: "Tout l'historique (Global)",
    };
  };

  const currentPeriodInfo = computeDateRange();

  const handleSelectPeriod = (id) => {
    setPeriod(id);
    if (id !== "select_month") setPeriodMenuOpen(false);
  };

  // Fetch all finance statistics and lists for the selected period
  const fetchFinanceData = async () => {
    setLoading(true);
    setError("");
    try {
      const { startDate, endDate } = computeDateRange();
      let queryUrl = "/api/Stats/finance";
      const params = [];
      if (startDate) params.push(`startDate=${startDate}`);
      if (endDate) params.push(`endDate=${endDate}`);
      if (params.length > 0) {
        queryUrl += `?${params.join("&")}`;
      }

      const res = await fetch(queryUrl);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Erreur de chargement des données financières");
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
      setError(err.message || "Erreur lors du calcul des statistiques");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceData();
  }, [period, selectedMonth]);

  // Load patients list for add versement modal
  const fetchPatientsForModal = async () => {
    setLoadingPatients(true);
    try {
      const res = await fetch("/api/patients");
      if (res.ok) {
        const list = await res.json();
        setPatientsList(list || []);
      }
    } catch (err) {
      console.error("Erreur chargement patients:", err);
    } finally {
      setLoadingPatients(false);
    }
  };

  // When patient is selected in versement modal, load patient's treatments and consultations
  const handlePatientSelectChange = async (patientId) => {
    setSelectedPatientId(patientId);
    setSelectedTraitementId("");
    setSelectedConsultationId("");
    setPatientTreatments([]);
    setPatientConsultations([]);
    setVersementMontant("");
    setVersementFormError("");

    if (!patientId) return;

    setLoadingPatientItems(true);
    try {
      const [resTr, resCons] = await Promise.all([
        fetch(`/api/traitements?patientId=${patientId}`),
        fetch(`/api/Consulter?patientId=${patientId}`),
      ]);

      let treatmentsWithRemaining = [];
      if (resTr.ok) {
        const trData = await resTr.json();
        treatmentsWithRemaining = (trData || []).filter(
          (t) =>
            t.statut !== "ANNULE" &&
            (t.resteAPayer === undefined || Number(t.resteAPayer) > 0.001)
        );
        setPatientTreatments(treatmentsWithRemaining);
      }

      let consultationsWithRemaining = [];
      if (resCons.ok) {
        const consData = await resCons.json();
        consultationsWithRemaining = (consData || [])
          .filter((c) => (Number(c.prix) || 0) > 0)
          .map((c) => {
            const prix = Number(c.prix) || 0;
            const paid = (c.paiements || []).reduce(
              (acc, p) => acc + (Number(p.montant) || 0),
              0
            );
            const reste = Math.max(0, prix - paid);
            return { ...c, prix, totalPaye: paid, resteAPayer: reste };
          })
          .filter((c) => c.resteAPayer > 0.001);
        setPatientConsultations(consultationsWithRemaining);
      }

      if (treatmentsWithRemaining.length > 0) {
        setVersementTargetType("traitement");
        setSelectedTraitementId(String(treatmentsWithRemaining[0].id));
        setVersementMontant(String(treatmentsWithRemaining[0].resteAPayer || ""));
      } else if (consultationsWithRemaining.length > 0) {
        setVersementTargetType("consultation");
        setSelectedConsultationId(String(consultationsWithRemaining[0].id));
        setVersementMontant(String(consultationsWithRemaining[0].resteAPayer || ""));
      }
    } catch (err) {
      console.error("Erreur chargement soins/consultations patient:", err);
      setVersementFormError("Erreur lors de la récupération des soins et consultations du patient.");
    } finally {
      setLoadingPatientItems(false);
    }
  };

  // ========================================================
  // VERSEMENTS ACTIONS
  // ========================================================
  const handleOpenAddVersement = () => {
    setEditingVersement(null);
    setSelectedPatientId("");
    setSelectedTraitementId("");
    setSelectedConsultationId("");
    setPatientTreatments([]);
    setPatientConsultations([]);
    setVersementTargetType("traitement");
    setVersementMontant("");
    setVersementDate(new Date().toISOString().split("T")[0]);
    setVersementNote("");
    setPatientSearchInModal("");
    setVersementFormError("");
    setVersementModalOpen(true);
    fetchPatientsForModal();
  };

  const handleOpenEditVersement = async (v) => {
    setEditingVersement(v);
    setSelectedPatientId(String(v.patientId || ""));
    setSelectedTraitementId(String(v.traitementId || ""));
    setSelectedConsultationId(String(v.consultationId || ""));
    setVersementTargetType(v.consultationId ? "consultation" : "traitement");
    setVersementMontant(String(v.montant || ""));
    const dStr = v.date
      ? new Date(v.date).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];
    setVersementDate(dStr);
    setVersementNote(v.note || "");
    setVersementFormError("");
    setVersementModalOpen(true);

    if (v.patientId) {
      setLoadingPatientItems(true);
      try {
        const [resTr, resCons] = await Promise.all([
          fetch(`/api/traitements?patientId=${v.patientId}`),
          fetch(`/api/Consulter?patientId=${v.patientId}`),
        ]);
        if (resTr.ok) {
          const trData = await resTr.json();
          setPatientTreatments(trData || []);
        }
        if (resCons.ok) {
          const consData = await resCons.json();
          const mappedCons = (consData || []).map((c) => {
            const prix = Number(c.prix) || 0;
            const paid = (c.paiements || []).reduce(
              (acc, p) => acc + (Number(p.montant) || 0),
              0
            );
            const reste = Math.max(0, prix - paid);
            return { ...c, prix, totalPaye: paid, resteAPayer: reste };
          });
          setPatientConsultations(mappedCons || []);
        }
      } catch (_) {
      } finally {
        setLoadingPatientItems(false);
      }
    }
  };

  const handleSaveVersement = async (e) => {
    e.preventDefault();
    setVersementFormError("");

    if (!editingVersement) {
      if (!selectedPatientId) {
        setVersementFormError("Veuillez sélectionner un patient.");
        return;
      }

      if (versementTargetType === "traitement" && !selectedTraitementId) {
        setVersementFormError(
          "Veuillez associer le versement à un traitement ayant un solde restant."
        );
        return;
      }

      if (versementTargetType === "consultation" && !selectedConsultationId) {
        setVersementFormError(
          "Veuillez associer le versement à une consultation ayant un solde restant."
        );
        return;
      }
    }

    const parsedMontant = parseFloat(versementMontant);
    if (isNaN(parsedMontant) || parsedMontant <= 0) {
      setVersementFormError("Le montant du versement doit être supérieur à 0 DZD.");
      return;
    }

    if (maxAllowedAmount !== undefined && parsedMontant > maxAllowedAmount + 0.001) {
      setVersementFormError(
        `Le versement (${parsedMontant.toLocaleString(
          "fr-FR"
        )} DZD) dépasse le montant maximum autorisé (${maxAllowedAmount.toLocaleString(
          "fr-FR"
        )} DZD).`
      );
      return;
    }

    setVersementSubmitting(true);
    try {
      if (editingVersement) {
        // Edit existing payment
        const res = await fetch("/api/versements", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingVersement.id,
            montant: parsedMontant,
            note: versementNote.trim() || null,
            date: versementDate
              ? new Date(versementDate).toISOString()
              : new Date().toISOString(),
          }),
        });

        const resData = await res.json();
        if (!res.ok)
          throw new Error(
            resData.error || "Erreur de modification du versement"
          );
      } else {
        // Create new payment
        const payload = {
          patientId: Number(selectedPatientId),
          montant: parsedMontant,
          note: versementNote.trim() || null,
          date: versementDate
            ? new Date(versementDate).toISOString()
            : new Date().toISOString(),
        };

        if (versementTargetType === "consultation") {
          payload.consultationId = Number(selectedConsultationId);
        } else {
          payload.traitementId = Number(selectedTraitementId);
        }

        const res = await fetch("/api/versements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const resData = await res.json();
        if (!res.ok)
          throw new Error(
            resData.error || "Erreur d'enregistrement du versement"
          );
      }

      // Close modal and refresh - NO SweetAlert
      setVersementModalOpen(false);
      setSelectedPatientId("");
      setSelectedTraitementId("");
      setSelectedConsultationId("");
      setPatientTreatments([]);
      setPatientConsultations([]);
      setVersementMontant("");
      setVersementNote("");
      setVersementDate(new Date().toISOString().split("T")[0]);
      setVersementFormError("");
      setFinanceToast(
        editingVersement
          ? "Versement modifié avec succès."
          : "Nouveau versement enregistré avec succès."
      );
      setTimeout(() => setFinanceToast(""), 3500);

      await fetchFinanceData();
    } catch (err) {
      console.error(err);
      setVersementFormError(
        err?.message || "Impossible d'enregistrer le versement."
      );
    } finally {
      setVersementSubmitting(false);
    }
  };

  const confirmDeleteVersement = async () => {
    if (!deleteVersementTargetId) return;
    setDeletingVersement(true);
    try {
      const res = await fetch(`/api/versements?id=${deleteVersementTargetId}`, {
        method: "DELETE",
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erreur lors de la suppression");

      setDeleteVersementTargetId(null);
      setFinanceToast("Le versement a été supprimé.");
      setTimeout(() => setFinanceToast(""), 3500);
      await fetchFinanceData();
    } catch (err) {
      console.error(err);
      setVersementFormError("Impossible de supprimer le versement.");
    } finally {
      setDeletingVersement(false);
    }
  };

  // ========================================================
  // DEPENSES ACTIONS
  // ========================================================
  const handleOpenAddDepense = () => {
    setEditingDepense(null);
    setDepenseMontant("");
    setDepenseDescription("");
    setDepenseDate(new Date().toISOString().split("T")[0]);
    setDepenseModalOpen(true);
  };

  const handleOpenEditDepense = (d) => {
    setEditingDepense(d);
    setDepenseMontant(String(d.montant || ""));
    setDepenseDescription(d.description || "");
    const dStr = d.date
      ? new Date(d.date).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];
    setDepenseDate(dStr);
    setDepenseModalOpen(true);
  };

  const handleSaveDepense = async (e) => {
    e.preventDefault();
    const parsedMontant = parseFloat(depenseMontant);
    if (isNaN(parsedMontant) || parsedMontant <= 0) {
      Swal.fire({
        icon: "warning",
        title: "Montant invalide",
        text: "Le montant de la dépense doit être supérieur à 0 DZD.",
        confirmButtonColor: "#e11d48",
      });
      return;
    }

    if (!depenseDescription.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Description requise",
        text: "Veuillez indiquer un motif ou une description pour cette charge.",
        confirmButtonColor: "#e11d48",
      });
      return;
    }

    setDepenseSubmitting(true);
    try {
      const isEdit = !!editingDepense;
      const url = "/api/depenses";
      const method = isEdit ? "PUT" : "POST";
      const payload = {
        montant: parsedMontant,
        description: depenseDescription.trim(),
        date: depenseDate ? new Date(depenseDate).toISOString() : new Date().toISOString(),
        ...(isEdit ? { id: editingDepense.id } : {}),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erreur lors de l'enregistrement");

      Swal.fire({
        icon: "success",
        title: isEdit ? "Dépense modifiée" : "Dépense enregistrée",
        text: isEdit
          ? "La dépense a été mise à jour avec succès."
          : "La nouvelle dépense a été ajoutée avec succès.",
        timer: 1800,
        showConfirmButton: false,
      });

      setDepenseModalOpen(false);
      fetchFinanceData();
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Erreur",
        text: err.message || "Impossible d'enregistrer la dépense.",
        confirmButtonColor: "#e11d48",
      });
    } finally {
      setDepenseSubmitting(false);
    }
  };

  const handleDeleteDepense = async (id) => {
    const confirm = await Swal.fire({
      title: "Supprimer cette dépense ?",
      text: "Cette action est irréversible et modifiera le résultat net du cabinet.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Oui, supprimer",
      cancelButtonText: "Annuler",
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/depenses?id=${id}`, {
        method: "DELETE",
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Erreur de suppression");

      Swal.fire({
        icon: "success",
        title: "Supprimée !",
        text: "La dépense a été supprimée.",
        timer: 1600,
        showConfirmButton: false,
      });

      fetchFinanceData();
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Erreur",
        text: err.message || "Impossible de supprimer la dépense.",
        confirmButtonColor: "#ef4444",
      });
    }
  };

  // ========================================================
  // FILTERED LISTS FOR DISPLAY
  // ========================================================
  const rawPaiements = data?.periodPaiementsList || [];
  const rawDepenses = data?.periodDepensesList || [];

  const filteredPaiements = useMemo(() => {
    const q = versementsSearch.trim().toLowerCase();
    if (!q) return rawPaiements;
    return rawPaiements.filter((p) => {
      const patientMatch = (p.patientNom || "").toLowerCase().includes(q);
      const descMatch = (p.traitementDesc || "").toLowerCase().includes(q);
      const noteMatch = (p.note || "").toLowerCase().includes(q);
      const montantMatch = String(p.montant || "").includes(q);
      const dateMatch = p.date
        ? new Date(p.date).toLocaleDateString("fr-FR").toLowerCase().includes(q)
        : false;
      return patientMatch || descMatch || noteMatch || montantMatch || dateMatch;
    });
  }, [rawPaiements, versementsSearch]);

  const filteredDepenses = useMemo(() => {
    const q = depensesSearch.trim().toLowerCase();
    if (!q) return rawDepenses;
    return rawDepenses.filter((d) => {
      const descMatch = (d.description || "").toLowerCase().includes(q);
      const montantMatch = String(d.montant || "").includes(q);
      const dateMatch = d.date
        ? new Date(d.date).toLocaleDateString("fr-FR").toLowerCase().includes(q)
        : false;
      return descMatch || montantMatch || dateMatch;
    });
  }, [rawDepenses, depensesSearch]);

  // Modal breakdown lists
  const modalFilteredPaiements = useMemo(() => {
    const q = profitModalSearch.trim().toLowerCase();
    if (!q) return rawPaiements;
    return rawPaiements.filter(
      (p) =>
        (p.patientNom || "").toLowerCase().includes(q) ||
        (p.traitementDesc || "").toLowerCase().includes(q) ||
        (p.note || "").toLowerCase().includes(q)
    );
  }, [rawPaiements, profitModalSearch]);

  const modalFilteredDepenses = useMemo(() => {
    const q = profitModalSearch.trim().toLowerCase();
    if (!q) return rawDepenses;
    return rawDepenses.filter((d) =>
      (d.description || "").toLowerCase().includes(q)
    );
  }, [rawDepenses, profitModalSearch]);

  // Totals for current filtered display
  const displayedPaiementsTotal = useMemo(
    () => filteredPaiements.reduce((sum, p) => sum + (Number(p.montant) || 0), 0),
    [filteredPaiements]
  );
  const displayedDepensesTotal = useMemo(
    () => filteredDepenses.reduce((sum, d) => sum + (Number(d.montant) || 0), 0),
    [filteredDepenses]
  );

  // Filtered patients for dropdown in modal: ONLY patients with remaining debt (credit)
  const modalFilteredPatients = useMemo(() => {
    let list = patientsList.filter(
      (pt) =>
        (Number(pt.detteRestante) || 0) > 0.001 ||
        (selectedPatientId && pt.id === Number(selectedPatientId))
    );
    if (patientSearchInModal.trim()) {
      const q = patientSearchInModal.toLowerCase();
      list = list.filter(
        (pt) =>
          pt.nom?.toLowerCase().includes(q) ||
          pt.telephone?.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => (a.nom || "").localeCompare(b.nom || ""));
  }, [patientsList, patientSearchInModal, selectedPatientId]);

  // Key KPI values
  const totalEncaissePeriod = Number(data?.totalEncaisse || 0);
  const totalDepensesPeriod = Number(data?.totalDepenses || 0);
  const beneficeNetPeriod = Number(
    data?.periodBenefice !== undefined
      ? data.periodBenefice
      : totalEncaissePeriod - totalDepensesPeriod
  );
  const totalFacturePeriod = Number(data?.totalBilled || 0);
  const resteARecouvrerGlobal = Number(data?.resteARecouvrer || 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-50)] via-white to-slate-50 p-3 sm:p-5 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ======================================================== */}
        {/* SUCCESS NOTIFICATION TOAST                               */}
        {/* ======================================================== */}
        {financeToast && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-sm text-emerald-800 shadow-2xs transition-all animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="font-semibold">{financeToast}</span>
            </div>
            <button
              onClick={() => setFinanceToast("")}
              className="text-emerald-600 hover:text-emerald-800 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {/* ======================================================== */}
        {/* HEADER (avec onglets, filtre de période et rafraîchir)   */}
        {/* ======================================================== */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--color-600)] text-white shadow-md">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
                Finances & Trésorerie
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-medium">
                Suivi des encaissements patients, des dépenses et de la rentabilité du cabinet
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tabs selector */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab("finance")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "finance"
                    ? "bg-white text-[var(--color-700)] shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                <span>Finance & Trésorerie</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("statistiques")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "statistiques"
                    ? "bg-white text-[var(--color-700)] shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                <span>Statistiques</span>
              </button>
            </div>

            {/* Period filter button + menu */}
            <div className="relative">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPeriodMenuOpen((v) => !v)}
                className={`rounded-xl text-sm font-semibold flex items-center gap-2 border-slate-200 ${
                  periodMenuOpen
                    ? "bg-[var(--color-50)] text-[var(--color-700)] border-[var(--color-300)]"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Filter className="w-4 h-4" />
                <span>{currentPeriodInfo.shortLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    periodMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </Button>

              {periodMenuOpen && (
                <>
                  {/* click outside to close */}
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setPeriodMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-64 z-30 bg-white rounded-xl border border-slate-200 shadow-lg p-1.5">
                    {PERIODS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPeriod(p.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                          period === p.id
                            ? "bg-[var(--color-50)] text-[var(--color-700)] font-bold"
                            : "text-slate-700 hover:bg-slate-50 font-medium"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {p.id === "select_month" && (
                            <CalendarDays className="w-3.5 h-3.5" />
                          )}
                          {p.label}
                        </span>
                        {period === p.id && <Check className="w-4 h-4" />}
                      </button>
                    ))}

                    {period === "select_month" && (
                      <div className="mt-1.5 pt-2.5 px-2 pb-1.5 border-t border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 font-medium">Mois</span>
                          <Input
                            type="month"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="w-44 text-xs py-1 h-8 rounded-lg border-slate-200"
                          />
                        </div>
                        <Button
                          size="sm"
                          onClick={() => setPeriodMenuOpen(false)}
                          className="w-full h-8 rounded-lg text-xs bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white"
                        >
                          Appliquer
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={fetchFinanceData}
              disabled={loading}
              className="rounded-xl border-slate-200 hover:bg-slate-50 text-slate-600"
              title="Rafraîchir"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* TOP SUMMARY STATS CARDS (Always visible on main page)     */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Card 1: Total Facturé */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Total Facturé
                </span>
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <CreditCard className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {loading ? (
                  <div className="h-7 w-28 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `${totalFacturePeriod.toLocaleString("fr-FR")} DZD`
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Montant des soins engagés
            </p>
          </motion.div>

          {/* Card 2: Total Encaissé */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.04 }}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Total Encaissé
                </span>
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-700">
                {loading ? (
                  <div className="h-7 w-28 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `+${totalEncaissePeriod.toLocaleString("fr-FR")} DZD`
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {data?.periodPaiementsCount || 0} versement(s) sur la période
            </p>
          </motion.div>

          {/* Card 3: Total Dépenses */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.08 }}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-rose-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                  Total Dépenses
                </span>
                <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-rose-700">
                {loading ? (
                  <div className="h-7 w-28 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `-${totalDepensesPeriod.toLocaleString("fr-FR")} DZD`
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {data?.periodDepensesCount || 0} charge(s) du cabinet
            </p>
          </motion.div>

          {/* Card 4: Bénéfice Net (Clickable Modal) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.12 }}
            onClick={() => setProfitModalOpen(true)}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-300 shadow-sm hover:shadow-md hover:border-emerald-400 hover:ring-2 hover:ring-emerald-200/50 transition-all cursor-pointer relative overflow-hidden group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  Bénéfice Net
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                      beneficeNetPeriod >= 0
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {beneficeNetPeriod >= 0 ? "Positif" : "Déficit"}
                  </span>
                </span>
                <div className="p-2 rounded-xl bg-emerald-600 text-white group-hover:scale-105 transition-transform shadow-xs">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <div
                className={`text-xl sm:text-2xl font-extrabold ${
                  beneficeNetPeriod >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {loading ? (
                  <div className="h-7 w-28 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `${beneficeNetPeriod.toLocaleString("fr-FR")} DZD`
                )}
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 group-hover:text-emerald-700 font-semibold transition-colors">
              <span>Voir le détail</span>
              <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </motion.div>

          {/* Card 5: Reste à Recouvrer */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.16 }}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Reste à Recouvrer
                </span>
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                  <AlertCircle className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-amber-800">
                {loading ? (
                  <div className="h-7 w-28 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `${resteARecouvrerGlobal.toLocaleString("fr-FR")} DZD`
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Crédits patients globaux en attente
            </p>
          </motion.div>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: FINANCE & TRÉSORERIE (SIDE-BY-SIDE COLUMNS)       */}
        {/* ======================================================== */}
        {activeTab === "finance" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* ---------------------------------------------------- */}
            {/* LEFT COLUMN: VERSEMENTS (PATIENT PAYMENTS)           */}
            {/* ---------------------------------------------------- */}
            <Card className="rounded-2xl border-slate-200/90 shadow-sm bg-white overflow-hidden flex flex-col">
              <CardHeader className="p-4 pb-3 border-b border-slate-100 bg-gradient-to-r from-emerald-50/70 to-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                        Versements & Encaissements
                       
                      </CardTitle>
                    
                    </div>
                  </div>

                  {/* Add Versement Button */}
                  <Button
                    onClick={handleOpenAddVersement}
                    size="sm"
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-1.5 text-xs font-semibold self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    Nouveau versement
                  </Button>
                </div>

                {/* Search bar */}
                <div className="relative mt-3">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder="Filtrer par patient, traitement, note ou montant..."
                    value={versementsSearch}
                    onChange={(e) => setVersementsSearch(e.target.value)}
                    className="pl-9 pr-8 text-xs h-9 rounded-xl border-slate-200 bg-white"
                  />
                  {versementsSearch && (
                    <button
                      type="button"
                      onClick={() => setVersementsSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </CardHeader>

              {/* Scrollable Table Container */}
              <div className="relative flex flex-col h-[520px]">
                <div className="overflow-y-auto overflow-x-auto flex-1 scroll-smooth">
                  <Table>
                    <TableHeader className="sticky top-0 bg-slate-50/95 backdrop-blur-xs z-10 border-b border-slate-200 shadow-xs">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-bold text-slate-600 uppercase py-2.5 w-[95px]">
                          Date
                        </TableHead>
                        <TableHead className="text-xs font-bold text-slate-600 uppercase py-2.5">
                          Patient & Acte
                        </TableHead>
                        <TableHead className="text-right text-xs font-bold text-slate-600 uppercase py-2.5 w-[120px]">
                          Montant
                        </TableHead>
                        <TableHead className="text-right text-xs font-bold text-slate-600 uppercase py-2.5 w-[75px]">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {loading ? (
                        Array.from({ length: 6 }).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell><div className="h-4 bg-slate-100 animate-pulse rounded w-16" /></TableCell>
                            <TableCell><div className="h-4 bg-slate-100 animate-pulse rounded w-36" /></TableCell>
                            <TableCell className="text-right"><div className="h-4 bg-slate-100 animate-pulse rounded w-20 ml-auto" /></TableCell>
                            <TableCell className="text-right"><div className="h-4 bg-slate-100 animate-pulse rounded w-12 ml-auto" /></TableCell>
                          </TableRow>
                        ))
                      ) : filteredPaiements.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="h-80 text-center py-10">
                            <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                              <div className="p-3 bg-emerald-50 rounded-full border border-emerald-100">
                                <DollarSign className="w-7 h-7 text-emerald-400" />
                              </div>
                              <div className="text-sm font-semibold text-slate-700">
                                Aucun versement trouvé
                              </div>
                              <p className="text-xs text-slate-400 max-w-xs">
                                {versementsSearch
                                  ? "Aucun résultat ne correspond à votre filtre de recherche."
                                  : "Aucun versement n'a été enregistré pour cette période."}
                              </p>
                              <Button
                                size="sm"
                                onClick={handleOpenAddVersement}
                                className="mt-2 text-xs rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                Encaisser un versement
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredPaiements.map((pmt) => (
                          <TableRow
                            key={pmt.id}
                            className="hover:bg-slate-50/80 transition-colors group"
                          >
                            <TableCell className="text-xs font-medium text-slate-600 align-top py-3">
                              {pmt.date
                                ? new Date(pmt.date).toLocaleDateString("fr-FR", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                  })
                                : "—"}
                            </TableCell>

                            <TableCell className="align-top py-3">
                              <div className="space-y-0.5">
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <span>{pmt.patientNom}</span>
                                  {pmt.patientTelephone && (
                                    <span className="text-[10px] text-slate-400 font-normal">
                                      · {pmt.patientTelephone}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1">
                                  {pmt.type === "consultation" || pmt.consultationId ? (
                                    <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.2 rounded font-bold">
                                      Consultation
                                    </span>
                                  ) : (
                                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 rounded font-bold">
                                      Soin
                                    </span>
                                  )}
                                  {pmt.traitementDesc && (
                                    <span className="text-slate-600 font-medium truncate max-w-[170px]">
                                      {pmt.traitementDesc}
                                    </span>
                                  )}
                                  {pmt.dent && (
                                    <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-semibold">
                                      D{pmt.dent}
                                    </span>
                                  )}
                                </div>
                                {pmt.note && (
                                  <div className="text-[10px] text-slate-400 italic line-clamp-1">
                                    {pmt.note}
                                  </div>
                                )}
                              </div>
                            </TableCell>

                            <TableCell className="text-right align-top py-3">
                              <span className="text-xs font-extrabold text-emerald-700 whitespace-nowrap">
                                +{Number(pmt.montant).toLocaleString("fr-FR")} DZD
                              </span>
                            </TableCell>

                            <TableCell className="text-right align-top py-3">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleOpenEditVersement(pmt)}
                                  className="h-7 w-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                  title="Modifier"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteVersementTargetId(pmt.id)}
                                  className="h-7 w-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pinned Card Footer */}
                <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-medium shrink-0">
                  <span>
                    Affichage : <strong className="text-slate-800">{filteredPaiements.length}</strong> versement(s)
                  </span>
                  <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    +{displayedPaiementsTotal.toLocaleString("fr-FR")} DZD
                  </span>
                </div>
              </div>
            </Card>

            {/* ---------------------------------------------------- */}
            {/* RIGHT COLUMN: DÉPENSES (EXPENSES)                    */}
            {/* ---------------------------------------------------- */}
            <Card className="rounded-2xl border-slate-200/90 shadow-sm bg-white overflow-hidden flex flex-col">
              <CardHeader className="p-4 pb-3 border-b border-slate-100 bg-gradient-to-r from-rose-50/70 to-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                        Dépenses & Charges
                       
                      </CardTitle>
                   
                    </div>
                  </div>

                  {/* Add Depense Button */}
                  <Button
                    onClick={handleOpenAddDepense}
                    size="sm"
                    className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 text-xs font-semibold self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    Nouvelle dépense
                  </Button>
                </div>

                {/* Search bar */}
                <div className="relative mt-3">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder="Filtrer par motif, description ou montant..."
                    value={depensesSearch}
                    onChange={(e) => setDepensesSearch(e.target.value)}
                    className="pl-9 pr-8 text-xs h-9 rounded-xl border-slate-200 bg-white"
                  />
                  {depensesSearch && (
                    <button
                      type="button"
                      onClick={() => setDepensesSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </CardHeader>

              {/* Scrollable Table Container */}
              <div className="relative flex flex-col h-[520px]">
                <div className="overflow-y-auto overflow-x-auto flex-1 scroll-smooth">
                  <Table>
                    <TableHeader className="sticky top-0 bg-slate-50/95 backdrop-blur-xs z-10 border-b border-slate-200 shadow-xs">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-bold text-slate-600 uppercase py-2.5 w-[95px]">
                          Date
                        </TableHead>
                        <TableHead className="text-xs font-bold text-slate-600 uppercase py-2.5">
                          Description / Motif
                        </TableHead>
                        <TableHead className="text-right text-xs font-bold text-slate-600 uppercase py-2.5 w-[120px]">
                          Montant
                        </TableHead>
                        <TableHead className="text-right text-xs font-bold text-slate-600 uppercase py-2.5 w-[75px]">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {loading ? (
                        Array.from({ length: 6 }).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell><div className="h-4 bg-slate-100 animate-pulse rounded w-16" /></TableCell>
                            <TableCell><div className="h-4 bg-slate-100 animate-pulse rounded w-36" /></TableCell>
                            <TableCell className="text-right"><div className="h-4 bg-slate-100 animate-pulse rounded w-20 ml-auto" /></TableCell>
                            <TableCell className="text-right"><div className="h-4 bg-slate-100 animate-pulse rounded w-12 ml-auto" /></TableCell>
                          </TableRow>
                        ))
                      ) : filteredDepenses.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="h-80 text-center py-10">
                            <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                              <div className="p-3 bg-rose-50 rounded-full border border-rose-100">
                                <Receipt className="w-7 h-7 text-rose-400" />
                              </div>
                              <div className="text-sm font-semibold text-slate-700">
                                Aucune dépense trouvée
                              </div>
                              <p className="text-xs text-slate-400 max-w-xs">
                                {depensesSearch
                                  ? "Aucune dépense ne correspond à votre filtre de recherche."
                                  : "Aucune charge enregistrée pour cette période."}
                              </p>
                              <Button
                                size="sm"
                                onClick={handleOpenAddDepense}
                                className="mt-2 text-xs rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
                              >
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                Ajouter une charge
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredDepenses.map((dep) => (
                          <TableRow
                            key={dep.id}
                            className="hover:bg-slate-50/80 transition-colors group"
                          >
                            <TableCell className="text-xs font-medium text-slate-600 align-top py-3">
                              {dep.date
                                ? new Date(dep.date).toLocaleDateString("fr-FR", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                  })
                                : "—"}
                            </TableCell>

                            <TableCell className="align-top py-3">
                              <div className="text-xs font-bold text-slate-800 line-clamp-2">
                                {dep.description}
                              </div>
                            </TableCell>

                            <TableCell className="text-right align-top py-3">
                              <span className="text-xs font-extrabold text-rose-700 whitespace-nowrap">
                                -{Number(dep.montant).toLocaleString("fr-FR")} DZD
                              </span>
                            </TableCell>

                            <TableCell className="text-right align-top py-3">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleOpenEditDepense(dep)}
                                  className="h-7 w-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                  title="Modifier"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteDepense(dep.id)}
                                  className="h-7 w-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pinned Card Footer */}
                <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-medium shrink-0">
                  <span>
                    Affichage : <strong className="text-slate-800">{filteredDepenses.length}</strong> dépense(s)
                  </span>
                  <span className="font-extrabold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                    -{displayedDepensesTotal.toLocaleString("fr-FR")} DZD
                  </span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: STATISTIQUES (CHARTS & DETAILED INDICATORS)       */}
        {/* ======================================================== */}
        {activeTab === "statistiques" && (
          <div className="space-y-6">
            {/* Section 1: Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Chart 1: Évolution mensuelle des encaissements & charges */}
              <Card className="lg:col-span-2 rounded-2xl border-slate-200 shadow-sm overflow-hidden bg-white">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-600" />
                        Évolution Mensuelle : Encaissements vs Charges
                      </CardTitle>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tendance de la trésorerie sur les 6 derniers mois
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                        <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                        Encaissements
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-rose-700">
                        <span className="w-3 h-3 rounded-full bg-rose-400 inline-block" />
                        Dépenses
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 pb-2">
                  <div className="h-72 w-full">
                    {loading ? (
                      <div className="h-full w-full bg-slate-50 animate-pulse rounded-xl" />
                    ) : (data?.activitePaiements || []).length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={data.activitePaiements}
                          margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="colorRevenuStats" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#059669" stopOpacity={0.7} />
                              <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorDepenseStats" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#e11d48" stopOpacity={0.6} />
                              <stop offset="95%" stopColor="#e11d48" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                          />
                          <Tooltip
                            formatter={(val, name) => [
                              `${Number(val).toLocaleString("fr-FR")} DZD`,
                              name === "montant" ? "Encaissements" : "Dépenses",
                            ]}
                            contentStyle={{
                              borderRadius: "12px",
                              boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                              border: "none",
                              fontSize: "12px",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="montant"
                            name="montant"
                            stroke="#059669"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#colorRevenuStats)"
                          />
                          <Area
                            type="monotone"
                            dataKey="depenses"
                            name="depenses"
                            stroke="#e11d48"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorDepenseStats)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">
                        Aucune donnée d'évolution disponible.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Chart 2: Top Soins Dentaires par CA */}
              <Card className="rounded-2xl border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between bg-white">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Top Actes par Chiffre d'Affaires
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prestations générant le plus de revenus
                  </p>
                </CardHeader>

                <CardContent className="pt-4 space-y-3.5 flex-1 overflow-y-auto max-h-[300px]">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-10 bg-slate-50 animate-pulse rounded-xl" />
                    ))
                  ) : (data?.topTraitements || []).length > 0 ? (
                    data.topTraitements.map((item, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 truncate max-w-[170px]">
                            {item.description}
                          </span>
                          <span className="font-bold text-slate-800">
                            {Number(item.revenuTotal).toLocaleString("fr-FR")} DZD
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{item.count} séance(s) réalisée(s)</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[var(--color-500)] to-[var(--color-600)] rounded-full"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (item.revenuTotal /
                                    (data.topTraitements[0]?.revenuTotal || 1)) *
                                    100
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-10">
                      Aucun soin enregistré pour le moment.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Section 2: Tables Row (Top Débiteurs & Flux récents) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Table 1: Crédits Patients à Recouvrer (Top Débiteurs) */}
              <Card className="rounded-2xl border-slate-200 shadow-sm overflow-hidden bg-white flex flex-col">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    Crédits Patients à Recouvrer (Top Débiteurs)
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Patients avec le solde débiteur le plus important
                  </p>
                </CardHeader>

                <div className="overflow-y-auto max-h-[360px] divide-y divide-slate-100">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="p-4 flex items-center justify-between animate-pulse">
                        <div className="h-4 w-32 bg-slate-100 rounded" />
                        <div className="h-4 w-20 bg-slate-100 rounded" />
                      </div>
                    ))
                  ) : (data?.patientsDebiteurs || []).length > 0 ? (
                    data.patientsDebiteurs.map((deb) => (
                      <div
                        key={deb.patientId}
                        className="p-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-xl bg-rose-50 text-rose-700">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-xs text-slate-800">
                              {deb.nom}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Total soins : {Number(deb.totalDu).toLocaleString("fr-FR")} DZD · Payé :{" "}
                              {Number(deb.totalPaye).toLocaleString("fr-FR")} DZD
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800">
                            {Number(deb.reste).toLocaleString("fr-FR")} DZD
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-400">
                      🎉 Aucun crédit impayé ! Tous les patients sont à jour.
                    </div>
                  )}
                </div>
              </Card>

              {/* Table 2: Flux des Récents Versements */}
              <Card className="rounded-2xl border-slate-200 shadow-sm overflow-hidden bg-white flex flex-col">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    Derniers Versements Encaissés
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Historique chronologique des encaissements récents
                  </p>
                </CardHeader>

                <div className="overflow-y-auto max-h-[360px] divide-y divide-slate-100">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="p-4 flex items-center justify-between animate-pulse">
                        <div className="h-4 w-32 bg-slate-100 rounded" />
                        <div className="h-4 w-20 bg-slate-100 rounded" />
                      </div>
                    ))
                  ) : (data?.recentVersements || []).length > 0 ? (
                    data.recentVersements.map((pmt) => (
                      <div
                        key={pmt.id}
                        className="p-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                            <DollarSign className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-xs text-slate-800">
                              {pmt.patientNom}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                              <span>{pmt.traitementDesc}</span>
                              {pmt.dent && (
                                <span className="bg-slate-100 px-1 py-0.2 rounded text-[10px]">
                                  Dent {pmt.dent}
                                </span>
                              )}
                              <span>·</span>
                              <span>
                                {pmt.date ? new Date(pmt.date).toLocaleDateString("fr-FR") : "—"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-700">
                            +{Number(pmt.montant).toLocaleString("fr-FR")} DZD
                          </span>
                          {pmt.note && (
                            <div className="text-[10px] text-slate-400 max-w-[130px] truncate">
                              {pmt.note}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Aucun versement récent enregistré.
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Section 3: Indicateurs & Rentabilité */}
            <Card className="rounded-2xl border-slate-200 shadow-sm bg-gradient-to-r from-slate-50 via-white to-emerald-50/40 p-5">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-emerald-600" />
                    Synthèse de Rentabilité — {currentPeriodInfo.label}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Calcul instantané du bénéfice net d'exploitation selon la période filtrée
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-emerald-700 font-bold shadow-xs">
                    Revenus : +{totalEncaissePeriod.toLocaleString("fr-FR")} DZD
                  </div>
                  <span className="text-slate-400 font-bold">−</span>
                  <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-rose-700 font-bold shadow-xs">
                    Dépenses : -{totalDepensesPeriod.toLocaleString("fr-FR")} DZD
                  </div>
                  <span className="text-slate-400 font-bold">=</span>
                  <div
                    className={`px-3.5 py-1.5 rounded-xl font-black text-white shadow-sm ${
                      beneficeNetPeriod >= 0
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600"
                        : "bg-gradient-to-r from-rose-600 to-red-600"
                    }`}
                  >
                    Bénéfice Net : {beneficeNetPeriod.toLocaleString("fr-FR")} DZD
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL 1: DÉTAIL DU BÉNÉFICE NET                          */}
        {/* ======================================================== */}
        <Dialog open={profitModalOpen} onOpenChange={setProfitModalOpen}>
          <DialogContent className="w-[96vw] max-w-5xl sm:max-w-5xl max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl border-slate-200 shadow-2xl">
            <DialogHeader className="p-5 pb-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                      <Wallet className="w-5 h-5" />
                    </span>
                    Détail du Bénéfice Net — {currentPeriodInfo.label}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 mt-1">
                    Récapitulatif des encaissements perçus et des charges d'exploitation
                  </DialogDescription>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-full lg:w-64">
                    <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <Input
                      type="text"
                      placeholder="Filtrer ce détail..."
                      value={profitModalSearch}
                      onChange={(e) => setProfitModalSearch(e.target.value)}
                      className="h-9 text-xs pr-9 bg-white border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Summary 3 Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-xs">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span className="flex items-center gap-1.5 text-emerald-700">
                      <TrendingUp className="w-3.5 h-3.5" />
                      Revenus Encaissés
                    </span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                      {rawPaiements.length} versement(s)
                    </span>
                  </div>
                  <div className="text-lg font-extrabold text-emerald-700 mt-1.5">
                    +{totalEncaissePeriod.toLocaleString("fr-FR")} DZD
                  </div>
                </div>

                <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-xs">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span className="flex items-center gap-1.5 text-rose-700">
                      <TrendingDown className="w-3.5 h-3.5" />
                      Dépenses du Cabinet
                    </span>
                    <span className="text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full font-bold">
                      {rawDepenses.length} dépense(s)
                    </span>
                  </div>
                  <div className="text-lg font-extrabold text-rose-700 mt-1.5">
                    -{totalDepensesPeriod.toLocaleString("fr-FR")} DZD
                  </div>
                </div>

                <div
                  className={`p-3.5 rounded-xl shadow-xs text-white ${
                    beneficeNetPeriod >= 0
                      ? "bg-gradient-to-br from-emerald-600 to-teal-700"
                      : "bg-gradient-to-br from-rose-600 to-red-700"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-white/90">
                    <span>Bénéfice Net</span>
                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">
                      {beneficeNetPeriod >= 0 ? "Bénéficiaire" : "Déficit"}
                    </span>
                  </div>
                  <div className="text-lg font-black mt-1.5">
                    {beneficeNetPeriod.toLocaleString("fr-FR")} DZD
                  </div>
                </div>
              </div>
            </DialogHeader>

            {/* Modal Body: Two columns of items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left: Versements list */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="py-2.5 px-3 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between text-xs font-bold text-emerald-800">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      Versements reçus ({modalFilteredPaiements.length})
                    </span>
                    <span>+{totalEncaissePeriod.toLocaleString("fr-FR")} DZD</span>
                  </div>
                  <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto p-2 space-y-1">
                    {modalFilteredPaiements.length > 0 ? (
                      modalFilteredPaiements.map((pmt) => (
                        <li
                          key={pmt.id}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-800">{pmt.patientNom}</div>
                            <div className="text-[11px] text-slate-400">
                              {pmt.traitementDesc || "Versement libre"}{" "}
                              {pmt.date && `· ${new Date(pmt.date).toLocaleDateString("fr-FR")}`}
                            </div>
                          </div>
                          <div className="font-bold text-emerald-700">
                            +{Number(pmt.montant).toLocaleString("fr-FR")} DZD
                          </div>
                        </li>
                      ))
                    ) : (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Aucun versement trouvé
                      </div>
                    )}
                  </ul>
                </div>

                {/* Right: Dépenses list */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="py-2.5 px-3 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between text-xs font-bold text-rose-800">
                    <span className="flex items-center gap-1.5">
                      <Receipt className="w-4 h-4 text-rose-600" />
                      Dépenses du cabinet ({modalFilteredDepenses.length})
                    </span>
                    <span>-{totalDepensesPeriod.toLocaleString("fr-FR")} DZD</span>
                  </div>
                  <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto p-2 space-y-1">
                    {modalFilteredDepenses.length > 0 ? (
                      modalFilteredDepenses.map((dep) => (
                        <li
                          key={dep.id}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-800">{dep.description}</div>
                            <div className="text-[11px] text-slate-400">
                              {dep.date && new Date(dep.date).toLocaleDateString("fr-FR")}
                            </div>
                          </div>
                          <div className="font-bold text-rose-700">
                            -{Number(dep.montant).toLocaleString("fr-FR")} DZD
                          </div>
                        </li>
                      ))
                    ) : (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Aucune dépense trouvée
                      </div>
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <DialogFooter className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setProfitModalOpen(false)}
                className="rounded-xl text-xs border-slate-300 text-slate-700"
              >
                Fermer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ======================================================== */}
        {/* MODAL 2: NOUVEAU VERSEMENT (STYLE DU PATIENT)            */}
        {/* ======================================================== */}
        <Dialog open={versementModalOpen} onOpenChange={setVersementModalOpen}>
          <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white dark:bg-card border border-[var(--color-100)] dark:border-border shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-[var(--color-700)] dark:text-[var(--color-300)] flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[var(--color-600)]" />
                {editingVersement ? "Modifier le versement" : "Nouveau versement"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-muted-foreground">
                {selectedPatient ? (
                  <>
                    Enregistrer un paiement pour le patient{" "}
                    <strong className="text-slate-800 dark:text-foreground">
                      {selectedPatient.nom}
                    </strong>
                    .
                  </>
                ) : (
                  "Enregistrer un versement patient associé à un traitement."
                )}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveVersement} className="space-y-4 mt-3">
              {/* Inline Error Banner */}
              {versementFormError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{versementFormError}</span>
                </div>
              )}

              {/* Patient Selector (when adding) */}
              {/* Patient Selector (when adding) */}
              {!editingVersement && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[var(--color-700)] dark:text-[var(--color-300)] uppercase tracking-wider">
                      Patient *
                    </label>
                    {loadingPatients && (
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin text-[var(--color-600)]" />
                        Chargement des patients...
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        type="text"
                        placeholder="Rechercher par nom ou téléphone..."
                        value={patientSearchInModal}
                        onChange={(e) => setPatientSearchInModal(e.target.value)}
                        className="pl-8 text-xs h-9 rounded-xl border-[var(--color-200)] bg-white"
                      />
                    </div>
                    <select
                      value={selectedPatientId}
                      onChange={(e) => handlePatientSelectChange(e.target.value)}
                      required
                      className="w-full h-11 px-3 rounded-xl border border-[var(--color-200)] dark:border-border bg-white dark:bg-card text-foreground focus:ring-2 focus:ring-[var(--color-400)] focus:border-[var(--color-500)] text-sm outline-none transition-all"
                    >
                      <option value="">
                        {modalFilteredPatients.length > 0
                          ? "Sélectionner un patient avec solde impayé..."
                          : "Aucun patient avec solde impayé"}
                      </option>
                      {modalFilteredPatients.map((pt) => {
                        const debt = Number(pt.detteRestante) || 0;
                        return (
                          <option key={pt.id} value={pt.id}>
                            {pt.nom} {pt.telephone ? `(${pt.telephone})` : ""} — Dette : {debt.toLocaleString("fr-FR")} DZD
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              )}

              {/* Patient Items Loading Indicator */}
              {!editingVersement && selectedPatientId && loadingPatientItems && (
                <div className="p-4 bg-slate-50 dark:bg-muted/40 border border-slate-200 dark:border-border rounded-xl flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--color-600)]" />
                  <span>Chargement des soins et consultations du patient...</span>
                </div>
              )}

              {/* Patient Has No Outstanding Debt Banner */}
              {!editingVersement && selectedPatientId && !loadingPatientItems && patientTreatments.length === 0 && patientConsultations.length === 0 && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-semibold">Compte entièrement soldé</p>
                    <p className="text-emerald-700">Ce patient n'a aucun soin ni consultation en attente de paiement.</p>
                  </div>
                </div>
              )}

              {/* Selector Soin vs Consultation */}
              {!editingVersement && selectedPatientId && !loadingPatientItems && (patientTreatments.length > 0 || patientConsultations.length > 0) && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-700)] dark:text-[var(--color-300)] uppercase tracking-wider mb-1.5">
                    Type de versement *
                  </label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => {
                        setVersementTargetType("traitement");
                        setVersementFormError("");
                        if (patientTreatments.length > 0) {
                          setSelectedTraitementId(String(patientTreatments[0].id));
                          setVersementMontant(String(patientTreatments[0].resteAPayer || ""));
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                        versementTargetType === "traitement"
                          ? "border-[var(--color-600)] bg-[var(--color-50)] text-[var(--color-800)] shadow-2xs"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Activity size={14} />
                      Soin dentaire
                      {patientTreatments.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800">
                          {patientTreatments.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setVersementTargetType("consultation");
                        setVersementFormError("");
                        if (patientConsultations.length > 0) {
                          setSelectedConsultationId(String(patientConsultations[0].id));
                          setVersementMontant(String(patientConsultations[0].resteAPayer || ""));
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                        versementTargetType === "consultation"
                          ? "border-indigo-600 bg-indigo-50 text-indigo-900 shadow-2xs"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Stethoscope size={14} />
                      Consultation
                      {patientConsultations.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800">
                          {patientConsultations.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {versementTargetType === "traitement" ? (
                    <div>
                      <label className="block text-xs font-semibold text-[var(--color-700)] dark:text-[var(--color-300)] uppercase tracking-wider mb-1.5">
                        Associer à un traitement *
                      </label>
                      {patientTreatments.length === 0 ? (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600" />
                          <span>Ce patient n'a aucun traitement en cours avec un solde restant à payer.</span>
                        </div>
                      ) : (
                        <select
                          value={selectedTraitementId}
                          onChange={(e) => {
                            const newId = e.target.value;
                            setSelectedTraitementId(newId);
                            setVersementFormError("");
                            const tr = patientTreatments.find((item) => item.id === Number(newId));
                            if (tr) setVersementMontant(String(tr.resteAPayer || ""));
                          }}
                          required
                          className="w-full h-11 px-3 rounded-xl border border-[var(--color-200)] dark:border-border bg-white dark:bg-card text-foreground focus:ring-2 focus:ring-[var(--color-400)] focus:border-[var(--color-500)] text-sm outline-none transition-all"
                        >
                          <option value="">Sélectionner un traitement...</option>
                          {patientTreatments.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.description} {t.dent ? `(Dent ${t.dent})` : ""} — Reste : {(t.resteAPayer || 0).toLocaleString("fr-FR")} DZD
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-1.5">
                        Associer à une consultation médicale *
                      </label>
                      {patientConsultations.length === 0 ? (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600" />
                          <span>Toutes les consultations de ce patient sont intégralement réglées.</span>
                        </div>
                      ) : (
                        <select
                          value={selectedConsultationId}
                          onChange={(e) => {
                            const newId = e.target.value;
                            setSelectedConsultationId(newId);
                            setVersementFormError("");
                            const c = patientConsultations.find((item) => item.id === Number(newId));
                            if (c) setVersementMontant(String(c.resteAPayer || ""));
                          }}
                          required
                          className="w-full h-11 px-3 rounded-xl border border-indigo-200 dark:border-border bg-white dark:bg-card text-foreground focus:ring-2 focus:ring-indigo-400 text-sm outline-none transition-all"
                        >
                          <option value="">Sélectionner une consultation...</option>
                          {patientConsultations.map((c) => (
                            <option key={c.id} value={c.id}>
                              Séance du {new Date(c.createdAt).toLocaleDateString("fr-FR")} ({c.motifDeConsultation || "Générale"}) — Reste : {(c.resteAPayer || 0).toLocaleString("fr-FR")} DZD
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Montant du versement */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[var(--color-700)] dark:text-[var(--color-300)] uppercase tracking-wider">
                    Montant du versement (DZD) *
                  </label>
                  {versementTargetType === "traitement" && selectedTraitement && (selectedTraitement.resteAPayer || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => setVersementMontant(String(selectedTraitement.resteAPayer))}
                      className="text-[11px] font-bold text-[var(--color-600)] hover:text-[var(--color-800)] hover:underline"
                    >
                      Payer la totalité ({(selectedTraitement.resteAPayer || 0).toLocaleString("fr-FR")} DZD)
                    </button>
                  )}
                  {versementTargetType === "consultation" && selectedConsultation && (selectedConsultation.resteAPayer || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => setVersementMontant(String(selectedConsultation.resteAPayer))}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                    >
                      Payer la totalité ({(selectedConsultation.resteAPayer || 0).toLocaleString("fr-FR")} DZD)
                    </button>
                  )}
                </div>
                <Input
                  type="number"
                  step="0.01"
                  required
                  max={maxAllowedAmount}
                  value={versementMontant}
                  onChange={(e) => {
                    setVersementMontant(e.target.value);
                    setVersementFormError("");
                  }}
                  placeholder="Ex: 5000"
                  className="h-11 rounded-xl text-base font-semibold border-[var(--color-200)] dark:border-border focus:ring-2 focus:ring-[var(--color-400)] focus:border-[var(--color-500)] bg-white dark:bg-card text-foreground"
                />
                {maxAllowedAmount !== undefined && parseFloat(versementMontant) > maxAllowedAmount + 0.001 && (
                  <p className="text-[11px] text-red-600 font-medium mt-1">
                    ⚠️ Le versement dépasse le solde restant autorisé ({maxAllowedAmount.toLocaleString("fr-FR")} DZD).
                  </p>
                )}
              </div>

              {/* Date & Note : Affiché uniquement lors de la modification (Edit) */}
              {editingVersement && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--color-700)] dark:text-[var(--color-300)] uppercase tracking-wider mb-1.5">
                      Date
                    </label>
                    <Input
                      type="date"
                      value={versementDate}
                      onChange={(e) => setVersementDate(e.target.value)}
                      className="h-11 rounded-xl border-[var(--color-200)] dark:border-border focus:ring-2 focus:ring-[var(--color-400)] focus:border-[var(--color-500)] bg-white dark:bg-card text-foreground text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--color-700)] dark:text-[var(--color-300)] uppercase tracking-wider mb-1.5">
                      Note / Référence
                    </label>
                    <Input
                      type="text"
                      value={versementNote}
                      onChange={(e) => setVersementNote(e.target.value)}
                      placeholder="Ex: Espèces, Virement..."
                      className="h-11 rounded-xl border-[var(--color-200)] dark:border-border focus:ring-2 focus:ring-[var(--color-400)] focus:border-[var(--color-500)] bg-white dark:bg-card text-foreground text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Footer */}
              <DialogFooter className="mt-6 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVersementModalOpen(false)}
                  className="rounded-xl border-slate-300 dark:border-border text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-muted"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={
                    versementSubmitting ||
                    loadingPatientItems ||
                    !versementMontant ||
                    parseFloat(versementMontant) <= 0 ||
                    (!editingVersement && (
                      !selectedPatientId ||
                      (versementTargetType === "traitement" && (!selectedTraitementId || patientTreatments.length === 0)) ||
                      (versementTargetType === "consultation" && (!selectedConsultationId || patientConsultations.length === 0))
                    )) ||
                    (maxAllowedAmount !== undefined && parseFloat(versementMontant) > maxAllowedAmount + 0.001)
                  }
                  className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white font-medium rounded-xl shadow-md flex items-center gap-2"
                >
                  {versementSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enregistrement...
                    </>
                  ) : editingVersement ? (
                    "Modifier le versement"
                  ) : (
                    "Valider le versement"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* ======================================================== */}
        {/* MODAL SUPPRESSION VERSEMENT (SHADCN SANS SWEETALERT)     */}
        {/* ======================================================== */}
        <Dialog
          open={Boolean(deleteVersementTargetId)}
          onOpenChange={(open) => !open && setDeleteVersementTargetId(null)}
        >
          <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white border border-[var(--color-100)] shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-600" />
                Supprimer ce versement ?
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-600 mt-2">
                Cette action recalculera la dette du patient et la trésorerie du cabinet. Le montant sera déduit des paiements enregistrés.
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="mt-5 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteVersementTargetId(null)}
                disabled={deletingVersement}
                className="rounded-xl border-slate-300"
              >
                Annuler
              </Button>
              <Button
                type="button"
                onClick={confirmDeleteVersement}
                disabled={deletingVersement}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5"
              >
                {deletingVersement ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  "Confirmer la suppression"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ======================================================== */}
        {/* MODAL 3: AJOUTER / MODIFIER UNE DÉPENSE                  */}
        {/* ======================================================== */}
        <Dialog open={depenseModalOpen} onOpenChange={setDepenseModalOpen}>
          <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white shadow-xl">
            <DialogHeader>
              <div className="flex items-center gap-2.5 mb-1">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
                  <Receipt className="w-5 h-5" />
                </div>
                <DialogTitle className="text-lg font-bold text-slate-800">
                  {editingDepense ? "Modifier la dépense" : "Nouvelle dépense"}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-500">
                {editingDepense
                  ? "Modifiez les informations de la charge enregistrée."
                  : "Saisissez les détails de la dépense engagée pour le cabinet."}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveDepense} className="space-y-4 pt-2">
              {/* Montant */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  Montant (DZD) <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    type="number"
                    step="any"
                    min="1"
                    required
                    placeholder="Ex: 8500"
                    value={depenseMontant}
                    onChange={(e) => setDepenseMontant(e.target.value)}
                    className="rounded-xl border-slate-200 text-sm pr-12 focus:ring-1 focus:ring-rose-500"
                    autoFocus
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    DZD
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  Description / Motif <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="text"
                  required
                  placeholder="Ex: Consommables dentaires, Prothésiste, Loyer..."
                  value={depenseDescription}
                  onChange={(e) => setDepenseDescription(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs focus:ring-1 focus:ring-rose-500"
                />
              </div>

              {/* Date */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  Date de la dépense <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  required
                  value={depenseDate}
                  onChange={(e) => setDepenseDate(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <DialogFooter className="pt-2 gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDepenseModalOpen(false)}
                  disabled={depenseSubmitting}
                  className="rounded-xl text-xs border-slate-200"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={depenseSubmitting}
                  className="rounded-xl text-xs bg-rose-600 hover:bg-rose-700 text-white shadow font-semibold"
                >
                  {depenseSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                      Enregistrement...
                    </>
                  ) : editingDepense ? (
                    "Modifier la dépense"
                  ) : (
                    "Ajouter la dépense"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}