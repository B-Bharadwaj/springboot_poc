-- Per-user order numbers: users.order_counter counts the orders a user has placed;
-- orders.order_number is that count at the time (1, 2, 3...), unique per user.

ALTER TABLE users ADD COLUMN order_counter INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN order_number INTEGER;

-- Number existing orders per user in creation order (ties broken by id).
-- A counting subquery instead of row_number(), so it runs on PostgreSQL and H2 alike.
UPDATE orders
SET order_number = (
    SELECT COUNT(*)
    FROM orders earlier
    WHERE earlier.user_id = orders.user_id
      AND (earlier.created_at < orders.created_at
           OR (earlier.created_at = orders.created_at AND earlier.id <= orders.id))
);

-- Each counter starts at the user's highest number (0 without orders).
UPDATE users
SET order_counter = COALESCE((SELECT MAX(order_number) FROM orders WHERE orders.user_id = users.id), 0);

ALTER TABLE orders ALTER COLUMN order_number SET NOT NULL;
ALTER TABLE orders ADD CONSTRAINT uq_orders_user_order_number UNIQUE (user_id, order_number);
