"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  CreditCard,
  Plus,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Trash2,
  Search,
  Receipt,
  Loader2,
  Activity,
  X,
  Stethoscope,
  Banknote,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

function isSameDate(itemDate, targetDateStr) {
  if (!targetDateStr) return true;
  if (!itemDate) return false;
  const d = new Date(itemDate);
  if (isNaN(d.getTime())) return false;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}` === targetDateStr;
}

function formatDateFR(dateString) {
  if (!dateString) return "-";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function FinancesPatientTab({
  patient,
  selectedPatient,
  patientId,
  onRefresh,
  query = "",
  dateFilter = "",
  showNewVersementModal,
  setShowNewVersementModal,
}) {
  const currentPatient = selectedPatient || patient;
  const currentPatientId = patientId || currentPatient?.id;

  const [search, setSearch] = useState("");
  const [internalVersementModalOpen, setInternalVersementModalOpen] =
    useState(false);
  const versementModalOpen =
    showNewVersementModal !== undefined
      ? showNewVersementModal
      : internalVersementModalOpen;
  const setVersementModalOpen = (val) => {
    setInternalVersementModalOpen(val);
    setShowNewVersementModal?.(val);
  };

  // Payment modal form state
  // "traitement" | "consultation"
  const [paymentTargetType, setPaymentTargetType] = useState("traitement");
  const [selectedTraitementId, setSelectedTraitementId] = useState("");
  const [selectedConsultationId, setSelectedConsultationId] = useState("");
  const [montant, setMontant] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [successBanner, setSuccessBanner] = useState("");

  // Filter for payments table: "all" | "traitements" | "consultations"
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState("all");

  // Delete modal state
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Local data fetched from API
  const [localTraitements, setLocalTraitements] = useState(null);
  const [localPaiements, setLocalPaiements] = useState(null);
  const [localConsultations, setLocalConsultations] = useState(null);

  // Independently fetch all financial data for this patient
  const fetchLocalFinances = async () => {
    if (!currentPatientId) return;
    try {
      setLoading(true);
      const [resTr, resVer, resCons] = await Promise.all([
        fetch(`/api/traitements?patientId=${currentPatientId}`),
        fetch(`/api/versements?patientId=${currentPatientId}`),
        fetch(`/api/Consulter?patientId=${currentPatientId}`),
      ]);
      if (resTr.ok) {
        const dataTr = await resTr.json();
        setLocalTraitements(dataTr);
      }
      if (resVer.ok) {
        const dataVer = await resVer.json();
        setLocalPaiements(dataVer);
      }
      if (resCons.ok) {
        const dataCons = await resCons.json();
        setLocalConsultations(dataCons);
      }
    } catch (err) {
      console.error("Erreur chargement finances patient:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentPatientId) {
      fetchLocalFinances();
    }
  }, [
    currentPatientId,
    currentPatient?.paiements?.length,
    currentPatient?.traitements?.length,
    currentPatient?.consultations?.length,
    currentPatient?.totalConsultations,
    currentPatient?.detteConsultations,
    currentPatient?.detteRestante,
    currentPatient?.updatedAt,
  ]);

  if (!currentPatientId) {
    return (
      <div className="bg-white rounded-2xl border border-[var(--color-100)] p-12 text-center shadow-sm">
        <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-700">
          Aucun patient sélectionné
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Veuillez sélectionner un patient pour consulter ses finances.
        </p>
      </div>
    );
  }

  // ========================================================
  // 1. FINANCES TRAITEMENTS / SOINS DENTAIRES
  // ========================================================
  const rawTraitements =
    localTraitements !== null
      ? localTraitements
      : currentPatient?.traitements || [];

  const rawPaiements =
    localPaiements !== null ? localPaiements : currentPatient?.paiements || [];

  const rawConsultations =
    localConsultations !== null
      ? localConsultations
      : currentPatient?.consultations || [];

  // Map treatments with computed paid & remaining amounts
  const traitements = rawTraitements.map((t) => {
    const paid =
      t.totalPaye !== undefined
        ? Number(t.totalPaye)
        : (t.versements || []).reduce(
            (acc, v) => acc + (Number(v.montant) || 0),
            0
          );
    const reste =
      t.resteAPayer !== undefined
        ? Number(t.resteAPayer)
        : Math.max(0, (Number(t.prixTotal) || 0) - paid);
    return {
      ...t,
      totalPaye: paid,
      resteAPayer: reste,
    };
  });

  const activeTraitements = traitements.filter((t) => t.statut !== "ANNULE");

  const totalTraitements = activeTraitements.reduce(
    (sum, t) => sum + (Number(t.prixTotal) || 0),
    0
  );

  const paiementsTraitements = rawPaiements.filter(
    (p) => p.traitementId != null || (!p.consultationId && !p.traitementId)
  );

  const payeTraitements = paiementsTraitements.reduce(
    (sum, p) => sum + (Number(p.montant) || 0),
    0
  );

  const detteTraitements = Math.max(0, totalTraitements - payeTraitements);

  const unpaidTraitements = activeTraitements.filter(
    (t) => (t.resteAPayer || 0) > 0.001
  );

  const activeDebtTraitements = unpaidTraitements.filter((t) => {
    const term = (query || "").trim().toLowerCase();
    if (term) {
      const matches =
        t.description?.toLowerCase().includes(term) ||
        t.dent?.toLowerCase().includes(term);
      if (!matches) return false;
    }
    return true;
  });

  // ========================================================
  // 2. FINANCES CONSULTATIONS MÉDICALES (SÉPARÉES)
  // ========================================================
  const consultations = rawConsultations
    .filter(
      (c) =>
        (Number(c.prix) || 0) > 0 ||
        (c.paiements && c.paiements.length > 0) ||
        rawPaiements.some((p) => p.consultationId === c.id)
    )
    .map((c) => {
      const prix = Number(c.prix) || 0;
      const cPaiements =
        c.paiements && c.paiements.length > 0
          ? c.paiements
          : rawPaiements.filter((p) => p.consultationId === c.id);
      const paid = cPaiements.reduce(
        (acc, v) => acc + (Number(v.montant) || 0),
        0
      );
      const reste = Math.max(0, prix - paid);
      return {
        ...c,
        prix,
        totalPaye: paid,
        resteAPayer: reste,
      };
    });

  const totalConsultations = consultations.reduce(
    (sum, c) => sum + (c.prix || 0),
    0
  );

  const paiementsConsultations = rawPaiements.filter(
    (p) => p.consultationId != null
  );

  const payeConsultations = paiementsConsultations.reduce(
    (sum, p) => sum + (Number(p.montant) || 0),
    0
  );

  const detteConsultations = Math.max(0, totalConsultations - payeConsultations);

  const unpaidConsultations = consultations.filter(
    (c) => (c.resteAPayer || 0) > 0.001
  );

  const activeDebtConsultations = unpaidConsultations.filter((c) => {
    const term = (query || "").trim().toLowerCase();
    if (term) {
      const motif = (c.motifDeConsultation || "").toLowerCase();
      if (!motif.includes(term)) return false;
    }
    return true;
  });

  // Combined totals (informative overview)
  const detteGlobale = detteTraitements + detteConsultations;
  const totalFactureGlobal = totalTraitements + totalConsultations;
  const totalPayeGlobal = payeTraitements + payeConsultations;

  // ========================================================
  // 3. PAIEMENTS FILTRÉS
  // ========================================================
  const filteredPaiements = rawPaiements.filter((p) => {
    // Filter by category
    if (historyCategoryFilter === "traitements") {
      if (p.consultationId != null) return false;
    } else if (historyCategoryFilter === "consultations") {
      if (p.consultationId == null) return false;
    }

    const term = (query || search || "").trim().toLowerCase();
    const isConsult = Boolean(p.consultationId);
    const desc = isConsult
      ? (p.consultation?.motifDeConsultation || "Consultation").toLowerCase()
      : (p.traitement?.description || "").toLowerCase();
    const noteStr = (p.note || "").toLowerCase();
    const montantStr = String(p.montant || "");
    const dateStr = p.date ? new Date(p.date).toLocaleDateString("fr-FR") : "";

    const matchesQuery =
      !term ||
      desc.includes(term) ||
      noteStr.includes(term) ||
      montantStr.includes(term) ||
      dateStr.toLowerCase().includes(term);

    const matchesDate =
      !dateFilter || isSameDate(p.date || p.createdAt, dateFilter);

    return matchesQuery && matchesDate;
  });

  // Selected treatment / consultation in modal
  const selectedTraitement = traitements.find(
    (t) => t.id === Number(selectedTraitementId)
  );

  const selectedConsultation = consultations.find(
    (c) => c.id === Number(selectedConsultationId)
  );

  // Quick open payment modal for a specific treatment
  const handleOpenForTraitement = (tId) => {
    setPaymentTargetType("traitement");
    setSelectedTraitementId(String(tId));
    setSelectedConsultationId("");
    setFormError("");
    setMontant("");
    setNote("");
    setDate(new Date().toISOString().split("T")[0]);
    setVersementModalOpen(true);
  };

  // Quick open payment modal for a specific consultation
  const handleOpenForConsultation = (cId) => {
    setPaymentTargetType("consultation");
    setSelectedConsultationId(String(cId));
    setSelectedTraitementId("");
    setFormError("");
    const targetC = consultations.find((c) => c.id === Number(cId));
    if (targetC) {
      setMontant(String(targetC.resteAPayer || ""));
    } else {
      setMontant("");
    }
    setNote("");
    setDate(new Date().toISOString().split("T")[0]);
    setVersementModalOpen(true);
  };

  // General "Nouveau versement" trigger
  const handleOpenGeneralVersement = () => {
    setFormError("");
    setMontant("");
    setNote("");
    setDate(new Date().toISOString().split("T")[0]);

    if (unpaidTraitements.length > 0) {
      setPaymentTargetType("traitement");
      setSelectedTraitementId(String(unpaidTraitements[0].id));
      setSelectedConsultationId("");
    } else if (unpaidConsultations.length > 0) {
      setPaymentTargetType("consultation");
      setSelectedConsultationId(String(unpaidConsultations[0].id));
      setSelectedTraitementId("");
      setMontant(String(unpaidConsultations[0].resteAPayer || ""));
    } else {
      setPaymentTargetType("traitement");
      setSelectedTraitementId("");
      setSelectedConsultationId("");
    }
    setVersementModalOpen(true);
  };

  // Submit payment
  const handleCreateVersement = async (e) => {
    e.preventDefault();
    setFormError("");

    const parsedMontant = parseFloat(montant);
    if (isNaN(parsedMontant) || parsedMontant <= 0) {
      setFormError("Le montant du versement doit être supérieur à 0 DZD.");
      return;
    }

    if (paymentTargetType === "traitement") {
      if (!selectedTraitementId) {
        setFormError(
          "Veuillez sélectionner un traitement ayant un solde impayé."
        );
        return;
      }
      if (selectedTraitement) {
        const reste = selectedTraitement.resteAPayer || 0;
        if (parsedMontant > reste + 0.001) {
          setFormError(
            `Le montant (${parsedMontant.toLocaleString(
              "fr-FR"
            )} DZD) dépasse le solde restant (${reste.toLocaleString(
              "fr-FR"
            )} DZD) pour ce traitement.`
          );
          return;
        }
      }
    } else if (paymentTargetType === "consultation") {
      if (!selectedConsultationId) {
        setFormError(
          "Veuillez sélectionner une consultation ayant un solde impayé."
        );
        return;
      }
      if (selectedConsultation) {
        const reste = selectedConsultation.resteAPayer || 0;
        if (parsedMontant > reste + 0.001) {
          setFormError(
            `Le montant (${parsedMontant.toLocaleString(
              "fr-FR"
            )} DZD) dépasse le reste à payer (${reste.toLocaleString(
              "fr-FR"
            )} DZD) pour cette consultation.`
          );
          return;
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        patientId: currentPatientId,
        montant: parsedMontant,
        note: note.trim() || null,
        date: date || new Date().toISOString(),
      };

      if (paymentTargetType === "traitement") {
        payload.traitementId = Number(selectedTraitementId);
      } else {
        payload.consultationId = Number(selectedConsultationId);
      }

      const res = await fetch("/api/versements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur d'enregistrement");

      setVersementModalOpen(false);
      setSelectedTraitementId("");
      setSelectedConsultationId("");
      setMontant("");
      setNote("");
      setDate(new Date().toISOString().split("T")[0]);

      await fetchLocalFinances();
      await onRefresh?.();

      setSuccessBanner(
        paymentTargetType === "consultation"
          ? "Règlement de la consultation enregistré avec succès !"
          : "Versement sur le soin enregistré avec succès !"
      );
      setTimeout(() => setSuccessBanner(""), 3500);
    } catch (err) {
      console.error(err);
      setFormError(err?.message || "Impossible d'enregistrer le versement.");
    } finally {
      setSaving(false);
    }
  };

  // Delete payment
  const confirmDeletePaiement = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/versements?id=${deleteTargetId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Erreur de suppression");

      setDeleteTargetId(null);
      await fetchLocalFinances();
      await onRefresh?.();

      setSuccessBanner("Le versement a été supprimé.");
      setTimeout(() => setSuccessBanner(""), 3500);
    } catch (err) {
      console.error(err);
      setFormError("Impossible de supprimer ce versement.");
    } finally {
      setDeleting(false);
    }
  };

  const hasAnyDebt = unpaidTraitements.length > 0 || unpaidConsultations.length > 0;

  return (
    <div className="space-y-6">
      {/* ======================================================== */}
      {/* SUCCESS / FEEDBACK NOTIFICATION BANNER                   */}
      {/* ======================================================== */}
      {successBanner && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-sm text-emerald-800 shadow-2xs transition-all animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successBanner}</span>
          </div>
          <button
            onClick={() => setSuccessBanner("")}
            className="text-emerald-600 hover:text-emerald-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* 🌟 VUE GLOBALE D'ÉTAT FINANCIER DU PATIENT      
         {detteGlobale > 0 ? (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-800">
                Crédit Global en cours pour ce patient
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span className="text-xl font-extrabold text-rose-700">
                  {detteGlobale.toLocaleString("fr-FR")} DZD
                </span>
                <span className="text-xs text-rose-600 font-medium">
                  (Soins : {detteTraitements.toLocaleString("fr-FR")} DZD
                  {totalConsultations > 0 &&
                    ` • Consultations : ${detteConsultations.toLocaleString(
                      "fr-FR"
                    )} DZD`}
                  )
                </span>
              </div>
            </div>
          </div>
          {hasAnyDebt && (
            <Button
              onClick={handleOpenGeneralVersement}
              size="sm"
              className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm text-xs font-semibold shrink-0 flex items-center gap-1.5 self-start sm:self-center"
            >
              <Plus size={14} />
              Enregistrer un versement
            </Button>
          )}
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between gap-3 text-xs text-emerald-800 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">
              Compte patient entièrement soldé — Aucun crédit en cours.
            </span>
          </div>
          <span className="font-bold text-slate-700">
            Total encaissé : {totalPayeGlobal.toLocaleString("fr-FR")} DZD
          </span>
        </div>
      )}         */}
      {/* ======================================================== */}
   

      {/* ======================================================== */}
      {/* 📊 STATISTIQUES FINANCIÈRES UNIFIÉES DU PATIENT          */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Facturé */}
        <Card className="rounded-2xl border border-[var(--color-100)] bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Facturé (Global)
              </p>
              <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">
                {totalFactureGlobal.toLocaleString("fr-FR")}
                <span className="ml-1.5 text-sm font-medium text-slate-500">
                  DZD
                </span>
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--color-100)] text-[var(--color-700)]">
              <Receipt className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3.5 border-t border-slate-100 pt-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-1">
            <span>
              Soins : <strong className="text-slate-700 font-semibold">{totalTraitements.toLocaleString("fr-FR")} DZD</strong>
            </span>
            {totalConsultations > 0 && (
              <span>
                Consultations : <strong className="text-indigo-700 font-semibold">{totalConsultations.toLocaleString("fr-FR")} DZD</strong>
              </span>
            )}
          </div>
        </Card>

        {/* Total Encaissé */}
        <Card className="rounded-2xl border border-[var(--color-100)] bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Encaissé (Payé)
              </p>
              <p className="mt-2 truncate text-2xl font-bold tracking-tight text-emerald-700">
                {totalPayeGlobal.toLocaleString("fr-FR")}
                <span className="ml-1.5 text-sm font-medium text-slate-500">
                  DZD
                </span>
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3.5 border-t border-slate-100 pt-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-1">
            <span>
              Soins : <strong className="text-emerald-700 font-semibold">{payeTraitements.toLocaleString("fr-FR")} DZD</strong>
            </span>
            {payeConsultations > 0 && (
              <span>
                Consultations : <strong className="text-emerald-700 font-semibold">{payeConsultations.toLocaleString("fr-FR")} DZD</strong>
              </span>
            )}
          </div>
        </Card>

        {/* Solde Restant Dû */}
        <Card
          className={`rounded-2xl border ${
            detteGlobale > 0
              ? "border-rose-300 bg-rose-50/30"
              : "border-[var(--color-100)] bg-white"
          } p-4 sm:p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p
                className={`text-xs font-semibold uppercase tracking-wider ${
                  detteGlobale > 0 ? "text-rose-700" : "text-slate-500"
                }`}
              >
                Solde Restant Dû (Crédit)
              </p>
              <p
                className={`mt-2 truncate text-2xl font-bold tracking-tight ${
                  detteGlobale > 0 ? "text-rose-700" : "text-slate-900"
                }`}
              >
                {detteGlobale.toLocaleString("fr-FR")}
                <span className="ml-1.5 text-sm font-medium text-slate-500">
                  DZD
                </span>
              </p>
            </div>
            <div
              className={`p-2.5 rounded-xl ${
                detteGlobale > 0
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3.5 border-t border-slate-100 pt-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-1">
            {detteGlobale > 0 ? (
              <>
                <span>
                  Soins : <strong className="text-rose-700 font-semibold">{detteTraitements.toLocaleString("fr-FR")} DZD</strong>
                </span>
                {detteConsultations > 0 && (
                  <span>
                    Consultations : <strong className="text-amber-700 font-semibold">{detteConsultations.toLocaleString("fr-FR")} DZD</strong>
                  </span>
                )}
              </>
            ) : (
              <span className="text-emerald-700 font-medium">Compte patient intégralement soldé</span>
            )}
          </div>
        </Card>
      </div>

      {/* ======================================================== */}
      {/* ⚠️ SOINS AVEC SOLDE IMPAYÉ                               */}
      {/* ======================================================== */}
      {activeDebtTraitements.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-white p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3.5">
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <AlertCircle size={16} className="text-rose-600" />
              Soins & Traitements avec solde impayé
              <span className="rounded-full bg-rose-100 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                {activeDebtTraitements.length}
              </span>
            </h4>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeDebtTraitements.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 hover:border-[var(--color-300)] transition-all p-3.5 shadow-2xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    {t.dent && (
                      <span className="rounded-md border border-[var(--color-200)] bg-[var(--color-50)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-700)]">
                        Dent {t.dent}
                      </span>
                    )}
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {t.description}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Reste :{" "}
                    <strong className="font-bold text-rose-700">
                      {(t.resteAPayer || 0).toLocaleString("fr-FR")} DZD
                    </strong>{" "}
                    / {(t.prixTotal || 0).toLocaleString("fr-FR")} DZD
                  </p>
                </div>

                <Button
                  size="sm"
                  onClick={() => handleOpenForTraitement(t.id)}
                  className="shrink-0 rounded-xl bg-[var(--color-600)] hover:bg-[var(--color-700)] text-xs text-white font-medium shadow-sm flex items-center gap-1.5 h-8 px-2.5"
                >
                  <CreditCard size={12} />
                  Payer
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 🩺 CONSULTATIONS AVEC SOLDE IMPAYÉ                       */}
      {/* ======================================================== */}
      {activeDebtConsultations.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-white p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3.5">
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Stethoscope size={16} className="text-indigo-600" />
              Consultations médicales avec solde impayé
              <span className="rounded-full bg-amber-100 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                {activeDebtConsultations.length}
              </span>
            </h4>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeDebtConsultations.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/40 hover:border-amber-300 transition-all p-3.5 shadow-2xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      {formatDateFR(c.createdAt)}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {c.motifDeConsultation || "Consultation générale"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Reste :{" "}
                    <strong className="font-bold text-amber-700">
                      {(c.resteAPayer || 0).toLocaleString("fr-FR")} DZD
                    </strong>{" "}
                    / {(c.prix || 0).toLocaleString("fr-FR")} DZD
                  </p>
                </div>

                <Button
                  size="sm"
                  onClick={() => handleOpenForConsultation(c.id)}
                  className="shrink-0 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs text-white font-medium shadow-sm flex items-center gap-1.5 h-8 px-2.5"
                >
                  <CreditCard size={12} />
                  Régler
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 🔍 HISTORIQUE DES PAIEMENTS / VERSEMENTS                 */}
      {/* ======================================================== */}
      <div className="bg-white rounded-2xl border border-[var(--color-100)] shadow-sm overflow-hidden">
        <div className="flex flex-wrap p-4 items-center justify-between gap-3 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <CreditCard size={18} className="text-[var(--color-600)] shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Historique des versements
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-100)] text-[var(--color-800)] font-semibold shrink-0">
              {filteredPaiements.length}
            </span>
          </div>

          {/* Filter Pills: All / Soins / Consultations */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setHistoryCategoryFilter("all")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                historyCategoryFilter === "all"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tous ({rawPaiements.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryCategoryFilter("traitements")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all flex items-center gap-1 ${
                historyCategoryFilter === "traitements"
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Activity size={12} />
              Soins ({paiementsTraitements.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryCategoryFilter("consultations")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all flex items-center gap-1 ${
                historyCategoryFilter === "consultations"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Stethoscope size={12} />
              Consultations ({paiementsConsultations.length})
            </button>
          </div>

          {hasAnyDebt && (
            <Button
              onClick={handleOpenGeneralVersement}
              className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white text-xs h-9 rounded-xl shadow-sm flex items-center gap-1.5 shrink-0"
            >
              <Plus size={14} />
              Nouveau versement
            </Button>
          )}
        </div>

        {loading && rawPaiements.length === 0 ? (
          <div className="p-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[var(--color-600)] mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-600">
              Chargement des versements...
            </p>
          </div>
        ) : filteredPaiements.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--color-50)] text-[var(--color-600)] flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Receipt className="w-6 h-6" />
            </div>
            <h4 className="text-base font-semibold text-slate-800">
              Aucun versement trouvé
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {query || search || dateFilter || historyCategoryFilter !== "all"
                ? "Aucun paiement ne correspond à vos critères de filtrage."
                : "Ce patient n'a encore enregistré aucun versement."}
            </p>
            {hasAnyDebt && !(query || search || dateFilter) && (
              <Button
                onClick={handleOpenGeneralVersement}
                className="mt-4 bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white font-medium rounded-xl text-xs sm:text-sm shadow-sm"
              >
                <Plus size={15} className="mr-1.5" />
                Enregistrer un versement
              </Button>
            )}
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[var(--color-50)] border-b border-[var(--color-100)] text-[11px] font-bold text-[var(--color-800)] uppercase tracking-wider z-10">
                <tr>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Montant</th>
                  <th className="py-2.5 px-4">Type / Catégorie</th>
                  <th className="py-2.5 px-4">Objet associé</th>
                  <th className="py-2.5 px-4">Dent</th>
                  <th className="py-2.5 px-4">Note / Réf.</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPaiements.map((p) => {
                  const isConsultation = Boolean(p.consultationId);
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[var(--color-50)]/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-slate-800 flex items-center gap-2 text-xs sm:text-sm">
                        <Calendar
                          size={14}
                          className="text-[var(--color-500)]"
                        />
                        {formatDateFR(p.date || p.createdAt)}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-bold text-emerald-700 text-sm sm:text-base">
                          {p.montant.toLocaleString("fr-FR")} DZD
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {isConsultation ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <Stethoscope size={12} />
                            Consultation
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Activity size={12} />
                            Soin dentaire
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-700 text-xs sm:text-sm">
                        {isConsultation ? (
                          <div>
                            <span className="font-semibold text-slate-900">
                              {p.consultation?.motifDeConsultation ||
                                "Consultation médicale"}
                            </span>
                            {p.consultation?.prix && (
                              <p className="text-[11px] text-slate-400">
                                Prix :{" "}
                                {p.consultation.prix.toLocaleString("fr-FR")}{" "}
                                DZD
                              </p>
                            )}
                          </div>
                        ) : p.traitement ? (
                          <div>
                            <span className="font-semibold text-slate-900">
                              {p.traitement.description}
                            </span>
                            {p.traitement.prixTotal && (
                              <p className="text-[11px] text-slate-400">
                                Prix :{" "}
                                {p.traitement.prixTotal.toLocaleString("fr-FR")}{" "}
                                DZD
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">
                            Soin non spécifié
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {!isConsultation && p.traitement?.dent ? (
                          <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--color-100)] text-[var(--color-800)] border border-[var(--color-200)]">
                            Dent {p.traitement.dent}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-500 text-xs">
                        {p.note || "—"}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(p.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Supprimer ce paiement"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 💳 MODAL NOUVEAU VERSEMENT                               */}
      {/* ======================================================== */}
      <Dialog open={versementModalOpen} onOpenChange={setVersementModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white border border-[var(--color-100)] shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[var(--color-800)] flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-[var(--color-600)]" />
              Nouveau versement
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enregistrer un paiement pour le patient{" "}
              <strong className="text-slate-800">{currentPatient?.nom}</strong>.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleCreateVersement} className="space-y-4 mt-2">
            {/* SÉLECTEUR DE TYPE : SOIN VS CONSULTATION */}
            <div>
              <label className="block text-xs font-semibold text-[var(--color-700)] uppercase tracking-wider mb-2">
                Type de versement *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentTargetType("traitement");
                    setFormError("");
                    if (unpaidTraitements.length > 0) {
                      setSelectedTraitementId(String(unpaidTraitements[0].id));
                    }
                  }}
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                    paymentTargetType === "traitement"
                      ? "border-[var(--color-600)] bg-[var(--color-50)] text-[var(--color-800)] shadow-2xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Activity size={14} />
                  Soin dentaire
                  {unpaidTraitements.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800">
                      {unpaidTraitements.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPaymentTargetType("consultation");
                    setFormError("");
                    if (unpaidConsultations.length > 0) {
                      setSelectedConsultationId(
                        String(unpaidConsultations[0].id)
                      );
                      setMontant(
                        String(unpaidConsultations[0].resteAPayer || "")
                      );
                    }
                  }}
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                    paymentTargetType === "consultation"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-900 shadow-2xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Stethoscope size={14} />
                  Consultation
                  {unpaidConsultations.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800">
                      {unpaidConsultations.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* SELECTION DU TRAITEMENT OU DE LA CONSULTATION */}
            {paymentTargetType === "traitement" ? (
              <div>
                <label className="block text-xs font-semibold text-[var(--color-700)] uppercase tracking-wider mb-1.5">
                  Associer au soin / traitement *
                </label>
                {unpaidTraitements.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                    Tous les soins de ce patient sont intégralement réglés.
                  </div>
                ) : (
                  <select
                    value={selectedTraitementId}
                    onChange={(e) => {
                      setSelectedTraitementId(e.target.value);
                      setFormError("");
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-[var(--color-200)] bg-white text-slate-900 focus:ring-2 focus:ring-[var(--color-400)] text-sm outline-none transition-all"
                  >
                    <option value="">-- Sélectionner le soin à régler --</option>
                    {unpaidTraitements.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.description} {t.dent ? `(Dent ${t.dent})` : ""} —
                        Reste : {(t.resteAPayer || 0).toLocaleString("fr-FR")}{" "}
                        DZD
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-1.5">
                  Associer à la consultation médicale *
                </label>
                {unpaidConsultations.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                    Toutes les consultations de ce patient sont intégralement
                    réglées.
                  </div>
                ) : (
                  <select
                    value={selectedConsultationId}
                    onChange={(e) => {
                      setSelectedConsultationId(e.target.value);
                      setFormError("");
                      const c = consultations.find(
                        (item) => item.id === Number(e.target.value)
                      );
                      if (c) setMontant(String(c.resteAPayer || ""));
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-indigo-200 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-400 text-sm outline-none transition-all"
                  >
                    <option value="">
                      -- Sélectionner la consultation à régler --
                    </option>
                    {unpaidConsultations.map((c) => (
                      <option key={c.id} value={c.id}>
                        Séance du {formatDateFR(c.createdAt)} (
                        {c.motifDeConsultation || "Générale"}) — Reste :{" "}
                        {(c.resteAPayer || 0).toLocaleString("fr-FR")} DZD
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* MONTANT DU VERSEMENT */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[var(--color-700)] uppercase tracking-wider">
                  Montant du versement (DZD) *
                </label>
                {paymentTargetType === "traitement" &&
                  selectedTraitement &&
                  (selectedTraitement.resteAPayer || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setMontant(String(selectedTraitement.resteAPayer))
                      }
                      className="text-[11px] font-bold text-[var(--color-600)] hover:text-[var(--color-800)] hover:underline"
                    >
                      Payer la totalité (
                      {(selectedTraitement.resteAPayer || 0).toLocaleString(
                        "fr-FR"
                      )}{" "}
                      DZD)
                    </button>
                  )}
                {paymentTargetType === "consultation" &&
                  selectedConsultation &&
                  (selectedConsultation.resteAPayer || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setMontant(String(selectedConsultation.resteAPayer))
                      }
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                    >
                      Payer la totalité (
                      {(selectedConsultation.resteAPayer || 0).toLocaleString(
                        "fr-FR"
                      )}{" "}
                      DZD)
                    </button>
                  )}
              </div>
              <Input
                type="number"
                step="0.01"
                required
                max={
                  paymentTargetType === "traitement"
                    ? selectedTraitement?.resteAPayer
                    : selectedConsultation?.resteAPayer
                }
                value={montant}
                onChange={(e) => {
                  setMontant(e.target.value);
                  setFormError("");
                }}
                placeholder="Ex: 2000"
                className="h-11 rounded-xl text-base font-semibold border-[var(--color-200)] focus:ring-2 focus:ring-[var(--color-400)]"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Maximum autorisé :{" "}
                {(paymentTargetType === "traitement"
                  ? selectedTraitement?.resteAPayer || 0
                  : selectedConsultation?.resteAPayer || 0
                ).toLocaleString("fr-FR")}{" "}
                DZD
              </p>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVersementModalOpen(false)}
                className="rounded-xl border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={
                  saving ||
                  !montant ||
                  parseFloat(montant) <= 0 ||
                  (paymentTargetType === "traitement" &&
                    !selectedTraitementId) ||
                  (paymentTargetType === "consultation" &&
                    !selectedConsultationId)
                }
                className="bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white font-medium rounded-xl shadow-md flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  "Valider le versement"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* 🗑️ MODAL CONFIRMATION SUPPRESSION VERSEMENT (SHADCN)      */}
      {/* ======================================================== */}
      <Dialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
      >
        <DialogContent className="sm:max-w-md rounded-2xl p-6 bg-white border border-[var(--color-100)] shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-600" />
              Supprimer ce versement ?
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600 mt-2">
              Le montant sera déduit des paiements enregistrés et réinjecté dans
              le solde restant dû de l'objet associé (soin ou consultation).
              Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-5 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTargetId(null)}
              disabled={deleting}
              className="rounded-xl border-slate-300"
            >
              Annuler
            </Button>
            <Button
              type="button"
              onClick={confirmDeletePaiement}
              disabled={deleting}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5"
            >
              {deleting ? (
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
    </div>
  );
}
