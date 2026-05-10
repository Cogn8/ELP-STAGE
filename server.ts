import express, { Request, Response, NextFunction } from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool, { query } from "./src/lib/db.js";

interface AuthUser {
  uid: string;
  email: string;
  role: string;
  tenantId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const JWT_SECRET = process.env.JWT_SECRET || "promos-pro-super-secret-key-2026";

// Helper to log audit
const logAudit = async (user: string, action: string, resource: string, tenantId: string, status: string = "SUCCESS", metadata: any = {}) => {
  try {
    await query(
      `INSERT INTO audit_logs (id, time, "user", action, resource, tenant_id, status, metadata) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [`log_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`, new Date().toISOString(), user, action, resource, tenantId, status, JSON.stringify(metadata)]
    );
  } catch (err) {
    console.error("Failed to log audit:", err);
  }
};

// Middleware: Authenticate Token
const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: "Access denied. No token provided." });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: "Invalid or expired token." });
    req.user = user as AuthUser;
    next();
  });
};

// Middleware: Role Based Access Control
const authorizeRoles = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: You do not have permission to access this resource." });
    }
    next();
  };
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", db: "connected", timestamp: new Date().toISOString() });
  });

  // Auth Login
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }
      const normalizedEmail = email.trim().toLowerCase();
      const result = await query("SELECT * FROM users WHERE LOWER(email) = $1", [normalizedEmail]);
      
      if (result.rowCount === 0) {
        await logAudit(normalizedEmail, "LOGIN_ATTEMPT", "Auth Service", "global", "FAILURE", { reason: "User not found" });
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const user = result.rows[0];
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        await logAudit(normalizedEmail, "LOGIN_ATTEMPT", "Auth Service", user.tenant_id, "FAILURE", { reason: "Wrong password" });
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const { password: _, ...userWithoutPassword } = user;
      
      // Generate Token
      const token = jwt.sign(
        { uid: user.uid, email: user.email, role: user.role, tenantId: user.tenant_id },
        JWT_SECRET,
        { expiresIn: '8h' }
      );

      await logAudit(user.display_name, "LOGIN_SUCCESS", "Auth Service", user.tenant_id);
      
      res.json({ 
        token,
        user: {
          ...userWithoutPassword, 
          displayName: user.display_name, 
          tenantId: user.tenant_id,
          avatarUrl: user.avatar_url,
          preferences: user.preferences
        }
      });
    } catch (err) {
      res.status(500).json({ error: "Internal server error during login" });
    }
  });

  // Templates
  app.get("/api/templates", authenticateToken, async (req, res) => {
    const { tenantId } = req.query;
    try {
      // Data Isolation: Users can only see templates of their tenant, unless super-admin
      const effectiveTenantId = req.user.role === 'super_admin' ? (tenantId || req.user.tenantId) : req.user.tenantId;
      
      const result = await query("SELECT * FROM templates WHERE tenant_id = $1", [effectiveTenantId]);
      res.json(result.rows.map(t => ({ ...t, tenantId: t.tenant_id, createdAt: t.created_at })));
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch templates" });
    }
  });

  app.post("/api/templates", authenticateToken, authorizeRoles('super_admin', 'tenant_service_admin'), async (req, res) => {
    const id = `t_${crypto.randomBytes(4).toString('hex')}`;
    const { name, type, content } = req.body;
    const tenantId = req.user.tenantId;

    try {
      const q = "INSERT INTO templates (id, name, type, content, tenant_id) VALUES ($1, $2, $3, $4, $5) RETURNING *";
      const result = await query(q, [id, name, type, JSON.stringify(content), tenantId]);
      await logAudit(req.user.email, "TEMPLATE_CREATE", name, tenantId);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  // Campaigns
  app.get("/api/campaigns", authenticateToken, async (req, res) => {
    try {
      let result;
      if (req.user.role === 'super_admin') {
        result = await query("SELECT * FROM campaigns ORDER BY created_at DESC");
      } else {
        result = await query("SELECT * FROM campaigns WHERE tenant_id = $1 ORDER BY created_at DESC", [req.user.tenantId]);
      }
      
      const campaigns = result.rows.map(c => ({
        ...c,
        tenantId: c.tenant_id,
        activateOn: c.activate_on,
        completeOn: c.complete_on,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
        subType: c.sub_type,
        selectionType: c.selection_type,
        nominationOptions: c.nomination_options,
        predictionOptions: c.prediction_options,
        walletAddress: c.wallet_address,
        paymentProvider: c.payment_provider,
        isPaymentEnabled: c.is_payment_enabled,
        currency: c.currency,
        serviceFee: c.service_fee,
        chargeType: c.charge_type
      }));
      res.json(campaigns);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch campaigns" });
    }
  });

  app.post("/api/campaigns", authenticateToken, authorizeRoles('super_admin', 'tenant_service_admin'), async (req, res) => {
    const campaignId = `c_${crypto.randomBytes(4).toString('hex')}`;
    const { 
      name, description, type, subType, status, activateOn, completeOn, 
      prizes = [], rules = {}, selectionType, nominationOptions = [], predictionOptions = [],
      walletAddress = null, paymentProvider = null, isPaymentEnabled = false, currency = 'GHS', serviceFee = 0, chargeType = 'flat'
    } = req.body;
    const tenantId = req.user.tenantId;

    try {
      const q = `INSERT INTO campaigns (
                   id, name, description, type, sub_type, status, activate_on, complete_on, 
                   tenant_id, prizes, rules, selection_type, nomination_options, prediction_options,
                   wallet_address, payment_provider, is_payment_enabled, currency, service_fee, charge_type
                 ) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20) RETURNING *`;
      const result = await query(q, [
        campaignId, name, description, type, subType, status || 'draft', activateOn, completeOn, tenantId, 
        JSON.stringify(prizes), JSON.stringify(rules), selectionType, 
        JSON.stringify(nominationOptions), JSON.stringify(predictionOptions),
        walletAddress, paymentProvider, isPaymentEnabled, currency, serviceFee, chargeType
      ]);
      await logAudit(req.user.email, "CAMPAIGN_CREATE", name, tenantId);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: "Failed to create campaign" });
    }
  });

  // Users Management
  app.get("/api/users", authenticateToken, authorizeRoles('super_admin', 'tenant_account_admin'), async (req, res) => {
    try {
      let result;
      if (req.user.role === 'super_admin') {
        result = await query("SELECT uid, email, display_name, role, tenant_id, avatar_url, preferences FROM users");
      } else {
        result = await query("SELECT uid, email, display_name, role, tenant_id, avatar_url, preferences FROM users WHERE tenant_id = $1", [req.user.tenantId]);
      }
      res.json(result.rows.map(u => ({ 
        ...u, 
        displayName: u.display_name, 
        tenantId: u.tenant_id,
        avatarUrl: u.avatar_url,
        preferences: u.preferences
      })));
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/users", authenticateToken, authorizeRoles('super_admin', 'tenant_account_admin'), async (req, res) => {
    const uid = `u_${crypto.randomBytes(4).toString('hex')}`;
    const { email, displayName, role, password, avatarUrl, preferences } = req.body;
    const tenantId = req.user.role === 'super_admin' ? (req.body.tenantId || 'global') : req.user.tenantId;

    try {
      // Hash Password
      const hashedPassword = await bcrypt.hash(password || 'promos123', 10);
      
      const q = "INSERT INTO users (uid, email, display_name, role, tenant_id, password, avatar_url, preferences) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *";
      const result = await query(q, [uid, email, displayName, role, tenantId, hashedPassword, avatarUrl, JSON.stringify(preferences || {theme: 'light', notifications: true, language: 'en'})]);
      await logAudit(req.user.email, "USER_CREATE", email, tenantId);
      
      const { password: _, ...userWithoutPassword } = result.rows[0];
      res.status(201).json(userWithoutPassword);
    } catch (err) {
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  // Draws
  app.get("/api/draws", authenticateToken, async (req, res) => {
    try {
      let result;
      if (req.user.role === 'super_admin' || req.user.role === 'compliance_officer') {
        result = await query("SELECT * FROM draws ORDER BY selection_date DESC");
      } else {
        result = await query("SELECT * FROM draws WHERE tenant_id = $1 ORDER BY selection_date DESC", [req.user.tenantId]);
      }
      res.json(result.rows.map(d => ({ 
        ...d, 
        tenantId: d.tenant_id, 
        campaignId: d.campaign_id, 
        selectionDate: d.selection_date,
        isApproved: d.is_approved 
      })));
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch draws" });
    }
  });

  app.post("/api/draws", authenticateToken, authorizeRoles('super_admin', 'tenant_service_admin'), async (req, res) => {
    const { campaignId, conductedBy } = req.body;
    const tenantId = req.user.tenantId;

    try {
      const campResult = await query("SELECT name FROM campaigns WHERE id = $1 AND tenant_id = $2", [campaignId, tenantId]);
      if (campResult.rowCount === 0) return res.status(404).json({ error: "Campaign not found or access denied" });
      const campaignName = campResult.rows[0].name;
      
      const partResult = await query("SELECT * FROM participants WHERE campaign_id = $1 AND tenant_id = $2", [campaignId, tenantId]);
      if (partResult.rows.length === 0) return res.status(400).json({ error: "No participants in this campaign" });
      
      // Secure Randomness
      const randomIndex = crypto.getRandomValues(new Uint32Array(1))[0] % partResult.rows.length;
      const winner = partResult.rows[randomIndex];
      const drawId = `d_${crypto.randomBytes(4).toString('hex')}`;
      
      const result = await query(
        "INSERT INTO draws (id, campaign_id, tenant_id, winners, status, conducted_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
        [drawId, campaignId, tenantId, JSON.stringify([winner]), 'pending', conductedBy || req.user.email]
      );
      
      await logAudit(req.user.email, "DRAW_CONDUCT", campaignName, tenantId);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: "Failed to conduct draw" });
    }
  });

  app.post("/api/draws/:id/approve", authenticateToken, authorizeRoles('super_admin', 'tenant_compliance_officer'), async (req, res) => {
    const { id } = req.params;
    try {
      // Verification: Check if draw belongs to tenant
      const drawCheck = await query("SELECT * FROM draws WHERE id = $1", [id]);
      if (drawCheck.rowCount === 0) return res.status(404).json({ error: "Draw not found" });
      if (req.user.role !== 'super_admin' && drawCheck.rows[0].tenant_id !== req.user.tenantId) {
        return res.status(403).json({ error: "Access denied to this draw" });
      }

      const result = await query("UPDATE draws SET is_approved=true, status='approved' WHERE id=$1 RETURNING *", [id]);
      const campRes = await query("SELECT name FROM campaigns WHERE id = $1", [result.rows[0].campaign_id]);
      await logAudit(req.user.email, "DRAW_APPROVE", campRes.rows[0]?.name || "Campaign", result.rows[0].tenant_id);
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: "Failed to approve draw" });
    }
  });

  // Audit Logs - Restricted to High Privileges
  app.get("/api/audit", authenticateToken, authorizeRoles('super_admin', 'tenant_compliance_officer'), async (req, res) => {
    const { limit } = req.query;
    try {
      let result;
      if (req.user.role === 'super_admin') {
        result = await query("SELECT * FROM audit_logs ORDER BY time DESC LIMIT $1", [limit || 100]);
      } else {
        result = await query("SELECT * FROM audit_logs WHERE tenant_id = $1 ORDER BY time DESC LIMIT $2", [req.user.tenantId, limit || 100]);
      }
      res.json(result.rows.map(l => ({ ...l, tenantId: l.tenant_id })));
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch audit logs" });
    }
  });

  // Settings
  app.get("/api/settings/:tenantId", authenticateToken, async (req, res) => {
    const { tenantId } = req.params;
    if (req.user.role !== 'super_admin' && req.user.tenantId !== tenantId) {
      return res.status(403).json({ error: "Access denied" });
    }
    try {
      const result = await query("SELECT settings FROM tenants WHERE id = $1", [tenantId]);
      if (result.rowCount === 0) return res.status(404).json({ error: "Tenant not found" });
      res.json(result.rows[0].settings || {});
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.put("/api/settings/:tenantId", authenticateToken, authorizeRoles('super_admin', 'tenant_account_admin'), async (req, res) => {
    const { tenantId } = req.params;
    if (req.user.role !== 'super_admin' && req.user.tenantId !== tenantId) {
      return res.status(403).json({ error: "Access denied" });
    }
    try {
      const result = await query("UPDATE tenants SET settings = $1 WHERE id = $2 RETURNING settings", [JSON.stringify(req.body), tenantId]);
      await logAudit(req.user.email, "SETTINGS_UPDATE", `Settings for ${tenantId}`, tenantId);
      res.json(result.rows[0].settings);
    } catch (err) {
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Error starting server:", err);
  process.exit(1);
});

