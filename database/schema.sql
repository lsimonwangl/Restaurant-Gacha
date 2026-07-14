CREATE TABLE IF NOT EXISTS `users` (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(1024),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `dishes` (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  image_url VARCHAR(1024),
  address VARCHAR(500),
  lat DECIMAL(10,7),
  lng DECIMAL(10,7),
  place_id VARCHAR(255),
  rarity ENUM('common', 'rare', 'epic', 'legend') NOT NULL DEFAULT 'common',
  user_id VARCHAR(36) NOT NULL,
  rating DECIMAL(3,1),
  review_count INT,
  phone VARCHAR(100),
  opening_hours TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `groups` (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  user_id VARCHAR(36) NOT NULL,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_slug (user_id, slug)
);

CREATE TABLE IF NOT EXISTS `saved_groups` (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  group_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES `groups`(id) ON DELETE CASCADE,
  UNIQUE KEY unique_save (user_id, group_id)
);

CREATE TABLE IF NOT EXISTS `dish_groups` (
  id VARCHAR(36) PRIMARY KEY,
  dish_id VARCHAR(36) NOT NULL,
  group_id VARCHAR(36) NOT NULL,
  FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES `groups`(id) ON DELETE CASCADE,
  UNIQUE KEY unique_dish_group (dish_id, group_id)
);

CREATE TABLE IF NOT EXISTS `draws` (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  group_id VARCHAR(36),
  dish_id VARCHAR(36) NOT NULL,
  rarity VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES `groups`(id) ON DELETE SET NULL,
  FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE
);



CREATE TABLE IF NOT EXISTS `daily_stats` (
  date DATE PRIMARY KEY,
  visits INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `user_stats` (
  `user_id` VARCHAR(36) NOT NULL,
  `total_draws` INT DEFAULT 0,
  `current_streak` INT DEFAULT 0,
  `total_login_days` INT DEFAULT 1,
  `last_active_date` DATE,
  `unique_dishes_count` INT DEFAULT 0,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_stats_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
