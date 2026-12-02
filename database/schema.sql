-- Select the database configured by DB_NAME before applying this schema.

CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(80) PRIMARY KEY,
  `value` JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(240) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  excerpt TEXT NOT NULL,
  body MEDIUMTEXT NOT NULL,
  language ENUM('vi', 'en') NOT NULL DEFAULT 'vi',
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  cover_image VARCHAR(500) NULL,
  published_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_posts_slug_language (slug, language),
  KEY idx_posts_status_language (status, language, published_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS media (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  original_name VARCHAR(255) NOT NULL,
  file_name VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leads (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(254) NULL,
  service VARCHAR(40) NOT NULL,
  message TEXT NULL,
  status ENUM('new', 'contacted', 'closed') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_leads_status_created (status, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS faqs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  question VARCHAR(500) NOT NULL,
  answer TEXT NOT NULL,
  language ENUM('vi', 'en') NOT NULL DEFAULT 'vi',
  sort_order INT NOT NULL DEFAULT 0,
  published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_faqs_public (published, language, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(240) NOT NULL,
  content MEDIUMTEXT NOT NULL,
  language ENUM('vi', 'en') NOT NULL DEFAULT 'vi',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FULLTEXT KEY ft_knowledge (title, content)
) ENGINE=InnoDB;

INSERT IGNORE INTO settings (`key`, `value`) VALUES
('site_identity', JSON_OBJECT(
  'name', 'MIRAVA',
  'tagline', 'Enterprise & Bidding Hub',
  'hotline', '1900 6888',
  'email', 'hello@mirava.vn'
));

INSERT INTO faqs (question, answer, language, sort_order) VALUES
('Thành lập doanh nghiệp mất bao lâu?', 'Hồ sơ thành lập doanh nghiệp thường được xử lý trong khoảng 3 ngày làm việc kể từ khi hồ sơ hợp lệ. Thời gian thực tế phụ thuộc vào hồ sơ và cơ quan tiếp nhận.', 'vi', 1),
('Mirava hỗ trợ những dịch vụ đấu thầu nào?', 'Mirava hỗ trợ rà soát hồ sơ mời thầu, chuẩn bị E-HSDT và tư vấn quy trình đấu thầu qua mạng. Vui lòng liên hệ để được tư vấn theo gói thầu cụ thể.', 'vi', 2),
('How long does business registration take?', 'Business registration is typically processed within three working days after a complete application is accepted. Actual timing depends on the application and authority.', 'en', 1),
('What tender support does Mirava provide?', 'Mirava can review tender documents, help prepare bid submissions, and advise on online bidding workflows. Contact us for support tailored to a specific tender.', 'en', 2);
