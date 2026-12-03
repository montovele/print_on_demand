ALTER TABLE `product` ADD COLUMN `productImageAssetId` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `Product_productImageAssetId_key` ON `Product`(`productImageAssetId`);

ALTER TABLE `Product`
    ADD CONSTRAINT `Product_productImageAssetId_fkey`
    FOREIGN KEY (`productImageAssetId`) REFERENCES `ProductArtworkAsset`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;
