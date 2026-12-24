CREATE TABLE users (
  id TEXT PRIMARY KEY,           -- Discord ID
  username TEXT NOT NULL,        -- имя в Discord
  avatar TEXT,
  nickname TEXT,                 -- свой ник; NULL = использовать имя Discord
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
