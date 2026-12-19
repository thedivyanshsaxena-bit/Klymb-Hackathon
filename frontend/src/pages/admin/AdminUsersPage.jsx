import { useCallback, useEffect, useState } from "react";
import { Edit3, RefreshCw, Search, UserPlus, Users } from "lucide-react";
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
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS } from "../../utils/constants";
import { formatDate } from "../../utils/formatters";

const ROLE_BADGE_MAP = {
  admin: "indigo",
  doctor: "primary",
  receptionist: "info",
  patient: "neutral",
};

const EMPTY_STAFF_FORM = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  role: "doctor",
  departmentId: "",
  specialization: "",
  roomNumber: "",
  deskNumber: "",
  defaultSlotMinutes: 15,
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const [userList, deptList] = await Promise.all([
        adminService.listUsers(params),
        adminService.listDepartments(),
      ]);
      setUsers(userList);
      setDepartments(deptList);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load users."));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openCreate = () => {
    setStaffForm({
      ...EMPTY_STAFF_FORM,
      departmentId: departments[0]?.id ? String(departments[0].id) : "",
    });
    setFormError("");
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        fullName: staffForm.fullName.trim(),
        email: staffForm.email.trim(),
        phone: staffForm.phone.trim() || undefined,
        password: staffForm.password,
        role: staffForm.role,
        departmentId: staffForm.departmentId ? Number(staffForm.departmentId) : null,
        specialization: staffForm.role === "doctor" ? staffForm.specialization.trim() : null,
        roomNumber: staffForm.role === "doctor" ? staffForm.roomNumber.trim() || null : null,
        deskNumber: staffForm.role === "receptionist" ? staffForm.deskNumber.trim() || null : null,
        defaultSlotMinutes: Number(staffForm.defaultSlotMinutes) || 15,
      };
      await adminService.createStaffUser(payload);
      showToast({
        type: "success",
        title: "Staff account created",
        message: `${payload.fullName} added as ${ROLE_LABELS[payload.role]}.`,
      });
      setCreateOpen(false);
      loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to create staff account."));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u) => {
    try {
      await adminService.updateUserStatus(u.id, { isActive: !u.isActive });
      showToast({
        type: "info",
        title: u.isActive ? "Account deactivated" : "Account reactivated",
        message: `${u.fullName}'s access has been updated.`,
      });
      loadData();
    } catch (err) {
      showToast({
        type: "error",
        title: "Update failed",
        message: getApiErrorMessage(err, "Unable to update account status."),
      });
    }
  };

  const openEdit = (u) => {
    setEditUser(u);
    setEditForm({
      departmentId: u.departmentId ? String(u.departmentId) : "",
      specialization: u.specialization || "",
      roomNumber: u.roomNumber || "",
      deskNumber: u.deskNumber || "",
      availabilityStatus: u.availabilityStatus || "available",
    });
    setFormError("");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setSaving(true);
    setFormError("");
    try {
      const payload = {};
      if (editUser.role === "doctor") {
        payload.departmentId = editForm.departmentId ? Number(editForm.departmentId) : undefined;
        payload.specialization = editForm.specialization.trim();
        payload.roomNumber = editForm.roomNumber.trim() || null;
        payload.availabilityStatus = editForm.availabilityStatus;
      } else if (editUser.role === "receptionist") {
        payload.departmentId = editForm.departmentId ? Number(editForm.departmentId) : null;
        payload.deskNumber = editForm.deskNumber.trim() || null;
      }
      await adminService.updateUserStatus(editUser.id, payload);
      showToast({
        type: "success",
        title: "Staff details updated",
        message: `${editUser.fullName} updated successfully.`,
      });
      setEditUser(null);
      loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to update staff details."));
    } finally {
      setSaving(false);
    }
  };

  const deptOptions = departments.map((d) => ({
    value: String(d.id),
    label: `${d.name} (${d.code})`,
  }));

  return (
    <AdminLayout
      title="Staff & Users Management"
      subtitle="Create doctor, receptionist & admin accounts and manage access permissions"
      rightSlot={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadData}>
            Refresh
          </Button>
          <Button size="sm" leftIcon={UserPlus} onClick={openCreate}>
            Add Staff
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Card>
          <CardContent className="py-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input
                icon={Search}
                className="sm:col-span-2"
                placeholder="Search by name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Select
                placeholder="All Roles"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                options={[
                  { value: "admin", label: "Administrators" },
                  { value: "doctor", label: "Doctors" },
                  { value: "receptionist", label: "Receptionists" },
                  { value: "patient", label: "Patients" },
                ]}
              />
              <Select
                placeholder="All Statuses"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Deactivated" },
                ]}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          {loading && (
            <div className="p-6">
              <SkeletonTable rows={6} cols={6} />
            </div>
          )}

          {!loading && error && (
            <div className="p-6">
              <ErrorState title="Could not load users" message={error} onRetry={loadData} />
            </div>
          )}

          {!loading && !error && users.length === 0 && (
            <EmptyState
              icon={Users}
              title="No matching users"
              description="Try adjusting your search or role filters."
            />
          )}

          {!loading && !error && users.length > 0 && (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>User</TableHeaderCell>
                  <TableHeaderCell>Role</TableHeaderCell>
                  <TableHeaderCell>Assignment</TableHeaderCell>
                  <TableHeaderCell>Joined</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">Actions</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div>
                          <p className="font-semibold text-main">
                            {u.fullName}{" "}
                            {isSelf && (
                              <span className="text-xs font-normal text-primary">(You)</span>
                            )}
                          </p>
                          <p className="text-xs text-muted">{u.email}</p>
                          {u.phone && <p className="text-xs text-muted">{u.phone}</p>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ROLE_BADGE_MAP[u.role] || "neutral"}>
                          {ROLE_LABELS[u.role] || u.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {u.role === "doctor" && (
                          <div className="text-xs">
                            <p className="font-medium text-main">
                              {u.departmentName || "Unassigned"}
                            </p>
                            <p className="text-muted">
                              {u.specialization}
                              {u.roomNumber ? ` • ${u.roomNumber}` : ""}
                            </p>
                          </div>
                        )}
                        {u.role === "receptionist" && (
                          <div className="text-xs">
                            <p className="font-medium text-main">
                              {u.departmentName || "All Desks"}
                            </p>
                            <p className="text-muted">{u.deskNumber || "No desk assigned"}</p>
                          </div>
                        )}
                        {u.role === "admin" && (
                          <span className="text-xs text-muted">Hospital-wide</span>
                        )}
                        {u.role === "patient" && (
                          <span className="text-xs text-muted">
                            {u.accessibilityPreference
                              ? `Access: ${u.accessibilityPreference}`
                              : "Standard patient"}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted">
                        {formatDate(u.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.isActive ? "success" : "danger"} dot>
                          {u.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          {(u.role === "doctor" || u.role === "receptionist") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              leftIcon={Edit3}
                              onClick={() => openEdit(u)}
                            >
                              Edit
                            </Button>
                          )}
                          {!isSelf && (
                            <Button
                              size="sm"
                              variant={u.isActive ? "outline" : "primary"}
                              onClick={() => toggleActive(u)}
                            >
                              {u.isActive ? "Deactivate" : "Activate"}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      {/* Create Staff Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        title="Add Staff Account"
        description="Public signup only creates patients. Authorized staff accounts are created here."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="create-staff-form" loading={saving}>
              Create Account
            </Button>
          </>
        }
      >
        <form id="create-staff-form" onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={staffForm.fullName}
              onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })}
              placeholder="Dr. Meera Iyer"
            />
            <Select
              label="Role"
              required
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              options={[
                { value: "doctor", label: "Doctor" },
                { value: "receptionist", label: "Receptionist" },
                { value: "admin", label: "Administrator" },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address"
              type="email"
              required
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              placeholder="meera.iyer@mediqueue.demo"
            />
            <Input
              label="Phone Number"
              value={staffForm.phone}
              onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
              placeholder="9876543210"
            />
          </div>
          <Input
            label="Temporary Password"
            type="password"
            required
            minLength={8}
            hint="Minimum 8 characters. Share securely with the staff member."
            value={staffForm.password}
            onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
          />
          {staffForm.role !== "admin" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label={staffForm.role === "doctor" ? "Department" : "Primary Department (Optional)"}
                required={staffForm.role === "doctor"}
                placeholder="Select department"
                value={staffForm.departmentId}
                onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })}
                options={deptOptions}
              />
              {staffForm.role === "doctor" ? (
                <Input
                  label="Specialization"
                  required
                  value={staffForm.specialization}
                  onChange={(e) => setStaffForm({ ...staffForm, specialization: e.target.value })}
                  placeholder="e.g., Pediatrics"
                />
              ) : (
                <Input
                  label="Desk Number"
                  value={staffForm.deskNumber}
                  onChange={(e) => setStaffForm({ ...staffForm, deskNumber: e.target.value })}
                  placeholder="Desk B2"
                />
              )}
            </div>
          )}
          {staffForm.role === "doctor" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Room Number"
                value={staffForm.roomNumber}
                onChange={(e) => setStaffForm({ ...staffForm, roomNumber: e.target.value })}
                placeholder="Room 205"
              />
              <Input
                label="Default Slot Length (min)"
                type="number"
                min={5}
                max={60}
                value={staffForm.defaultSlotMinutes}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, defaultSlotMinutes: e.target.value })
                }
              />
            </div>
          )}
        </form>
      </Modal>

      {/* Edit Staff Modal */}
      <Modal
        isOpen={Boolean(editUser)}
        onClose={() => !saving && setEditUser(null)}
        title={editUser ? `Edit ${editUser.fullName}` : "Edit Staff"}
        description="Update department assignment or consultation details."
        footer={
          <>
            <Button variant="outline" onClick={() => setEditUser(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-staff-form" loading={saving}>
              Save Changes
            </Button>
          </>
        }
      >
        {editUser && (
          <form id="edit-staff-form" onSubmit={handleSaveEdit} className="space-y-4">
            {formError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}
            <Select
              label="Assigned Department"
              placeholder={editUser.role === "receptionist" ? "All Desks" : "Select department"}
              value={editForm.departmentId || ""}
              onChange={(e) => setEditForm({ ...editForm, departmentId: e.target.value })}
              options={deptOptions}
            />
            {editUser.role === "doctor" && (
              <>
                <Input
                  label="Specialization"
                  required
                  value={editForm.specialization || ""}
                  onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Room Number"
                    value={editForm.roomNumber || ""}
                    onChange={(e) => setEditForm({ ...editForm, roomNumber: e.target.value })}
                  />
                  <Select
                    label="Availability"
                    value={editForm.availabilityStatus || "available"}
                    onChange={(e) =>
                      setEditForm({ ...editForm, availabilityStatus: e.target.value })
                    }
                    options={[
                      { value: "available", label: "Available" },
                      { value: "busy", label: "Busy" },
                      { value: "on_break", label: "On Break" },
                      { value: "offline", label: "Offline" },
                    ]}
                  />
                </div>
              </>
            )}
            {editUser.role === "receptionist" && (
              <Input
                label="Desk Number"
                value={editForm.deskNumber || ""}
                onChange={(e) => setEditForm({ ...editForm, deskNumber: e.target.value })}
              />
            )}
          </form>
        )}
      </Modal>
    </AdminLayout>
  );
}
