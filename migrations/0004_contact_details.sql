INSERT OR IGNORE INTO bakery_settings(id, value) VALUES
  ('whatsapp', '919385311608'),
  ('phone', '+91 93853 11608'),
  ('address', '3rd Street, Opposite Indian Oil, Mannargudi, Tamil Nadu – 614001.');
UPDATE bakery_settings SET value = '919385311608' WHERE id = 'whatsapp' AND trim(value) = '';
UPDATE bakery_settings SET value = '+91 93853 11608' WHERE id = 'phone' AND trim(value) = '';
UPDATE bakery_settings SET value = '3rd Street, Opposite Indian Oil, Mannargudi, Tamil Nadu – 614001.' WHERE id = 'address' AND trim(value) = '';
