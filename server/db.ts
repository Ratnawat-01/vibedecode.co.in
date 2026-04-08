import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, '../videdecode.db'));
db.exec('PRAGMA foreign_keys = ON;');
console.log('Database connected at:', path.join(__dirname, '../videdecode.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar TEXT,
    selected_model TEXT DEFAULT 'gemini',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ai_credentials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL,
    encrypted_api_key TEXT,
    auth_type TEXT DEFAULT 'manual',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_password_protected INTEGER DEFAULT 0,
    salt TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, provider)
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    snapshot TEXT,
    analysis_json TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS access_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code_hash TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL, -- 'single', 'multi', 'time'
    usage_limit INTEGER DEFAULT 1,
    usage_count INTEGER DEFAULT 0,
    expiry_time DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS waitlist (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    occupation TEXT NOT NULL,
    source TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migration: Add auth_type to ai_credentials if it doesn't exist
try {
  const credentialsInfo = db.prepare("PRAGMA table_info(ai_credentials)").all() as any[];
  const hasAuthType = credentialsInfo.some(col => col.name === 'auth_type');
  if (!hasAuthType) {
    db.exec("ALTER TABLE ai_credentials ADD COLUMN auth_type TEXT DEFAULT 'manual'");
    console.log('Migration: Added auth_type column to ai_credentials table');
  }

  const usersInfo = db.prepare("PRAGMA table_info(users)").all() as any[];
  const hasSelectedModel = usersInfo.some(col => col.name === 'selected_model');
  if (!hasSelectedModel) {
    db.exec("ALTER TABLE users ADD COLUMN selected_model TEXT DEFAULT 'gemini'");
    console.log('Migration: Added selected_model column to users table');
  }

  const hasAnalysesToday = usersInfo.some(col => col.name === 'analyses_today');
  if (!hasAnalysesToday) {
    db.exec("ALTER TABLE users ADD COLUMN analyses_today INTEGER DEFAULT 0");
    db.exec("ALTER TABLE users ADD COLUMN last_analysis_date TEXT");
    db.exec("ALTER TABLE users ADD COLUMN plan_type TEXT DEFAULT 'free'");
    console.log('Migration: Added usage tracking columns to users table');
  }

  const hasChatTracking = usersInfo.some(col => col.name === 'chat_questions_today');
  if (!hasChatTracking) {
    db.exec("ALTER TABLE users ADD COLUMN chat_questions_today INTEGER DEFAULT 0");
    db.exec("ALTER TABLE users ADD COLUMN last_chat_date TEXT");
    console.log('Migration: Added chat tracking columns to users table');
  }

  const hasAccessType = usersInfo.some(col => col.name === 'access_type');
  if (!hasAccessType) {
    db.exec("ALTER TABLE users ADD COLUMN access_type TEXT DEFAULT 'free'");
    console.log('Migration: Added access_type column to users table');
  }

  const credentialsInfo2 = db.prepare("PRAGMA table_info(ai_credentials)").all() as any[];
  const hasIsPasswordProtected = credentialsInfo2.some(col => col.name === 'is_password_protected');
  if (!hasIsPasswordProtected) {
    db.exec("ALTER TABLE ai_credentials ADD COLUMN is_password_protected INTEGER DEFAULT 0");
    db.exec("ALTER TABLE ai_credentials ADD COLUMN salt TEXT");
    console.log('Migration: Added password protection columns to ai_credentials table');
  }
} catch (error) {
  console.error('Migration error:', error);
}

export default db;
