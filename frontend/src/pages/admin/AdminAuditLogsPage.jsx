import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, RefreshCw, Search } from "lucide-react";
import AdminLayout from "./AdminLayout";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/formatters";

function getActionVariant(action = "") {
  if (action.includes("PRIORITY") || action.includes("DEACTIVATED")) return "danger";
  if (action.includes("CREATED") || action.includes("REGISTERED") || action.includes("ACTIVATED"))
    return "success";
  if (action.includes("CANCELLED") || action.includes("NO_SHOW")) return "warning";
  return "info";
}

export default function AdminAuditLogsPage() {
  const [data, setData] = useState({ logs: [], availableActions: [], pagination: { page: 1, totalPages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 25 };
      if (search.trim()) params.search = search.trim();
      if (actionFilter) params.action = actionFilter;
      if (entityFilter) params.entityType = entityFilter;
      const result = await adminService.listAuditLogs(params);
      setData(result);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load audit logs."));
    } finally {
      setLoading(false);
    }
  }, [page, search, actionFilter, entityFilter]);

  useEffect(() => {
    const timer = setTimeout(loadLogs, 200);
    return () => clearTimeout(timer);
  }, [loadLogs]);

  const { logs, availableActions, pagination } = data;

  return (
    <AdminLayout
      title="Audit Logs"
      subtitle="Immutable trail of queue overrides, staff changes, bookings & security actions"
      rightSlot={
        <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadLogs}>
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <Card>
          <CardContent className="py-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input
                icon={Search}
                className="sm:col-span-2"
                placeholder="Search actor, action, or metadata..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <Select
                placeholder="All Actions"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                options={availableActions.map((a) => ({ value: a, label: a }))}
              />
              <Select
                placeholder="All Entities"
                value={entityFilter}
                onChange={(e) => {
                  setEntityFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "queue_token", label: "Queue Token" },
                  { value: "appointment", label: "Appointment" },
                  { value: "user", label: "User" },
                  { value: "department", label: "Department" },
                ]}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          {loading && (
            <div className="p-6">
              <SkeletonTable rows={6} cols={5} />
            </div>
          )}

          {!loading && error && (
            <div className="p-6">
              <ErrorState title="Could not load audit logs" message={error} onRetry={loadLogs} />
            </div>
          )}

          {!loading && !error && logs.length === 0 && (
            <EmptyState
              icon={ClipboardList}
              title="No audit events found"
              description="Sensitive actions, priority overrides, and admin updates are recorded automatically."
            />
          )}

          {!loading && !error && logs.length > 0 && (
            <>
              <Table>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Timestamp</TableHeaderCell>
                    <TableHeaderCell>Actor</TableHeaderCell>
                    <TableHeaderCell>Action</TableHeaderCell>
                    <TableHeaderCell>Entity</TableHeaderCell>
                    <TableHeaderCell className="text-right">Details</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs text-muted whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium text-main">{log.actorName}</p>
                        <p className="text-xs text-muted">
                          {log.actorRole ? `${log.actorRole}` : "system"}
                          {log.ipAddress ? ` • ${log.ipAddress}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getActionVariant(log.action)}>{log.action}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted">
                        <span className="font-medium text-main">{log.entityType}</span>
                        {log.entityId != null ? ` #${log.entityId}` : ""}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedLog(log)}
                        >
                          Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="px-6 py-3.5 border-t border-subtle flex items-center justify-between text-xs text-muted">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={ChevronLeft}
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    rightIcon={ChevronRight}
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? selectedLog.action : "Audit Details"}
        description={
          selectedLog
            ? `${formatDateTime(selectedLog.createdAt)} • By ${selectedLog.actorName}`
            : undefined
        }
        footer={
          <Button variant="outline" onClick={() => setSelectedLog(null)}>
            Close
          </Button>
        }
      >
        {selectedLog && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-muted/50 border border-subtle p-3">
              <div>
                <p className="text-muted">Entity</p>
                <p className="font-semibold text-main mt-0.5">
                  {selectedLog.entityType}
                  {selectedLog.entityId != null ? ` #${selectedLog.entityId}` : ""}
                </p>
              </div>
              <div>
                <p className="text-muted">IP Address</p>
                <p className="font-semibold text-main mt-0.5">
                  {selectedLog.ipAddress || "Not captured"}
                </p>
              </div>
            </div>
            <div>
              <p className="text-muted font-medium mb-1.5">Metadata Payload</p>
              <pre className="rounded-xl bg-slate-950 text-teal-200 p-4 overflow-x-auto text-[11px] leading-relaxed">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
