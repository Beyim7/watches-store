import db, { type DB } from "./db";
import { SCHEMA_SQL } from "./schema";
import { runSeed } from "./seed";

const DROP_SQL = `
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS newsletter;
DROP TABLE IF EXISTS settings;
DROP TABLE IF EXISTS testimonials;
DROP TABLE IF EXISTS banners;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS wishlists;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS product_categories;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS addresses;
DROP TABLE IF EXISTS users;
`;

function reseed(database: DB) {
  database.exec(DROP_SQL);
  database.exec(SCHEMA_SQL);
  runSeed(database);
}

if (process.env.FORCE_SEED === "1") {
  reseed(db);
  console.log("Database reseeded from scratch.");
} else {
  const users = (db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number }).c;
  const products = (db.prepare("SELECT COUNT(*) AS c FROM products").get() as { c: number }).c;
  console.log(`Database ready — ${users} users, ${products} products.`);
}
