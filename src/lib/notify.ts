import db from "./db";

export type NotifyInput = {
  userId?: number | null;
  type: "new_order" | "order_update" | "stock_alert" | "contact" | "newsletter" | "system";
  title: string;
  body?: string;
  link?: string;
};

/** Inserts an in-app notification (userId null → visible in the admin bell). */
export function notify(input: NotifyInput) {
  db.prepare(
    "INSERT INTO notifications (user_id, type, title, body, link, is_read) VALUES (?, ?, ?, ?, ?, 0)"
  ).run(input.userId ?? null, input.type, input.title, input.body ?? "", input.link ?? null);
}
