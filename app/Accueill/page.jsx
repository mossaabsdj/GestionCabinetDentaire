"use client";

import { NativeSelect } from "@/components/ui/modern-select";
import {
  Stethoscope,
  Users,
  CalendarCheck,
  FileText,
  Activity,
  Clock,
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  AlertCircle,
  CalendarRange,
  ClipboardList,
} from "lucide-react";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import DatePickerFilter from "@/app/component/DatePickerFilter/DatePickerFilter";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

// === Animation Config === //
const fadeIn = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3 },
  },
};

const staggerContainer = {
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

// === Dashboard Header === //
const dashboardHeader = {
  icon: Stethoscope,
  title: "Tableau de bord médical",
  subtitle: "Aperçu global de l'activité",
};

const monthNames = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const PERIODS = [
  { id: "today", label: "Aujourd'hui" },
  { id: "week", label: "Cette semaine" },
  { id: "month", label: "Ce mois" },
  { id: "year", label: "Cette année" },
  { id: "custom", label: "Personnalisée" },
];

// Date locale → "YYYY-MM-DD"
const toDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const fmtFR = (s) => {
  if (!s) return "…";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};

function computeRange(period, customStart, customEnd) {
  const now = new Date();
  const today = toDay(now);
  switch (period) {
    case "today":
      return { startDate: today, endDate: today, label: "Aujourd'hui" };
    case "week": {
      const day = now.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
      return {
        startDate: toDay(monday),
        endDate: toDay(sunday),
        label: `Semaine du ${fmtFR(toDay(monday))} au ${fmtFR(toDay(sunday))}`,
      };
    }
    case "month": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return {
        startDate: toDay(start),
        endDate: toDay(end),
        label: `${monthNames[now.getMonth()]} ${now.getFullYear()}`,
      };
    }
    case "year":
      return {
        startDate: `${now.getFullYear()}-01-01`,
        endDate: `${now.getFullYear()}-12-31`,
        label: `Année ${now.getFullYear()}`,
      };
    case "custom":
    default:
      return {
        startDate: customStart || null,
        endDate: customEnd || null,
        label: `Du ${fmtFR(customStart)} au ${fmtFR(customEnd)}`,
      };
  }
}

const money = (n) => `${(Number(n) || 0).toLocaleString("fr-FR")} DZD`;

const tooltipStyle = {
  backgroundColor: "white",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
};

export default function DashboardPage() {
  // === Period filter === //
  const [period, setPeriod] = useState("today");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const range = useMemo(
    () => computeRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  );
  const rangeReady =
    period !== "custom" || (!!range.startDate && !!range.endDate);

  // === States === //
  const [periodLoading, setPeriodLoading] = useState(true);
  const [staticLoading, setStaticLoading] = useState(true);
  const [monthLoading, setMonthLoading] = useState(true);

  const [stats, setStats] = useState({
    newPatients: 0,
    ordonnances: 0,
    consultations: 0,
    traitements: 0,
  });
  const [finance, setFinance] = useState(null);
  const [hourlyConsultations, setHourlyData] = useState([]);

  const [weeklyPatientsData, setWeeklyPatientsData] = useState([]);
  const [consultationsWeekly, setConsultationsWeekly] = useState([]);
  const [mounthlystats, setmounthlystats] = useState({});
  const [mounthofstats, setmounthofstats] = useState(new Date().getMonth() + 1);

  // === Période : activité + finances + moyenne horaire === //
  useEffect(() => {
    if (!rangeReady) return;
    let cancelled = false;

    async function fetchPeriodData() {
      setPeriodLoading(true);
      const qs = `startDate=${range.startDate}&endDate=${range.endDate}`;
      try {
        const [resStats, resFinance, resHourly] = await Promise.all([
          fetch(`/api/DayStats?${qs}`),
          fetch(`/api/Stats/finance?${qs}`),
          fetch(`/api/Stats/consultations-hourly-average?${qs}`),
        ]);
        const [dataStats, dataFinance, hourly] = await Promise.all([
          resStats.json(),
          resFinance.json(),
          resHourly.json(),
        ]);
        if (cancelled) return;
        setStats(dataStats);
        setFinance(dataFinance?.error ? null : dataFinance);
        setHourlyData(hourly.hourlyAverage || []);
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error);
      } finally {
        if (!cancelled) setPeriodLoading(false);
      }
    }

    fetchPeriodData();
    return () => {
      cancelled = true;
    };
  }, [range.startDate, range.endDate, rangeReady]);

  // === Graphiques hebdomadaires (indépendants de la période) === //
  useEffect(() => {
    async function fetchWeekly() {
      setStaticLoading(true);
      try {
        const [resWeeklyPatients, resConsultationsWeekly] = await Promise.all([
          fetch("/api/Stats/weekly"),
          fetch("/api/Stats/consultations-weekly"),
        ]);
        setWeeklyPatientsData(await resWeeklyPatients.json());
        setConsultationsWeekly(await resConsultationsWeekly.json());
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error);
      } finally {
        setStaticLoading(false);
      }
    }
    fetchWeekly();
  }, []);

  // === Statistiques mensuelles === //
  useEffect(() => {
    async function fetchMonthly() {
      setMonthLoading(true);
      try {
        const resMonthly = await fetch(
          `/api/Stats/mounthly?month=${mounthofstats}`
        );
        setmounthlystats(await resMonthly.json());
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error);
      } finally {
        setMonthLoading(false);
      }
    }
    fetchMonthly();
  }, [mounthofstats]);

  // === Data Config === //
  const statCards = [
    {
      icon: Users,
      title: "Nouveaux Patients",
      value: stats.newPatients ?? 0,
    },
    {
      icon: Activity,
      title: "Consultations",
      value: stats.consultations ?? 0,
    },
    {
      icon: ClipboardList,
      title: "Traitements",
      value: stats.traitements ?? 0,
    },
    {
      icon: FileText,
      title: "Ordonnances",
      value: stats.ordonnances ?? 0,
    },
  ];

  const benefice = Number(finance?.periodBenefice) || 0;
  const financeCards = [
    {
      icon: TrendingUp,
      title: "Encaissé",
      value: money(finance?.totalEncaisse),
      hint: `${finance?.periodPaiementsCount ?? 0} versement(s)`,
      tone: "bg-emerald-50 text-emerald-600",
      valueTone: "text-emerald-700",
    },
    {
      icon: TrendingDown,
      title: "Dépenses",
      value: money(finance?.totalDepenses),
      hint: `${finance?.periodDepensesCount ?? 0} dépense(s)`,
      tone: "bg-rose-50 text-rose-600",
      valueTone: "text-rose-700",
    },
    {
      icon: PiggyBank,
      title: "Bénéfice net",
      value: money(benefice),
      hint: "Encaissé − Dépenses",
      tone:
        benefice >= 0
          ? "bg-[var(--color-100)] text-[var(--color-600)]"
          : "bg-orange-50 text-orange-600",
      valueTone: benefice >= 0 ? "text-gray-900" : "text-orange-700",
    },
    {
      icon: AlertCircle,
      title: "Reste à recouvrer",
      value: money(finance?.resteARecouvrer),
      hint: "Toutes périodes confondues",
      tone: "bg-amber-50 text-amber-600",
      valueTone: "text-amber-700",
    },
  ];

  const monthlyChartData = [
    { name: "Patients", value: mounthlystats.newPatients || 0 },
    { name: "Ordonnances", value: mounthlystats.ordonnances || 0 },
    { name: "Consultations", value: mounthlystats.consultations || 0 },
  ];

  const financeChartData = (finance?.activitePaiements || []).map((m) => ({
    label: m.label,
    Encaissé: m.montant,
    Dépenses: m.depenses,
  }));

  const showPeriodSkeleton = periodLoading || !rangeReady;

  // === UI === //
  return (
    <div className="min-h-screen p-6">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        {/* === HEADER + FILTRE PÉRIODE === */}
        <motion.div
          variants={fadeIn}
          className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 bg-[var(--color-600)] rounded-xl shadow-md">
              <dashboardHeader.icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {dashboardHeader.title}
              </h1>
              <p className="text-sm text-gray-600">
                {dashboardHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 xl:items-end">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-gray-200 bg-white p-1 shadow-sm">
              <CalendarRange className="mx-2 h-4 w-4 text-[var(--color-600)]" />
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all ${
                    period === p.id
                      ? "bg-[var(--color-600)] text-white shadow-sm"
                      : "text-gray-600 hover:bg-[var(--color-50)] hover:text-[var(--color-700)]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {period === "custom" && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <span>Du</span>
                <DatePickerFilter value={customStart} onChange={setCustomStart} />
                <span>au</span>
                <DatePickerFilter value={customEnd} onChange={setCustomEnd} />
              </div>
            )}
          </div>
        </motion.div>

        {/* === ACTIVITÉ SUR LA PÉRIODE === */}
        <motion.div variants={fadeIn} className="mb-3 flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-[var(--color-600)]" />
          <h2 className="text-lg font-semibold text-gray-900">Activité</h2>
          <span className="rounded-full bg-[var(--color-100)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-700)]">
            {rangeReady ? range.label : "Choisissez les deux dates"}
          </span>
        </motion.div>
        <motion.div
          variants={staggerContainer}
          className="grid gap-5 md:grid-cols-2 xl:grid-cols-4 mb-10"
        >
          {statCards.map((card, i) => (
            <motion.div key={i} variants={fadeIn}>
              <Card className="border border-gray-200 hover:shadow-md transition-shadow">
                <CardHeader className="space-y-3">
                  <div className="p-2.5 bg-[var(--color-100)] rounded-lg w-fit">
                    <card.icon className="w-5 h-5 text-[var(--color-600)]" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900 mb-1">
                      {showPeriodSkeleton ? (
                        <Skeleton className="h-8 w-14 bg-gray-200" />
                      ) : (
                        card.value
                      )}
                    </div>
                    <CardTitle className="text-sm font-medium text-gray-700">
                      {card.title}
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-500">
                      {range.label}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* === FINANCES <motion.div variants={fadeIn} className="mb-3 flex items-center gap-2">
          <Wallet className="h-5 w-5 text-[var(--color-600)]" />
          <h2 className="text-lg font-semibold text-gray-900">Finances</h2>
        </motion.div>
        <motion.div
          variants={staggerContainer}
          className="grid gap-5 md:grid-cols-2 xl:grid-cols-4 mb-6"
        >
          {financeCards.map((card, i) => (
            <motion.div key={i} variants={fadeIn}>
              <Card className="border border-gray-200 hover:shadow-md transition-shadow">
                <CardHeader className="space-y-3">
                  <div className={`p-2.5 rounded-lg w-fit ${card.tone}`}>
                    <card.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className={`text-xl font-bold mb-1 ${card.valueTone}`}>
                      {showPeriodSkeleton ? (
                        <Skeleton className="h-7 w-28 bg-gray-200" />
                      ) : (
                        card.value
                      )}
                    </div>
                    <CardTitle className="text-sm font-medium text-gray-700">
                      {card.title}
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-500">
                      {card.hint}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </motion.div>
          ))}
        </motion.div> === */}
       

        <motion.div variants={fadeIn} className="mb-10">
          <Card className="border border-gray-200">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">
                Encaissements et dépenses
              </CardTitle>
              <CardDescription className="text-sm text-gray-600">
                6 derniers mois
              </CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              {showPeriodSkeleton ? (
                <div className="h-full flex items-center justify-center">
                  <Skeleton className="h-64 w-full bg-gray-200" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={financeChartData}
                    margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="gEnc" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gDep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="label"
                      stroke="#6b7280"
                      style={{ fontSize: "12px" }}
                    />
                    <YAxis
                      stroke="#6b7280"
                      style={{ fontSize: "12px" }}
                      tickFormatter={(v) => Number(v).toLocaleString("fr-FR")}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => [money(value), name]}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Area
                      type="monotone"
                      dataKey="Encaissé"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#gEnc)"
                    />
                    <Area
                      type="monotone"
                      dataKey="Dépenses"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fill="url(#gDep)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* === WEEKLY CHARTS === */}
        <motion.div
          variants={staggerContainer}
          className="grid gap-6 lg:grid-cols-2"
        >
          {/* Patients */}
          <motion.div variants={fadeIn}>
            <Card className="border border-gray-200">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Patients de la semaine
                </CardTitle>
                <CardDescription className="text-sm text-gray-600">
                  Évolution journalière
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {staticLoading ? (
                  <div className="h-full flex items-center justify-center">
                    <Skeleton className="h-56 w-full bg-gray-200" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyPatientsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="week"
                        stroke="#6b7280"
                        style={{ fontSize: "12px" }}
                      />
                      <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar
                        dataKey="patients"
                        fill="#9333ea"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Consultations */}
          <motion.div variants={fadeIn}>
            <Card className="border border-gray-200">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Consultations de la semaine
                </CardTitle>
                <CardDescription className="text-sm text-gray-600">
                  Évolution journalière
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {staticLoading ? (
                  <div className="h-full flex items-center justify-center">
                    <Skeleton className="h-56 w-full bg-gray-200" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={consultationsWeekly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="week"
                        stroke="#6b7280"
                        style={{ fontSize: "12px" }}
                      />
                      <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar
                        dataKey="consultations"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* === HOURLY AVERAGE CHART === */}
        <motion.div variants={fadeIn} className="w-full mt-10">
          <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-all w-full">
            <CardHeader className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-xl">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Moyenne de consultations par heure
                </CardTitle>
                <CardDescription className="text-sm text-gray-600">
                  Activité horaire moyenne — {range.label}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="h-96">
              {showPeriodSkeleton ? (
                <div className="h-full flex items-center justify-center">
                  <Skeleton className="h-72 w-full bg-gray-200" />
                </div>
              ) : hourlyConsultations.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-gray-500">
                  Aucune consultation sur cette période
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={hourlyConsultations}
                    margin={{ top: 10, right: 30, left: 10, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="hour"
                      stroke="#6b7280"
                      style={{ fontSize: "12px" }}
                    />
                    <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelStyle={{ fontWeight: "bold" }}
                      formatter={(value) => [`${value} consultations`, "Moyenne"]}
                    />
                    <Bar
                      dataKey="average"
                      fill="#3b82f6"
                      radius={[6, 6, 0, 0]}
                      barSize={25}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* === MONTHLY STATS === */}
        <motion.div variants={fadeIn} className="mt-10 lg:col-span-2">
          <Card className="border border-gray-200">
            <CardHeader className="flex justify-between items-center">
              <div>
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Statistiques mensuelles
                </CardTitle>
                <CardDescription className="text-sm text-gray-600">
                  {monthNames[mounthofstats - 1]}{" "}
                  {mounthlystats.year || new Date().getFullYear()}
                </CardDescription>
              </div>
              <NativeSelect
                value={mounthofstats}
                onChange={(e) => setmounthofstats(Number(e.target.value))}
                className="w-40"
              >
                {monthNames.map((m, i) => (
                  <option key={i} value={i + 1}>
                    {m}
                  </option>
                ))}
              </NativeSelect>
            </CardHeader>
            <CardContent className="h-80">
              {monthLoading ? (
                <div className="h-full flex items-center justify-center">
                  <Skeleton className="h-64 w-full bg-gray-200" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} barSize={60}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="name"
                      stroke="#6b7280"
                      style={{ fontSize: "12px" }}
                    />
                    <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="value" fill="#9333ea" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
