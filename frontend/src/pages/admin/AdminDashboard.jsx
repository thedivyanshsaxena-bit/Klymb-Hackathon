import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  RefreshCw,
  Ticket,
  Users,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AdminLayout from "./AdminLayout";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  SkeletonCard,
  StatCard,
} from "../../components/ui";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useTheme } from "../../context/ThemeContext";
import { useSocket } from "../../context/SocketContext";
import { CROWD_LEVEL_META } from "../../utils/constants";

const BAR_PALETTE_LIGHT = ["#0D9488", "#0284C7", "#6366F1", "#F59E0B", "#10B981"];
const BAR_PALETTE_DARK = ["#2DD4BF", "#38BDF8", "#818CF8", "#FBBF24", "#34D399"];

export default function AdminDashboard() {
  const { isDark } = useTheme();
  const socketCtx = useSocket();

  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [heatmap, setHeatmap] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [noShow, setNoShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ov, an, hm, sg, ns] = await Promise.all([
        adminService.getOverview(),
        adminService.getAnalytics(),
        adminService.getCrowdHeatmap(),
        adminService.getStaffSuggestions(),
        adminService.getNoShowAnalysis(),
      ]);
      setOverview(ov);
      setAnalytics(an);
      setHeatmap(hm);
      setSuggestions(sg);
      setNoShow(ns);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load admin analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socketCtx?.socket) return undefined;
    const handleCrowd = () => loadDashboard();
    socketCtx.socket.on("crowd:updated", handleCrowd);
    return () => socketCtx.socket.off("crowd:updated", handleCrowd);
  }, [socketCtx, loadDashboard]);

  const gridColor = isDark ? "#263449" : "#E2E8F0";
  const axisColor = isDark ? "#94A3B8" : "#64748B";
  const primaryColor = isDark ? "#2DD4BF" : "#0D9488";
  const secondaryColor = isDark ? "#38BDF8" : "#0284C7";
  const warningColor = isDark ? "#FBBF24" : "#D97706";
  const tooltipStyle = {
    backgroundColor: isDark ? "#151F30" : "#FFFFFF",
    borderColor: gridColor,
    borderRadius: "12px",
    color: isDark ? "#F1F5F9" : "#172B3A",
    fontSize: "12px",
  };
  const palette = isDark ? BAR_PALETTE_DARK : BAR_PALETTE_LIGHT;

  return (
    <AdminLayout
      title="Analytics Overview"
      subtitle="Live hospital operations, queue throughput, and crowd metrics from MySQL"
      rightSlot={
        <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadDashboard}>
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && error && (
          <ErrorState
            title="Could not load analytics"
            message={error}
            onRetry={loadDashboard}
          />
        )}

        {!loading && !error && overview && (
          <>
            {/* Top KPI row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Registered Patients"
                value={overview.totalPatients}
                sublabel="Total accounts in system"
                icon={Users}
              />
              <StatCard
                label="Today's Appointments"
                value={overview.todaysAppointments}
                sublabel={overview.date}
                icon={CalendarDays}
                accentClass="bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400"
              />
              <StatCard
                label="Tokens Issued Today"
                value={overview.totalTokensToday}
                sublabel={`${overview.waitingNow} waiting right now`}
                icon={Ticket}
                accentClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400"
              />
              <StatCard
                label="Avg Wait Time"
                value={`${overview.avgWaitMinutes} min`}
                sublabel="From token creation to consult"
                icon={Clock}
                accentClass="bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
              />
            </div>

            {/* Secondary KPI row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                label="Waiting / Called"
                value={overview.waitingNow}
                sublabel="Active patients in queue"
                icon={Activity}
                accentClass="bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
              />
              <StatCard
                label="Completed Today"
                value={overview.completedToday}
                sublabel="Finished consultations"
                icon={CheckCircle2}
                accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
              />
              <StatCard
                label="Cancelled / No-show"
                value={`${overview.cancelledToday} / ${overview.noShowToday}`}
                sublabel="Today's missed or cancelled tokens"
                icon={XCircle}
                accentClass="bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
              />
            </div>

            {/* Staff Alerts Banner (if any) */}
            {suggestions?.suggestions?.length > 0 && (
              <Card className="border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20">
                <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-main">
                        {suggestions.suggestions.length} staffing review prompt
                        {suggestions.suggestions.length > 1 ? "s" : ""} active
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {suggestions.suggestions[0].recommendation}
                      </p>
                    </div>
                  </div>
                  <Link to="/admin/crowd" className="shrink-0">
                    <Button size="sm" variant="outline" rightIcon={ArrowRight}>
                      View Rush Intel
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Department Distribution (30 Days)</CardTitle>
                    <CardDescription>Total queue tokens generated per department</CardDescription>
                  </div>
                  <Building2 className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  {!analytics?.departmentDistribution?.length ? (
                    <EmptyState
                      icon={Building2}
                      title="No token history yet"
                      description="Tokens generated in departments will appear here."
                    />
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.departmentDistribution}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                          <XAxis
                            dataKey="code"
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar dataKey="totalTokens" name="Tokens" radius={[8, 8, 0, 0]}>
                            {analytics.departmentDistribution.map((entry, idx) => (
                              <Cell key={entry.code} fill={palette[idx % palette.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Average Wait by Department (30 Days)</CardTitle>
                    <CardDescription>Mean minutes from token creation to consultation start</CardDescription>
                  </div>
                  <Clock className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  {!analytics?.avgWaitByDepartment?.length ? (
                    <EmptyState
                      icon={Clock}
                      title="No completed consultations yet"
                      description="Actual wait durations populate as consultations begin."
                    />
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.avgWaitByDepartment}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                          <XAxis
                            dataKey="code"
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar
                            dataKey="avgWaitMinutes"
                            name="Avg Wait (min)"
                            fill={secondaryColor}
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Peak Hospital Hours (30 Days)</CardTitle>
                    <CardDescription>Patient arrivals grouped by hour of day</CardDescription>
                  </div>
                  <Activity className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  {!analytics?.peakHours?.length ? (
                    <EmptyState
                      icon={Activity}
                      title="No arrival logs yet"
                      description="Peak hours will chart automatically as visits are recorded."
                    />
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.peakHours}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Area
                            type="monotone"
                            dataKey="arrivals"
                            name="Arrivals"
                            stroke={primaryColor}
                            fill={primaryColor}
                            fillOpacity={0.18}
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>No-Show Trend (14 Days)</CardTitle>
                    <CardDescription>Daily scheduled appointments vs. missed visits</CardDescription>
                  </div>
                  <XCircle className="h-5 w-5 text-amber-500" />
                </CardHeader>
                <CardContent>
                  {!noShow?.recentTrend?.length ? (
                    <EmptyState
                      icon={CalendarDays}
                      title="No recent appointments"
                      description="Appointment attendance trends will show here once bookings exist."
                    />
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={noShow.recentTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                          <XAxis
                            dataKey="date"
                            tick={{ fill: axisColor, fontSize: 11 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={{ stroke: gridColor }}
                            tickLine={false}
                          />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar
                            dataKey="total"
                            name="Total Appts"
                            fill={primaryColor}
                            radius={[6, 6, 0, 0]}
                          />
                          <Bar
                            dataKey="noShows"
                            name="No-shows"
                            fill={warningColor}
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Live Crowd Snapshot */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Live Crowd Status Snapshot</CardTitle>
                  <CardDescription>Quick view of active queues across departments</CardDescription>
                </div>
                <Link to="/admin/crowd">
                  <Button size="sm" variant="ghost" rightIcon={ArrowRight}>
                    Full Heatmap
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {!heatmap?.departments?.length ? (
                  <EmptyState
                    icon={Building2}
                    title="No active departments"
                    description="Add departments in Admin to track crowd levels."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {heatmap.departments.map((dept) => {
                      const meta =
                        CROWD_LEVEL_META[dept.crowdLevel] || CROWD_LEVEL_META.LOW;
                      return (
                        <div
                          key={dept.id}
                          className="rounded-xl border border-subtle bg-surface-muted/40 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold uppercase text-muted">
                              {dept.code}
                            </span>
                            <Badge variant={meta.variant} dot>
                              {dept.crowdLevel}
                            </Badge>
                          </div>
                          <p className="text-sm font-semibold text-main truncate">
                            {dept.name}
                          </p>
                          <p className="text-xs text-muted">
                            {dept.waitingCount} waiting • {dept.activeDoctors} doc(s)
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
