"use client";

import React, { useState, useEffect } from "react";
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Calendar,
  RefreshCw,
  Edit2,
  Trash2,
  AlertCircle,
  TrendingDown,
  DollarSign,
  FileText,
  CreditCard,
  ChevronDown,
  Check,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import Swal from "sweetalert2";

const PERIODS = [
  { id: "today", label: "Aujourd'hui" },
  { id: "month", label: "Ce mois" },
  { id: "prev_month", label: "Mois précédent" },
  { id: "year", label: "Cette année" },
  { id: "all", label: "Toutes les dates" },
  { id: "custom", label: "Période personnalisée" },
];

export default function DepensesPage() {
  const [depenses, setDepenses] = useState([]);
  const [totalMontant, setTotalMontant] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [period, setPeriod] = useState("month"); // 'today', 'month', 'prev_month', 'year', 'all', 'custom'
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);

  // Custom date range filter
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  // Modal State (Add / Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDepense, setEditingDepense] = useState(null); // null if adding, object if editing
  const [formMontant, setFormMontant] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const currentPeriodLabel =
    PERIODS.find((p) => p.id === period)?.label || "Période";

  // Fetch expenses from API
  const fetchDepenses = async () => {
    setLoading(true);
    try {
      let url = `/api/depenses?period=${period}`;
      if (period === "custom") {
        if (customStart) url += `&startDate=${customStart}`;
        if (customEnd) url += `&endDate=${customEnd}`;
      }
      if (searchQuery.trim()) {
        url += `&q=${encodeURIComponent(searchQuery.trim())}`;
      }

      const res = await fetch(url);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Erreur de chargement des dépenses.");
      }

      const data = await res.json();
      setDepenses(data.depenses || []);
      setTotalMontant(data.totalMontant || 0);
      setCount(data.count || 0);
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Erreur",
        text: err.message || "Impossible de charger les dépenses.",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, customStart, customEnd]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDepenses();
  };

  const handleSelectPeriod = (id) => {
    setPeriod(id);
    // "Période personnalisée" garde le menu ouvert pour choisir les dates
    if (id !== "custom") setPeriodMenuOpen(false);
  };

  // Open Modal for Create
  const handleOpenAdd = () => {
    setEditingDepense(null);
    setFormMontant("");
    setFormDescription("");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormError("");
    setModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEdit = (depense) => {
    setEditingDepense(depense);
    setFormMontant(depense.montant.toString());
    setFormDescription(depense.description || "");
    const dStr = depense.date
      ? new Date(depense.date).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];
    setFormDate(dStr);
    setFormError("");
    setModalOpen(true);
  };

  // Handle Save (Create or Update)
  const handleSaveExpense = async (e) => {
    e.preventDefault();
    setFormError("");

    const montantNum = parseFloat(formMontant);
    if (isNaN(montantNum) || montantNum <= 0) {
      setFormError("Le montant doit être un nombre supérieur à 0 DA.");
      return;
    }

    if (!formDescription.trim()) {
      setFormError("Veuillez renseigner une description ou un motif valide.");
      return;
    }

    if (!formDate) {
      setFormError("Veuillez sélectionner une date valide.");
      return;
    }

    setFormSubmitting(true);
    try {
      const isEdit = !!editingDepense;
      const url = "/api/depenses";
      const method = isEdit ? "PUT" : "POST";
      const payload = {
        montant: montantNum,
        description: formDescription.trim(),
        date: new Date(formDate).toISOString(),
        ...(isEdit ? { id: editingDepense.id } : {}),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Erreur lors de l'enregistrement.");
      }

      setModalOpen(false);
      Swal.fire({
        icon: "success",
        title: isEdit ? "Dépense modifiée" : "Dépense enregistrée",
        text: isEdit
          ? "La dépense a été mise à jour avec succès."
          : "La nouvelle dépense a été ajoutée avec succès.",
        timer: 2000,
        showConfirmButton: false,
      });

      fetchDepenses();
    } catch (err) {
      console.error(err);
      setFormError(err.message || "Erreur lors de la sauvegarde.");
    } finally {
      setFormSubmitting(false);
    }
  };

  // Handle Delete with Confirmation
  const handleDeleteExpense = async (id) => {
    const confirm = await Swal.fire({
      title: "Supprimer cette dépense ?",
      text: "Cette action est irréversible et modifiera le calcul des bénéfices.",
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

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Erreur lors de la suppression.");
      }

      Swal.fire({
        icon: "success",
        title: "Supprimé !",
        text: "La dépense a été supprimée avec succès.",
        timer: 1800,
        showConfirmButton: false,
      });

      fetchDepenses();
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Erreur",
        text: err.message || "Impossible de supprimer la dépense.",
        confirmButtonColor: "#2563eb",
      });
    }
  };

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-gradient-to-br from-[var(--color-50)] via-white to-slate-50 p-4 md:p-8">
      <div className="max-w-7xl w-full mx-auto flex flex-col flex-1 min-h-0 gap-4">
        {/* ======================================================== */}
        {/* HEADER (avec filtre de période)                          */}
        {/* ======================================================== */}
        <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--color-600)] text-white shadow-md">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
                Gestion des Dépenses
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-medium">
                Enregistrement et suivi des charges et dépenses du cabinet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <form onSubmit={handleSearchSubmit} className="relative w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 h-9 rounded-xl border-slate-200 bg-white text-xs focus:ring-1 focus:ring-[var(--color-500)]"
              />
            </form>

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
                <span>{currentPeriodLabel}</span>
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
                          {p.id === "custom" && (
                            <Calendar className="w-3.5 h-3.5" />
                          )}
                          {p.label}
                        </span>
                        {period === p.id && <Check className="w-4 h-4" />}
                      </button>
                    ))}

                    {period === "custom" && (
                      <div className="mt-1.5 pt-2.5 px-2 pb-1.5 border-t border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 font-medium">Du</span>
                          <Input
                            type="date"
                            value={customStart}
                            onChange={(e) => setCustomStart(e.target.value)}
                            className="w-40 text-xs py-1 h-8 rounded-lg border-slate-200"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 font-medium">Au</span>
                          <Input
                            type="date"
                            value={customEnd}
                            onChange={(e) => setCustomEnd(e.target.value)}
                            className="w-40 text-xs py-1 h-8 rounded-lg border-slate-200"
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
              onClick={handleOpenAdd}
              className="rounded-xl bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white shadow-sm flex items-center gap-2 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Nouvelle dépense
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchDepenses}
              disabled={loading}
              className="rounded-xl border-slate-200 hover:bg-slate-50 text-slate-600"
              title="Rafraîchir"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* SUMMARY CARDS                                            */}
        {/* ======================================================== */}
        <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Total des dépenses */}
          <Card className="rounded-xl border-slate-200/90 shadow-xs bg-white overflow-hidden px-3.5 py-2.5 flex-row items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-100 text-rose-700 shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 leading-none">
                Total des Dépenses
              </p>
              <div className="mt-1 text-lg font-extrabold text-rose-700 leading-tight">
                {loading ? (
                  <div className="h-5 w-24 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `${Number(totalMontant || 0).toLocaleString("fr-FR")} DA`
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {currentPeriodLabel}
              </p>
            </div>
          </Card>

          {/* Nombre d'opérations */}
          <Card className="rounded-xl border-slate-200/90 shadow-xs bg-white overflow-hidden px-3.5 py-2.5 flex-row items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-700 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 leading-none">
                Nombre d'Opérations
              </p>
              <div className="mt-1 text-lg font-extrabold text-slate-800 leading-tight">
                {loading ? (
                  <div className="h-5 w-14 bg-slate-100 animate-pulse rounded" />
                ) : (
                  `${count} opération${count > 1 ? "s" : ""}`
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Charges comptabilisées
              </p>
            </div>
          </Card>

          {/* Moyenne par dépense */}
          <Card className="rounded-xl border-slate-200/90 shadow-xs bg-white overflow-hidden px-3.5 py-2.5 flex-row items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 leading-none">
                Moyenne par Dépense
              </p>
              <div className="mt-1 text-lg font-extrabold text-emerald-700 leading-tight">
                {loading ? (
                  <div className="h-5 w-20 bg-slate-100 animate-pulse rounded" />
                ) : count > 0 ? (
                  `${Math.round(totalMontant / count).toLocaleString("fr-FR")} DA`
                ) : (
                  "0 DA"
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Montant moyen par charge
              </p>
            </div>
          </Card>
        </div>

        {/* ======================================================== */}
        {/* EXPENSES TABLE (style tableau des visites)                */}
        {/* ======================================================== */}
        <div className="flex-1 min-h-0 flex flex-col bg-white rounded-xl shadow-lg overflow-hidden border border-[var(--color-100)]">
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[var(--color-600)] text-white">
                  <th className="bg-[var(--color-600)] text-left px-6 py-4 font-semibold text-sm uppercase tracking-wider w-[180px]">
                    Date
                  </th>
                  <th className="bg-[var(--color-600)] text-left px-6 py-4 font-semibold text-sm uppercase tracking-wider">
                    Description / Motif
                  </th>
                  <th className="bg-[var(--color-600)] text-right px-6 py-4 font-semibold text-sm uppercase tracking-wider w-[200px]">
                    Montant (DA)
                  </th>
                  <th className="bg-[var(--color-600)] text-right px-6 py-4 font-semibold text-sm uppercase tracking-wider w-[140px]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={`dep-skel-${i}`} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 w-28 bg-[var(--color-200)]/60 rounded" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 w-56 bg-[var(--color-200)]/60 rounded" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-6 w-28 bg-[var(--color-200)]/60 rounded-full ml-auto" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 w-16 bg-[var(--color-200)]/60 rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : depenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Receipt className="w-10 h-10 text-gray-300" />
                        <p className="text-sm font-semibold text-gray-700">
                          Aucune dépense trouvée
                        </p>
                        <p className="text-xs text-gray-500 max-w-xs">
                          {searchQuery
                            ? "Aucun résultat ne correspond à votre recherche."
                            : "Aucune dépense n'a été enregistrée pour cette période."}
                        </p>
                        <Button
                          size="sm"
                          onClick={handleOpenAdd}
                          className="mt-2 text-xs rounded-xl bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          Ajouter une dépense
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  depenses.map((dep, index) => (
                    <tr
                      key={dep.id}
                      className={`transition-colors hover:bg-[var(--color-50)] ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                          <Calendar
                            size={16}
                            className="text-[var(--color-500)] shrink-0"
                          />
                          {formatDateDisplay(dep.date)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-800">
                        {dep.description}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          {Number(dep.montant).toLocaleString("fr-FR")} DA
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(dep)}
                            className="h-8 w-8 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                            title="Modifier"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteExpense(dep.id)}
                            className="h-8 w-8 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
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
      {/* ADD / EDIT MODAL                                         */}
      {/* ======================================================== */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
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
            <p className="text-xs text-slate-500">
              {editingDepense
                ? "Modifiez les informations de la dépense enregistrée."
                : "Saisissez les détails de la dépense engagée pour le cabinet."}
            </p>
          </DialogHeader>

          <form onSubmit={handleSaveExpense} className="space-y-4 pt-2">
            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Montant */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Montant (en DA) <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  type="number"
                  step="any"
                  min="1"
                  required
                  placeholder="Ex: 5000"
                  value={formMontant}
                  onChange={(e) => setFormMontant(e.target.value)}
                  className="rounded-xl border-slate-200 text-sm pr-12 focus:ring-1 focus:ring-[var(--color-500)]"
                  autoFocus
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  DA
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
                placeholder="Ex: Achat consommables dentaires, Facture électricité..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="rounded-xl border-slate-200 text-sm focus:ring-1 focus:ring-[var(--color-500)]"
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
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="rounded-xl border-slate-200 text-sm focus:ring-1 focus:ring-[var(--color-500)]"
              />
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={formSubmitting}
                className="rounded-xl text-xs border-slate-200"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={formSubmitting}
                className="rounded-xl text-xs bg-[var(--color-600)] hover:bg-[var(--color-700)] text-white shadow font-semibold"
              >
                {formSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    Enregistrement...
                  </>
                ) : editingDepense ? (
                  "Enregistrer les modifications"
                ) : (
                  "Ajouter la dépense"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}