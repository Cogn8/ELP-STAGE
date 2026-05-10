import pool from '../src/lib/db';

async function initDb() {
  try {
    console.log('Initializing database tables...');

    // Tenants
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        domain TEXT,
        status TEXT DEFAULT 'active',
        settings JSONB DEFAULT '{}'
      )
    `);

    // Users
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        uid TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        display_name TEXT,
        role TEXT NOT NULL,
        tenant_id TEXT,
        password TEXT NOT NULL,
        avatar_url TEXT,
        preferences JSONB DEFAULT '{"theme": "light", "notifications": true, "language": "en"}'
      )
    `);

    // Migration for existing users
    try {
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT");
      await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{\"theme\": \"light\", \"notifications\": true, \"language\": \"en\"}'");
    } catch (e) {
      console.log("Migration columns for users probably already exist");
    }

    // Campaigns
    await pool.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        type TEXT NOT NULL,
        sub_type TEXT,
        status TEXT DEFAULT 'draft',
        activate_on TIMESTAMP,
        complete_on TIMESTAMP,
        tenant_id TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        prizes JSONB DEFAULT '[]',
        rules JSONB DEFAULT '{}',
        selection_type TEXT,
        nomination_options JSONB DEFAULT '[]',
        prediction_options JSONB DEFAULT '[]',
        wallet_address TEXT,
        payment_provider TEXT,
        is_payment_enabled BOOLEAN DEFAULT FALSE,
        currency TEXT DEFAULT 'GHS',
        service_fee DOUBLE PRECISION DEFAULT 0,
        charge_type TEXT DEFAULT 'flat'
      )
    `);

    // Migration for existing tables
    try {
      await pool.query("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS wallet_address TEXT");
      await pool.query("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS payment_provider TEXT");
      await pool.query("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS is_payment_enabled BOOLEAN DEFAULT FALSE");
      await pool.query("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'GHS'");
      await pool.query("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS service_fee DOUBLE PRECISION DEFAULT 0");
      await pool.query("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS charge_type TEXT DEFAULT 'flat'");
    } catch (e) {
      console.log("Migration columns probably already exist");
    }

    // Draws
    await pool.query(`
      CREATE TABLE IF NOT EXISTS draws (
        id TEXT PRIMARY KEY,
        campaign_id TEXT REFERENCES campaigns(id),
        tenant_id TEXT,
        selection_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'pending',
        is_approved BOOLEAN DEFAULT FALSE,
        winners JSONB DEFAULT '[]',
        approval_requested_by TEXT,
        conducted_by TEXT
      )
    `);

    // Migration for draws
    try {
      await pool.query("ALTER TABLE draws ADD COLUMN IF NOT EXISTS conducted_by TEXT");
    } catch (e) {
      console.log("Migration column conducted_by probably already exists");
    }

    // Participants
    await pool.query(`
      CREATE TABLE IF NOT EXISTS participants (
        id TEXT PRIMARY KEY,
        phone TEXT,
        email TEXT,
        name TEXT,
        campaign_id TEXT REFERENCES campaigns(id),
        tenant_id TEXT,
        joined TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        entries INTEGER DEFAULT 1,
        status TEXT DEFAULT 'active',
        prediction TEXT
      )
    `);

    // Templates
    await pool.query(`
      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT,
        content JSONB,
        tenant_id TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Payments
    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        amount TEXT,
        currency TEXT,
        status TEXT,
        ref TEXT,
        tenant_id TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Audit Logs
    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "user" TEXT,
        action TEXT,
        resource TEXT,
        tenant_id TEXT,
        status TEXT,
        metadata JSONB DEFAULT '{}'
      )
    `);

    // Seed Data
    console.log('Seeding initial data...');

    // Hash passwords for seed users
    const bcrypt = await import('bcrypt');
    const hashedPwd = await bcrypt.hash('password123', 10);
    const hashedAdminPwd = await bcrypt.hash('admin123', 10);

    // Global Tenant
    await pool.query(`
      INSERT INTO tenants (id, name, domain, status)
      VALUES ('global', 'Global Main', 'promos.com', 'active'),
             ('tenant_001', 'Tenant One', 'tenant1.com', 'active')
      ON CONFLICT (id) DO NOTHING
    `);

    // Initial Users
    await pool.query(`
      INSERT INTO users (uid, email, display_name, role, tenant_id, password)
      VALUES ('sa_001', 'superadmin@promos.com', 'Global Admin', 'super_admin', 'global', $1),
             ('tsa_001', 'serviceadmin@promos.com', 'Service Admin', 'tenant_service_admin', 'global', $1),
             ('co_001', 'compliance@tenant1.com', 'Tenant Compliance', 'tenant_compliance_officer', 'tenant_001', $1),
             ('aa_001', 'account@tenant1.com', 'Tenant Account Admin', 'tenant_account_admin', 'tenant_001', $1)
      ON CONFLICT (uid) 
      DO UPDATE SET password = EXCLUDED.password
    `, [hashedPwd]);

    // Initial Campaign
    await pool.query(`
      INSERT INTO campaigns (id, name, description, type, sub_type, status, tenant_id, prizes, rules)
      VALUES ('c_001', 'Global Cash Raffle', 'Our biggest annual cash giveaway.', 'random_draw', 'raffle', 'active', 'tenant_001', '[]', '{}')
      ON CONFLICT (id) DO NOTHING
    `);

    console.log('Database initialization and seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  }
}

initDb();
