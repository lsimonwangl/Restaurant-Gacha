-- 對「既有資料庫」升級用：全新安裝的 schema.sql 已內含此變更
-- Google 地點照片網址常超過 255 字元，導致寫入失敗
ALTER TABLE dishes MODIFY image_url VARCHAR(1024);
ALTER TABLE users MODIFY avatar_url VARCHAR(1024);
