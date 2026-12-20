-- ============================================================
-- 农产品溯源系统 · V2 数据库结构（MySQL 8.0）
-- 相比 V1 新增：buyer 角色、商品实物图、购物车、订单、物流、资讯
-- ============================================================

CREATE DATABASE IF NOT EXISTS `trace_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `trace_db`;

-- 1. 用户表（新增 buyer 普通用户）
CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `username`      VARCHAR(50)  NOT NULL,
  `password_hash` VARCHAR(100) NOT NULL,
  `real_name`     VARCHAR(50)  NOT NULL,
  `phone`         VARCHAR(20)  DEFAULT NULL,
  `role`          ENUM('farmer','auditor','buyer','admin') NOT NULL,
  `status`        TINYINT      NOT NULL DEFAULT 1,
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_username` (`username`),
  KEY `idx_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 2. 农产品表（新增 cover 实物图）
CREATE TABLE IF NOT EXISTS `products` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `farmer_id`   INT NOT NULL,
  `trace_code`  VARCHAR(20) DEFAULT NULL,
  `name`        VARCHAR(100) NOT NULL,
  `category`    VARCHAR(50)  NOT NULL,
  `origin`      VARCHAR(100) NOT NULL,
  `spec`        VARCHAR(50)  DEFAULT NULL,
  `price`       DECIMAL(10,2) NOT NULL DEFAULT 0,
  `cover`       VARCHAR(255) DEFAULT NULL COMMENT '实物图 /uploads/xxx.jpg',
  `stock`       INT NOT NULL DEFAULT 100 COMMENT '库存',
  `status`      ENUM('draft','pending','on_sale','rejected','off_shelf')
                NOT NULL DEFAULT 'draft',
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_trace_code` (`trace_code`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='农产品表';

-- 3. 溯源节点表
CREATE TABLE IF NOT EXISTS `trace_nodes` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `product_id`  INT NOT NULL,
  `stage`       ENUM('planting','fertilizing','picking','packaging') NOT NULL,
  `happened_at` DATETIME NOT NULL,
  `location`    VARCHAR(100) NOT NULL,
  `operator`    VARCHAR(50)  NOT NULL,
  `remark`      VARCHAR(255) DEFAULT NULL,
  `photo`       VARCHAR(255) DEFAULT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_product_time` (`product_id`, `happened_at`),
  CONSTRAINT `fk_node_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='溯源节点表';

-- 4. 审验记录表
CREATE TABLE IF NOT EXISTS `audit_records` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `product_id`  INT NOT NULL,
  `auditor_id`  INT NOT NULL,
  `result`      ENUM('approved','rejected') NOT NULL,
  `reason`      VARCHAR(255) DEFAULT NULL,
  `audited_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_product` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='审验记录表';

-- 5. 消息表
CREATE TABLE IF NOT EXISTS `messages` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `from_id`     INT NOT NULL,
  `to_id`       INT NOT NULL,
  `type`        ENUM('reject','inspection','consult','system') NOT NULL,
  `product_id`  INT DEFAULT NULL,
  `content`     VARCHAR(500) NOT NULL,
  `is_read`     TINYINT NOT NULL DEFAULT 0,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_to_read` (`to_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息表';

-- 6. 购物车
CREATE TABLE IF NOT EXISTS `cart` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `buyer_id`   INT NOT NULL,
  `product_id` INT NOT NULL,
  `quantity`   INT NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_buyer_product` (`buyer_id`, `product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='购物车';

-- 7. 订单
CREATE TABLE IF NOT EXISTS `orders` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `order_no`   VARCHAR(32) NOT NULL,
  `buyer_id`   INT NOT NULL,
  `product_id` INT NOT NULL,
  `product_name` VARCHAR(100) NOT NULL COMMENT '下单时的快照',
  `product_cover` VARCHAR(255) DEFAULT NULL,
  `quantity`   INT NOT NULL DEFAULT 1,
  `amount`     DECIMAL(10,2) NOT NULL,
  `contact`    VARCHAR(50)  NOT NULL,
  `phone`      VARCHAR(20)  NOT NULL,
  `address`    VARCHAR(255) NOT NULL,
  `remark`     VARCHAR(255) DEFAULT NULL,
  `status`     ENUM('unpaid','paid','shipped','done','cancelled') NOT NULL DEFAULT 'unpaid',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_order_no` (`order_no`),
  KEY `idx_buyer` (`buyer_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单';

-- 8. 物流
CREATE TABLE IF NOT EXISTS `logistics` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `order_id`   INT NOT NULL,
  `company`    VARCHAR(50)  NOT NULL,
  `express_no` VARCHAR(50)  NOT NULL,
  `status`     VARCHAR(50)  NOT NULL DEFAULT '已揽收',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物流';

-- 9. 资讯文章
CREATE TABLE IF NOT EXISTS `articles` (
  `id`         INT AUTO_INCREMENT PRIMARY KEY,
  `title`      VARCHAR(150) NOT NULL,
  `summary`    VARCHAR(255) DEFAULT NULL,
  `content`    TEXT NOT NULL,
  `cover`      VARCHAR(255) DEFAULT NULL,
  `author_id`  INT DEFAULT NULL,
  `published`  TINYINT NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_pub_time` (`published`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资讯文章';