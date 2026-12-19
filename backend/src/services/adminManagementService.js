import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { logAuditEvent } from "./auditService.js";
import { getTodayIso } from "./waitTimeService.js";

function formatDepartmentRow(r) {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    description: r.description,
    locationWing: r.location_wing,
    avgConsultationMinutes: Number(r.avg_consultation_minutes),
    lowCrowdMax: Number(r.low_crowd_max),
    mediumCrowdMax: Number(r.medium_crowd_max),
    noshowGraceMinutes: Number(r.noshow_grace_minutes),
    walkInEnabled: Boolean(r.walk_in_enabled),
    openTime: String(r.open_time || "").slice(0, 5),
    closeTime: String(r.close_time || "").slice(0, 5),
    workingDays: r.working_days,
    isActive: Boolean(r.is_active),
    doctorCount: Number(r.doctor_count || 0),
    activeQueueCount: Number(r.active_queue_count || 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listAllDepartments() {
  const today = getTodayIso();
  const [rows] = await pool.query(
    `SELECT
       d.*,
       (SELECT COUNT(*) FROM doctors doc
        JOIN users u ON u.id = doc.user_id
        WHERE doc.department_id = d.id AND u.is_active = 1) AS doctor_count,
       (SELECT COUNT(*) FROM queue_tokens qt
        WHERE qt.department_id = d.id AND qt.token_date = ?
          AND qt.status IN ('booked', 'waiting', 'called', 'in_consultation')) AS active_queue_count
     FROM departments d
     ORDER BY d.is_active DESC, d.name ASC`,
    [today]
  );

  return rows.map(formatDepartmentRow);
}

export async function createDepartment(payload, actorUserId, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      "SELECT id FROM departments WHERE name = ? OR code = ? LIMIT 1",
      [payload.name, payload.code]
    );
    if (existing.length > 0) {
      throw new ApiError(
        409,
        "A department with this name or code already exists.",
        "DEPARTMENT_EXISTS"
      );
    }

    const [res] = await conn.query(
      `INSERT INTO departments
         (name, code, description, location_wing, avg_consultation_minutes,
          low_crowd_max, medium_crowd_max, noshow_grace_minutes,
          walk_in_enabled, open_time, close_time, working_days, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.name,
        payload.code,
        payload.description || null,
        payload.locationWing || null,
        payload.avgConsultationMinutes,
        payload.lowCrowdMax,
        payload.mediumCrowdMax,
        payload.noshowGraceMinutes,
        payload.walkInEnabled ? 1 : 0,
        payload.openTime,
        payload.closeTime,
        payload.workingDays,
        payload.isActive ? 1 : 0,
      ]
    );

    const [rows] = await conn.query(
      "SELECT *, 0 AS doctor_count, 0 AS active_queue_count FROM departments WHERE id = ? LIMIT 1",
      [res.insertId]
    );

    await logAuditEvent({
      actorUserId,
      action: "DEPARTMENT_CREATED",
      entityType: "department",
      entityId: res.insertId,
      metadata: { name: payload.name, code: payload.code },
      ipAddress,
      connection: conn,
    });

    await conn.commit();
    return formatDepartmentRow(rows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateDepartment(id, payload, actorUserId, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [currentRows] = await conn.query(
      "SELECT * FROM departments WHERE id = ? LIMIT 1 FOR UPDATE",
      [id]
    );
    if (currentRows.length === 0) {
      throw new ApiError(404, "Department not found.", "NOT_FOUND");
    }
    const current = currentRows[0];

    const nextLow = payload.lowCrowdMax ?? Number(current.low_crowd_max);
    const nextMed = payload.mediumCrowdMax ?? Number(current.medium_crowd_max);
    if (nextMed <= nextLow) {
      throw new ApiError(
        400,
        "Medium crowd threshold must be greater than low crowd threshold.",
        "VALIDATION_ERROR"
      );
    }

    const nextOpen = payload.openTime ?? String(current.open_time);
    const nextClose = payload.closeTime ?? String(current.close_time);
    if (nextClose <= nextOpen) {
      throw new ApiError(
        400,
        "Closing time must be after opening time.",
        "VALIDATION_ERROR"
      );
    }

    if (payload.name || payload.code) {
      const [dup] = await conn.query(
        "SELECT id FROM departments WHERE id <> ? AND (name = ? OR code = ?) LIMIT 1",
        [id, payload.name ?? current.name, payload.code ?? current.code]
      );
      if (dup.length > 0) {
        throw new ApiError(
          409,
          "Another department already uses this name or code.",
          "DEPARTMENT_EXISTS"
        );
      }
    }

    const columnMap = {
      name: "name",
      code: "code",
      description: "description",
      locationWing: "location_wing",
      avgConsultationMinutes: "avg_consultation_minutes",
      lowCrowdMax: "low_crowd_max",
      mediumCrowdMax: "medium_crowd_max",
      noshowGraceMinutes: "noshow_grace_minutes",
      walkInEnabled: "walk_in_enabled",
      openTime: "open_time",
      closeTime: "close_time",
      workingDays: "working_days",
      isActive: "is_active",
    };

    const sets = [];
    const params = [];
    for (const [key, col] of Object.entries(columnMap)) {
      if (payload[key] !== undefined) {
        sets.push(`${col} = ?`);
        if (typeof payload[key] === "boolean") {
          params.push(payload[key] ? 1 : 0);
        } else {
          params.push(payload[key] === "" ? null : payload[key]);
        }
      }
    }

    if (sets.length > 0) {
      params.push(id);
      await conn.query(`UPDATE departments SET ${sets.join(", ")} WHERE id = ?`, params);
    }

    await logAuditEvent({
      actorUserId,
      action: "DEPARTMENT_UPDATED",
      entityType: "department",
      entityId: id,
      metadata: payload,
      ipAddress,
      connection: conn,
    });

    const today = getTodayIso();
    const [updatedRows] = await conn.query(
      `SELECT
         d.*,
         (SELECT COUNT(*) FROM doctors doc
          JOIN users u ON u.id = doc.user_id
          WHERE doc.department_id = d.id AND u.is_active = 1) AS doctor_count,
         (SELECT COUNT(*) FROM queue_tokens qt
          WHERE qt.department_id = d.id AND qt.token_date = ?
            AND qt.status IN ('booked', 'waiting', 'called', 'in_consultation')) AS active_queue_count
       FROM departments d
       WHERE d.id = ? LIMIT 1`,
      [today, id]
    );

    await conn.commit();
    return formatDepartmentRow(updatedRows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function listUsers({ role, status, search } = {}) {
  const conditions = [];
  const params = [];

  if (role) {
    conditions.push("u.role = ?");
    params.push(role);
  }
  if (status === "active") {
    conditions.push("u.is_active = 1");
  } else if (status === "inactive") {
    conditions.push("u.is_active = 0");
  }
  if (search) {
    const like = `%${search}%`;
    conditions.push("(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)");
    params.push(like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT
       u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
       doc.id AS doctor_id, doc.department_id AS doctor_dept_id,
       doc.specialization, doc.room_number, doc.availability_status,
       doc_dept.name AS doctor_dept_name,
       rec.id AS receptionist_id, rec.department_id AS rec_dept_id,
       rec.desk_number, rec_dept.name AS rec_dept_name,
       p.id AS patient_id, p.accessibility_preference
     FROM users u
     LEFT JOIN doctors doc ON doc.user_id = u.id
     LEFT JOIN departments doc_dept ON doc_dept.id = doc.department_id
     LEFT JOIN receptionists rec ON rec.user_id = u.id
     LEFT JOIN departments rec_dept ON rec_dept.id = rec.department_id
     LEFT JOIN patients p ON p.user_id = u.id
     ${where}
     ORDER BY FIELD(u.role, 'admin', 'doctor', 'receptionist', 'patient'), u.created_at DESC`,
    params
  );

  return rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    phone: r.phone,
    role: r.role,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    departmentId: r.doctor_dept_id || r.rec_dept_id || null,
    departmentName: r.doctor_dept_name || r.rec_dept_name || null,
    specialization: r.specialization || null,
    roomNumber: r.room_number || null,
    deskNumber: r.desk_number || null,
    availabilityStatus: r.availability_status || null,
    accessibilityPreference: r.accessibility_preference || null,
  }));
}

export async function createStaffUser(payload, actorUserId, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [emailExists] = await conn.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [payload.email]
    );
    if (emailExists.length > 0) {
      throw new ApiError(409, "An account with this email already exists.", "EMAIL_EXISTS");
    }

    const phone = payload.phone || null;
    if (phone) {
      const [phoneExists] = await conn.query(
        "SELECT id FROM users WHERE phone = ? LIMIT 1",
        [phone]
      );
      if (phoneExists.length > 0) {
        throw new ApiError(409, "An account with this phone number already exists.", "PHONE_EXISTS");
      }
    }

    let departmentName = null;
    if (payload.departmentId) {
      const [deptRows] = await conn.query(
        "SELECT id, name FROM departments WHERE id = ? LIMIT 1",
        [payload.departmentId]
      );
      if (deptRows.length === 0) {
        throw new ApiError(404, "Selected department was not found.", "DEPARTMENT_NOT_FOUND");
      }
      departmentName = deptRows[0].name;
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const [userRes] = await conn.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [payload.fullName, payload.email, phone, passwordHash, payload.role]
    );
    const userId = userRes.insertId;

    if (payload.role === "doctor") {
      await conn.query(
        `INSERT INTO doctors
           (user_id, department_id, specialization, room_number, availability_status, default_slot_minutes)
         VALUES (?, ?, ?, ?, 'available', ?)`,
        [
          userId,
          payload.departmentId,
          payload.specialization,
          payload.roomNumber || null,
          payload.defaultSlotMinutes || 15,
        ]
      );
    } else if (payload.role === "receptionist") {
      await conn.query(
        `INSERT INTO receptionists (user_id, department_id, desk_number)
         VALUES (?, ?, ?)`,
        [userId, payload.departmentId || null, payload.deskNumber || null]
      );
    }

    await logAuditEvent({
      actorUserId,
      action: "STAFF_USER_CREATED",
      entityType: "user",
      entityId: userId,
      metadata: {
        role: payload.role,
        email: payload.email,
        departmentId: payload.departmentId || null,
      },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    return {
      id: userId,
      fullName: payload.fullName,
      email: payload.email,
      phone,
      role: payload.role,
      isActive: true,
      departmentId: payload.departmentId || null,
      departmentName,
      specialization: payload.specialization || null,
      roomNumber: payload.roomNumber || null,
      deskNumber: payload.deskNumber || null,
      availabilityStatus: payload.role === "doctor" ? "available" : null,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateUserByAdmin(targetUserId, payload, actorUserId, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id, full_name, email, phone, role, is_active FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
      [targetUserId]
    );
    if (rows.length === 0) {
      throw new ApiError(404, "User not found.", "NOT_FOUND");
    }
    const target = rows[0];

    if (targetUserId === actorUserId && payload.isActive === false) {
      throw new ApiError(
        400,
        "You cannot deactivate your own administrator account.",
        "SELF_DEACTIVATION_BLOCKED"
      );
    }

    if (payload.isActive !== undefined) {
      await conn.query("UPDATE users SET is_active = ? WHERE id = ?", [
        payload.isActive ? 1 : 0,
        targetUserId,
      ]);
    }

    if (payload.departmentId !== undefined && payload.departmentId !== null) {
      const [deptCheck] = await conn.query(
        "SELECT id FROM departments WHERE id = ? LIMIT 1",
        [payload.departmentId]
      );
      if (deptCheck.length === 0) {
        throw new ApiError(404, "Selected department was not found.", "DEPARTMENT_NOT_FOUND");
      }
    }

    if (target.role === "doctor") {
      const sets = [];
      const params = [];
      if (payload.departmentId !== undefined && payload.departmentId !== null) {
        sets.push("department_id = ?");
        params.push(payload.departmentId);
      }
      if (payload.roomNumber !== undefined) {
        sets.push("room_number = ?");
        params.push(payload.roomNumber || null);
      }
      if (payload.specialization !== undefined && payload.specialization !== null) {
        sets.push("specialization = ?");
        params.push(payload.specialization);
      }
      if (payload.availabilityStatus !== undefined) {
        sets.push("availability_status = ?");
        params.push(payload.availabilityStatus);
      }
      if (sets.length > 0) {
        params.push(targetUserId);
        await conn.query(`UPDATE doctors SET ${sets.join(", ")} WHERE user_id = ?`, params);
      }
    } else if (target.role === "receptionist") {
      const sets = [];
      const params = [];
      if (payload.departmentId !== undefined) {
        sets.push("department_id = ?");
        params.push(payload.departmentId || null);
      }
      if (payload.deskNumber !== undefined) {
        sets.push("desk_number = ?");
        params.push(payload.deskNumber || null);
      }
      if (sets.length > 0) {
        params.push(targetUserId);
        await conn.query(`UPDATE receptionists SET ${sets.join(", ")} WHERE user_id = ?`, params);
      }
    }

    await logAuditEvent({
      actorUserId,
      action:
        payload.isActive !== undefined
          ? payload.isActive
            ? "USER_ACTIVATED"
            : "USER_DEACTIVATED"
          : "STAFF_USER_UPDATED",
      entityType: "user",
      entityId: targetUserId,
      metadata: payload,
      ipAddress,
      connection: conn,
    });

    const [updated] = await conn.query(
      `SELECT
         u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
         doc.department_id AS doctor_dept_id, doc.specialization, doc.room_number, doc.availability_status,
         doc_dept.name AS doctor_dept_name,
         rec.department_id AS rec_dept_id, rec.desk_number, rec_dept.name AS rec_dept_name
       FROM users u
       LEFT JOIN doctors doc ON doc.user_id = u.id
       LEFT JOIN departments doc_dept ON doc_dept.id = doc.department_id
       LEFT JOIN receptionists rec ON rec.user_id = u.id
       LEFT JOIN departments rec_dept ON rec_dept.id = rec.department_id
       WHERE u.id = ? LIMIT 1`,
      [targetUserId]
    );

    await conn.commit();

    const r = updated[0];
    return {
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      role: r.role,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      departmentId: r.doctor_dept_id || r.rec_dept_id || null,
      departmentName: r.doctor_dept_name || r.rec_dept_name || null,
      specialization: r.specialization || null,
      roomNumber: r.room_number || null,
      deskNumber: r.desk_number || null,
      availabilityStatus: r.availability_status || null,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function listAuditLogs({
  page = 1,
  limit = 25,
  action,
  entityType,
  search,
} = {}) {
  const conditions = [];
  const params = [];

  if (action) {
    conditions.push("al.action = ?");
    params.push(action);
  }
  if (entityType) {
    conditions.push("al.entity_type = ?");
    params.push(entityType);
  }
  if (search) {
    const like = `%${search}%`;
    conditions.push(
      "(al.action LIKE ? OR al.entity_type LIKE ? OR al.metadata_json LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)"
    );
    params.push(like, like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.actor_user_id
     ${where}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT
       al.id, al.actor_user_id, al.action, al.entity_type, al.entity_id,
       al.metadata_json, al.ip_address, al.created_at,
       u.full_name AS actor_name, u.email AS actor_email, u.role AS actor_role
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.actor_user_id
     ${where}
     ORDER BY al.created_at DESC, al.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [distinctActions] = await pool.query(
    "SELECT DISTINCT action FROM audit_logs ORDER BY action ASC LIMIT 50"
  );

  const total = Number(countRow?.total || 0);
  return {
    logs: rows.map((r) => {
      let metadata = null;
      if (r.metadata_json) {
        try {
          metadata = JSON.parse(r.metadata_json);
        } catch {
          metadata = { raw: r.metadata_json };
        }
      }
      return {
        id: r.id,
        actorUserId: r.actor_user_id,
        actorName: r.actor_name || "System",
        actorEmail: r.actor_email || null,
        actorRole: r.actor_role || null,
        action: r.action,
        entityType: r.entity_type,
        entityId: r.entity_id,
        metadata,
        ipAddress: r.ip_address,
        createdAt: r.created_at,
      };
    }),
    availableActions: distinctActions.map((a) => a.action),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
