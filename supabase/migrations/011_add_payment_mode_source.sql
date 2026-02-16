ALTER TABLE transactions
  ADD COLUMN payment_mode text DEFAULT NULL,
  ADD COLUMN payment_source text DEFAULT NULL;
