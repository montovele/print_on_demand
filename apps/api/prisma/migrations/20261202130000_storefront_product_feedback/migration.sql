CREATE TABLE `StorefrontReview` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `productExternalId` VARCHAR(191) NOT NULL,
    `authorName` VARCHAR(80) NOT NULL,
    `title` VARCHAR(120) NOT NULL,
    `rating` INTEGER UNSIGNED NOT NULL,
    `body` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    INDEX `StorefrontReview_tenantId_productExternalId_createdAt_idx` (`tenantId`, `productExternalId`, `createdAt`),
    CONSTRAINT `StorefrontReview_tenantId_fkey`
        FOREIGN KEY (`tenantId`) REFERENCES `Tenant` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `StorefrontQuestion` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `productExternalId` VARCHAR(191) NOT NULL,
    `authorName` VARCHAR(80) NOT NULL,
    `question` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    INDEX `StorefrontQuestion_tenantId_productExternalId_createdAt_idx` (`tenantId`, `productExternalId`, `createdAt`),
    CONSTRAINT `StorefrontQuestion_tenantId_fkey`
        FOREIGN KEY (`tenantId`) REFERENCES `Tenant` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
