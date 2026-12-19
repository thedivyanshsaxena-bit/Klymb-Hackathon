import { z } from "zod";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const normalizeTime = (val) => {
  if (!val) return val;
  return val.length === 5 ? `${val}:00` : val;
};

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid ID parameter"),
});

export const createDepartmentSchema = z
  .object({
    name: z.string().trim().min(2, "Department name must be at least 2 characters").max(100),
    code: z
      .string()
      .trim()
      .min(2, "Code must be 2–10 characters")
      .max(10)
      .transform((v) => v.toUpperCase()),
    description: z.string().trim().max(255).optional().nullable(),
    locationWing: z.string().trim().max(100).optional().nullable(),
    avgConsultationMinutes: z.coerce.number().int().min(3).max(120).default(10),
    lowCrowdMax: z.coerce.number().int().min(1).max(100).default(5),
    mediumCrowdMax: z.coerce.number().int().min(2).max(200).default(12),
    noshowGraceMinutes: z.coerce.number().int().min(5).max(120).default(15),
    walkInEnabled: z.boolean().default(true),
    openTime: z.string().regex(timeRegex, "Use HH:MM format (24-hour)").transform(normalizeTime).default("08:00:00"),
    closeTime: z.string().regex(timeRegex, "Use HH:MM format (24-hour)").transform(normalizeTime).default("20:00:00"),
    workingDays: z.string().trim().min(3).max(60).default("Mon,Tue,Wed,Thu,Fri,Sat"),
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.mediumCrowdMax > d.lowCrowdMax, {
    message: "Medium crowd threshold must be greater than low crowd threshold",
    path: ["mediumCrowdMax"],
  })
  .refine((d) => d.closeTime > d.openTime, {
    message: "Closing time must be after opening time",
    path: ["closeTime"],
  });

export const updateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    code: z
      .string()
      .trim()
      .min(2)
      .max(10)
      .transform((v) => v.toUpperCase())
      .optional(),
    description: z.string().trim().max(255).optional().nullable(),
    locationWing: z.string().trim().max(100).optional().nullable(),
    avgConsultationMinutes: z.coerce.number().int().min(3).max(120).optional(),
    lowCrowdMax: z.coerce.number().int().min(1).max(100).optional(),
    mediumCrowdMax: z.coerce.number().int().min(2).max(200).optional(),
    noshowGraceMinutes: z.coerce.number().int().min(5).max(120).optional(),
    walkInEnabled: z.boolean().optional(),
    openTime: z.string().regex(timeRegex, "Use HH:MM format (24-hour)").transform(normalizeTime).optional(),
    closeTime: z.string().regex(timeRegex, "Use HH:MM format (24-hour)").transform(normalizeTime).optional(),
    workingDays: z.string().trim().min(3).max(60).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
  });

export const listUsersQuerySchema = z.object({
  role: z.enum(["patient", "receptionist", "doctor", "admin"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  search: z.string().trim().max(120).optional(),
});

export const createStaffUserSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    email: z.string().trim().email("Enter a valid email address").max(160).toLowerCase(),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a valid phone number")
      .max(25)
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100),
    role: z.enum(["doctor", "receptionist", "admin"]),
    departmentId: z.coerce.number().int().positive().optional().nullable(),
    specialization: z.string().trim().max(120).optional().nullable(),
    roomNumber: z.string().trim().max(30).optional().nullable(),
    deskNumber: z.string().trim().max(30).optional().nullable(),
    defaultSlotMinutes: z.coerce.number().int().min(5).max(60).default(15),
  })
  .superRefine((data, ctx) => {
    if (data.role === "doctor") {
      if (!data.departmentId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Department is required for doctor accounts",
          path: ["departmentId"],
        });
      }
      if (!data.specialization || data.specialization.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Specialization is required for doctor accounts",
          path: ["specialization"],
        });
      }
    }
  });

export const updateUserSchema = z
  .object({
    isActive: z.boolean().optional(),
    departmentId: z.coerce.number().int().positive().optional().nullable(),
    roomNumber: z.string().trim().max(30).optional().nullable(),
    deskNumber: z.string().trim().max(30).optional().nullable(),
    specialization: z.string().trim().max(120).optional().nullable(),
    availabilityStatus: z
      .enum(["available", "busy", "on_break", "offline"])
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
  });

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  action: z.string().trim().max(80).optional(),
  entityType: z.string().trim().max(60).optional(),
  search: z.string().trim().max(120).optional(),
});
