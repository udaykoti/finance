CREATE TABLE `borrowerGuidance` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`guidanceType` varchar(50) NOT NULL,
	`guidanceText` text NOT NULL,
	`priority` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `borrowerGuidance_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `borrowerProfile` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`monthlyIncome` int NOT NULL,
	`monthlyExpenses` int NOT NULL DEFAULT 0,
	`employmentStatus` varchar(50) NOT NULL DEFAULT 'employed',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `borrowerProfile_id` PRIMARY KEY(`id`),
	CONSTRAINT `borrowerProfile_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `loans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`lenderName` varchar(255) NOT NULL,
	`loanType` varchar(100) NOT NULL,
	`outstandingAmount` int NOT NULL,
	`emi` int NOT NULL,
	`overdueAmount` int NOT NULL DEFAULT 0,
	`overdueDuration` int NOT NULL DEFAULT 0,
	`accountNumber` varchar(100),
	`interestRate` int NOT NULL DEFAULT 0,
	`remainingTenure` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `loans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `negotiationLetters` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`loanId` int NOT NULL,
	`lenderName` varchar(255) NOT NULL,
	`letterType` varchar(50) NOT NULL,
	`letterContent` text NOT NULL,
	`proposedAmount` int NOT NULL,
	`proposedTimeline` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `negotiationLetters_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settlementRecommendations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`loanId` int NOT NULL,
	`recommendedSettlementAmount` int NOT NULL,
	`settlementPercentage` int NOT NULL,
	`recommendationText` text NOT NULL,
	`debtStressLevel` varchar(50) NOT NULL,
	`financialHealthScore` int NOT NULL,
	`monthlySurplus` int NOT NULL,
	`emiRatio` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settlementRecommendations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `borrowerGuidance` ADD CONSTRAINT `borrowerGuidance_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `borrowerProfile` ADD CONSTRAINT `borrowerProfile_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `loans` ADD CONSTRAINT `loans_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `negotiationLetters` ADD CONSTRAINT `negotiationLetters_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `negotiationLetters` ADD CONSTRAINT `negotiationLetters_loanId_loans_id_fk` FOREIGN KEY (`loanId`) REFERENCES `loans`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `settlementRecommendations` ADD CONSTRAINT `settlementRecommendations_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `settlementRecommendations` ADD CONSTRAINT `settlementRecommendations_loanId_loans_id_fk` FOREIGN KEY (`loanId`) REFERENCES `loans`(`id`) ON DELETE cascade ON UPDATE no action;