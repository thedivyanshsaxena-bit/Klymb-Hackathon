import { Router } from "express";
import {
  analytics,
  createDept,
  createUser,
  crowdHeatmap,
  getAuditLogs,
  getUsers,
  listDepartments,
  noShowAnalysis,
  overview,
  rushPrediction,
  staffSuggestions,
  updateDept,
  updateUser,
} from "../controllers/adminController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createDepartmentSchema,
  createStaffUserSchema,
  idParamSchema,
  listAuditLogsQuerySchema,
  listUsersQuerySchema,
  updateDepartmentSchema,
  updateUserSchema,
} from "../validators/adminValidators.js";

const router = Router();

router.use(authenticate);

// Crowd heatmap is shared between Admin and Receptionist
router.get("/crowd-heatmap", authorize("admin", "receptionist"), crowdHeatmap);

// Admin-only analytics & rush intelligence
router.get("/overview", authorize("admin"), overview);
router.get("/rush-prediction", authorize("admin"), rushPrediction);
router.get("/staff-suggestions", authorize("admin"), staffSuggestions);
router.get("/no-show-analysis", authorize("admin"), noShowAnalysis);
router.get("/analytics", authorize("admin"), analytics);

// Admin-only department management
router.get("/departments", authorize("admin"), listDepartments);
router.post(
  "/departments",
  authorize("admin"),
  validate(createDepartmentSchema),
  createDept
);
router.patch(
  "/departments/:id",
  authorize("admin"),
  validate(idParamSchema, "params"),
  validate(updateDepartmentSchema),
  updateDept
);

// Admin-only staff & user management
router.get(
  "/users",
  authorize("admin"),
  validate(listUsersQuerySchema, "query"),
  getUsers
);
router.post(
  "/users",
  authorize("admin"),
  validate(createStaffUserSchema),
  createUser
);
router.patch(
  "/users/:id",
  authorize("admin"),
  validate(idParamSchema, "params"),
  validate(updateUserSchema),
  updateUser
);

// Admin-only audit logs
router.get(
  "/audit-logs",
  authorize("admin"),
  validate(listAuditLogsQuerySchema, "query"),
  getAuditLogs
);

export default router;
