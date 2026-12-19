import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getAdminOverview,
  getAnalyticsBundle,
  getCrowdHeatmap,
  getNoShowAnalysis,
  getRushPrediction,
  getStaffSuggestions,
} from "../services/rushAnalyticsService.js";
import {
  createDepartment,
  createStaffUser,
  listAllDepartments,
  listAuditLogs,
  listUsers,
  updateDepartment,
  updateUserByAdmin,
} from "../services/adminManagementService.js";

export const overview = asyncHandler(async (_req, res) => {
  const data = await getAdminOverview();
  res.status(200).json({ success: true, data });
});

export const crowdHeatmap = asyncHandler(async (_req, res) => {
  const data = await getCrowdHeatmap();
  res.status(200).json({ success: true, data });
});

export const rushPrediction = asyncHandler(async (_req, res) => {
  const data = await getRushPrediction();
  res.status(200).json({ success: true, data });
});

export const staffSuggestions = asyncHandler(async (_req, res) => {
  const data = await getStaffSuggestions();
  res.status(200).json({ success: true, data });
});

export const noShowAnalysis = asyncHandler(async (_req, res) => {
  const data = await getNoShowAnalysis();
  res.status(200).json({ success: true, data });
});

export const analytics = asyncHandler(async (_req, res) => {
  const data = await getAnalyticsBundle();
  res.status(200).json({ success: true, data });
});

// Phase 10: Departments CRUD
export const listDepartments = asyncHandler(async (_req, res) => {
  const departments = await listAllDepartments();
  res.status(200).json({ success: true, data: { departments } });
});

export const createDept = asyncHandler(async (req, res) => {
  const department = await createDepartment(req.body, req.user.id, req.ip);
  req.app.get("socketEmitters")?.emitDepartmentQueueUpdated?.(department.id);
  res.status(201).json({ success: true, data: { department } });
});

export const updateDept = asyncHandler(async (req, res) => {
  const department = await updateDepartment(
    req.params.id,
    req.body,
    req.user.id,
    req.ip
  );
  req.app.get("socketEmitters")?.emitDepartmentQueueUpdated?.(department.id);
  res.status(200).json({ success: true, data: { department } });
});

// Phase 10: Staff & Users Management
export const getUsers = asyncHandler(async (req, res) => {
  const users = await listUsers(req.query);
  res.status(200).json({ success: true, data: { users } });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await createStaffUser(req.body, req.user.id, req.ip);
  res.status(201).json({ success: true, data: { user } });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await updateUserByAdmin(
    req.params.id,
    req.body,
    req.user.id,
    req.ip
  );
  res.status(200).json({ success: true, data: { user } });
});

// Phase 10: Audit Logs
export const getAuditLogs = asyncHandler(async (req, res) => {
  const data = await listAuditLogs(req.query);
  res.status(200).json({ success: true, data });
});
