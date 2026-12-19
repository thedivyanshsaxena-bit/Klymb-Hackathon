import { useCallback, useEffect, useState } from "react";
import { Building2, Clock, Edit3, Plus, RefreshCw, Users } from "lucide-react";
import AdminLayout from "./AdminLayout";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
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
import { useToast } from "../../context/ToastContext";

const INITIAL_FORM = {
  name: "",
  code: "",
  description: "",
  locationWing: "",
  avgConsultationMinutes: 10,
  lowCrowdMax: 5,
  mediumCrowdMax: 12,
  noshowGraceMinutes: 15,
  walkInEnabled: true,
  openTime: "08:00",
  closeTime: "20:00",
  workingDays: "Mon,Tue,Wed,Thu,Fri,Sat",
  isActive: true,
};

export default function AdminDepartmentsPage() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await adminService.listDepartments();
      setDepartments(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load departments."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || "",
      locationWing: dept.locationWing || "",
      avgConsultationMinutes: dept.avgConsultationMinutes,
      lowCrowdMax: dept.lowCrowdMax,
      mediumCrowdMax: dept.mediumCrowdMax,
      noshowGraceMinutes: dept.noshowGraceMinutes,
      walkInEnabled: dept.walkInEnabled,
      openTime: dept.openTime || "08:00",
      closeTime: dept.closeTime || "20:00",
      workingDays: dept.workingDays || "Mon,Tue,Wed,Thu,Fri,Sat",
      isActive: dept.isActive,
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        avgConsultationMinutes: Number(form.avgConsultationMinutes),
        lowCrowdMax: Number(form.lowCrowdMax),
        mediumCrowdMax: Number(form.mediumCrowdMax),
        noshowGraceMinutes: Number(form.noshowGraceMinutes),
      };
      if (editing) {
        await adminService.updateDepartment(editing.id, payload);
        showToast({
          type: "success",
          title: "Department updated",
          message: `${payload.name} configuration saved.`,
        });
      } else {
        await adminService.createDepartment(payload);
        showToast({
          type: "success",
          title: "Department created",
          message: `${payload.name} (${payload.code}) is ready for queues.`,
        });
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to save department."));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (dept) => {
    try {
      await adminService.updateDepartment(dept.id, { isActive: !dept.isActive });
      showToast({
        type: "info",
        title: dept.isActive ? "Department paused" : "Department activated",
        message: `${dept.name} status updated.`,
      });
      loadDepartments();
    } catch (err) {
      showToast({
        type: "error",
        title: "Update failed",
        message: getApiErrorMessage(err, "Unable to change department status."),
      });
    }
  };

  return (
    <AdminLayout
      title="Department Management"
      subtitle="Configure operating hours, crowd thresholds, consultation duration & walk-in rules"
      rightSlot={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadDepartments}>
            Refresh
          </Button>
          <Button size="sm" leftIcon={Plus} onClick={openCreate}>
            Add Department
          </Button>
        </div>
      }
    >
      <Card>
        {loading && (
          <div className="p-6">
            <SkeletonTable rows={5} cols={6} />
          </div>
        )}

        {!loading && error && (
          <div className="p-6">
            <ErrorState title="Could not load departments" message={error} onRetry={loadDepartments} />
          </div>
        )}

        {!loading && !error && departments.length === 0 && (
          <EmptyState
            icon={Building2}
            title="No departments configured"
            description="Create your first hospital department to start accepting appointments and walk-ins."
            action={
              <Button leftIcon={Plus} onClick={openCreate}>
                Add Department
              </Button>
            }
          />
        )}

        {!loading && !error && departments.length > 0 && (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Department</TableHeaderCell>
                <TableHeaderCell>Hours</TableHeaderCell>
                <TableHeaderCell>Avg Consult</TableHeaderCell>
                <TableHeaderCell>Crowd Rules</TableHeaderCell>
                <TableHeaderCell>Staff / Queue</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {departments.map((dept) => (
                <TableRow key={dept.id}>
                  <TableCell>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-main">{dept.name}</span>
                        <Badge variant="primary">{dept.code}</Badge>
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        {dept.locationWing || "Location not set"}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">
                      <p className="font-medium text-main flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-muted" />
                        {dept.openTime} – {dept.closeTime}
                      </p>
                      <p className="text-muted mt-0.5">{dept.workingDays}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium text-main">
                      {dept.avgConsultationMinutes} min
                    </span>
                    <p className="text-xs text-muted">
                      Grace: {dept.noshowGraceMinutes}m
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-muted space-y-0.5">
                      <p>Low: ≤ {dept.lowCrowdMax}</p>
                      <p>Med: ≤ {dept.mediumCrowdMax}</p>
                      <p>High: &gt; {dept.mediumCrowdMax}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs space-y-0.5">
                      <p className="text-main flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-muted" />
                        {dept.doctorCount} doctor(s)
                      </p>
                      <p className="text-muted">{dept.activeQueueCount} active token(s)</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 items-start">
                      <Badge variant={dept.isActive ? "success" : "neutral"} dot>
                        {dept.isActive ? "Active" : "Paused"}
                      </Badge>
                      {dept.walkInEnabled ? (
                        <Badge variant="info">Walk-in On</Badge>
                      ) : (
                        <Badge variant="neutral">Appt Only</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={Edit3}
                        onClick={() => openEdit(dept)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={dept.isActive ? "outline" : "primary"}
                        onClick={() => toggleActive(dept)}
                      >
                        {dept.isActive ? "Pause" : "Activate"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add New Department"}
        description="All changes are recorded in the hospital audit log."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="dept-form" loading={saving}>
              {editing ? "Save Changes" : "Create Department"}
            </Button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Department Name"
              className="sm:col-span-2"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Dermatology"
            />
            <Input
              label="Short Code"
              required
              maxLength={10}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="DER"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location / Wing"
              value={form.locationWing}
              onChange={(e) => setForm({ ...form, locationWing: e.target.value })}
              placeholder="Block B, 3rd Floor"
            />
            <Input
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short summary for patients"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input
              label="Avg Consult (min)"
              type="number"
              min={3}
              max={120}
              required
              value={form.avgConsultationMinutes}
              onChange={(e) => setForm({ ...form, avgConsultationMinutes: e.target.value })}
            />
            <Input
              label="No-show Grace (m)"
              type="number"
              min={5}
              max={120}
              required
              value={form.noshowGraceMinutes}
              onChange={(e) => setForm({ ...form, noshowGraceMinutes: e.target.value })}
            />
            <Input
              label="Low Crowd ≤"
              type="number"
              min={1}
              max={100}
              required
              value={form.lowCrowdMax}
              onChange={(e) => setForm({ ...form, lowCrowdMax: e.target.value })}
            />
            <Input
              label="Medium Crowd ≤"
              type="number"
              min={2}
              max={200}
              required
              value={form.mediumCrowdMax}
              onChange={(e) => setForm({ ...form, mediumCrowdMax: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Opening Time"
              type="time"
              required
              value={form.openTime}
              onChange={(e) => setForm({ ...form, openTime: e.target.value })}
            />
            <Input
              label="Closing Time"
              type="time"
              required
              value={form.closeTime}
              onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
            />
            <Input
              label="Working Days"
              required
              value={form.workingDays}
              onChange={(e) => setForm({ ...form, workingDays: e.target.value })}
              placeholder="Mon,Tue,Wed,Thu,Fri,Sat"
            />
          </div>
          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-main cursor-pointer">
              <input
                type="checkbox"
                checked={form.walkInEnabled}
                onChange={(e) => setForm({ ...form, walkInEnabled: e.target.checked })}
                className="h-4 w-4 rounded border-subtle accent-teal-600"
              />
              Allow patient walk-in tokens
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-main cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-subtle accent-teal-600"
              />
              Department active
            </label>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
