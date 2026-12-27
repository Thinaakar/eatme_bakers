INSERT INTO bakery_settings(id, value) VALUES
  ('businessName', 'Eatme baker''s'),
  ('descriptor', 'Cake Studio & Resto Cafe'),
  ('heroEyebrow', 'Cake Studio & Resto Cafe')
ON CONFLICT(id) DO UPDATE SET value = excluded.value
WHERE id IN ('businessName', 'descriptor', 'heroEyebrow')
  AND upper(value) IN ('EATME BAKERS', 'CAKE STUDIO & RESTO CAFE');
