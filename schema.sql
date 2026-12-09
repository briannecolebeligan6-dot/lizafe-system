CREATE SCHEMA IF NOT EXISTS lizafe;
CREATE TABLE IF NOT EXISTS users(username TEXT PRIMARY KEY, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', name TEXT, email TEXT DEFAULT '—', phone TEXT, address TEXT, since TEXT);
CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT, price NUMERIC NOT NULL, stock INT NOT NULL, alert INT DEFAULT 10, color TEXT, image_url TEXT);
CREATE SEQUENCE IF NOT EXISTS order_no START 1001;
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY DEFAULT 'HW-'||nextval('order_no'), username TEXT REFERENCES users, customer TEXT, phone TEXT, email TEXT, items TEXT, type TEXT, qty INT, total NUMERIC, status TEXT DEFAULT 'Pending', created TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS audit_logs(id SERIAL PRIMARY KEY, at TIMESTAMPTZ, action TEXT, item TEXT, details TEXT);
ALTER TABLE lizafe.products ADD COLUMN IF NOT EXISTS image_url TEXT;