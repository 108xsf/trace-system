-- ============================================================
-- 农产品溯源系统 · 本地版数据库结构（MySQL 8.0）
-- 字符集统一 utf8mb4，引擎 InnoDB
-- ============================================================

CREATE DATABASE IF NOT EXISTS `trace_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `trace_db`;

-- 1. 用户表（农户 / 质检 / 管理员）
CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `username`      VARCHAR(50)  NOT NULL COMMENT '登录名',
  `password_hash` VARCHAR(100) NOT NULL COMMENT 'bcrypt 哈希，不存明文',
  `real_name`     VARCHAR(50)  NOT NULL COMMENT '真实姓名',
  `phone`         VARCHAR(20)  DEFAULT NULL,
  `role`          ENUM('farmer','auditor','admin') NOT NULL COMMENT '角色',
  `status`        TINYINT      NOT NULL DEFAULT 1 COMMENT '1 正常 0 停用',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_username` (`username`),
  KEY `idx_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 2. 农产品表（审核通过后才写入 trace_code）
CREATE TABLE IF NOT EXISTS `products` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `farmer_id`   INT NOT NULL COMMENT '所属农户',
  `trace_code`  VARCHAR(20) DEFAULT NULL COMMENT '溯源编码（审核通过时生成）',
  `name`        VARCHAR(100) NOT NULL COMMENT '品名',
  `category`    VARCHAR(50)  NOT NULL COMMENT '品类',
  `origin`      VARCHAR(100) NOT NULL COMMENT '产地',
  `spec`        VARCHAR(50)  DEFAULT NULL COMMENT '规格',
  `price`       DECIMAL(10,2) NOT NULL DEFAULT 0,
  `status`      ENUM('draft','pending','on_sale','rejected','off_shelf')
                NOT NULL DEFAULT 'draft' COMMENT '状态机',
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_trace_code` (`trace_code`),
  KEY `idx_farmer` (`farmer_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fk_product_farmer` FOREIGN KEY (`farmer_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='农产品表';

-- 3. 溯源节点表
CREATE TABLE IF NOT EXISTS `trace_nodes` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `product_id`  INT NOT NULL,
  `stage`       ENUM('planting','fertilizing','picking','packaging')
                NOT NULL COMMENT '种植/施肥/采摘/包装',
  `happened_at` DATETIME NOT NULL COMMENT '作业时间',
  `location`    VARCHAR(100) NOT NULL COMMENT '作业地点',
  `operator`    VARCHAR(50)  NOT NULL COMMENT '操作人',
  `remark`      VARCHAR(255) DEFAULT NULL,
  `photo`       VARCHAR(255) DEFAULT NULL COMMENT '本地图片路径 /uploads/xxx.jpg',
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_product_time` (`product_id`, `happened_at`),
  CONSTRAINT `fk_node_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='溯源节点表';

-- 4. 审验记录表
CREATE TABLE IF NOT EXISTS `audit_records` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `product_id`  INT NOT NULL,
  `auditor_id`  INT NOT NULL,
  `result`      ENUM('approved','rejected') NOT NULL,
  `reason`      VARCHAR(255) DEFAULT NULL COMMENT '驳回必填',
  `audited_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_product` (`product_id`),
  CONSTRAINT `fk_audit_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`auditor_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='审验记录表';

-- 5. 消息表（三端互通：驳回通知、审核结果）
CREATE TABLE IF NOT EXISTS `messages` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `from_id`     INT NOT NULL,
  `to_id`       INT NOT NULL,
  `type`        ENUM('reject','inspection','consult','system') NOT NULL,
  `product_id`  INT DEFAULT NULL,
  `content`     VARCHAR(500) NOT NULL,
  `is_read`     TINYINT NOT NULL DEFAULT 0,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_to_read` (`to_id`, `is_read`),
  CONSTRAINT `fk_msg_to` FOREIGN KEY (`to_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息表';