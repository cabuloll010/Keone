BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[user] (
    [id] NVARCHAR(255) NOT NULL,
    [name] NVARCHAR(255) NOT NULL,
    [email] NVARCHAR(255) NOT NULL,
    [emailVerified] BIT NOT NULL CONSTRAINT [user_emailVerified_df] DEFAULT 0,
    [image] NVARCHAR(max),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [user_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [role] NVARCHAR(32) NOT NULL CONSTRAINT [user_role_df] DEFAULT 'STUDENT',
    [phoneNumber] NVARCHAR(32),
    [schoolId] NVARCHAR(255),
    [studentCode] NVARCHAR(64),
    [faculty] NVARCHAR(150),
    [studyYear] INT,
    [isLocked] BIT NOT NULL CONSTRAINT [user_isLocked_df] DEFAULT 0,
    [lockedAt] DATETIME2,
    [lockReason] NVARCHAR(500),
    CONSTRAINT [user_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [user_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[session] (
    [id] NVARCHAR(255) NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [token] NVARCHAR(255) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [session_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [ipAddress] NVARCHAR(255),
    [userAgent] NVARCHAR(max),
    [userId] NVARCHAR(255) NOT NULL,
    CONSTRAINT [session_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [session_token_key] UNIQUE NONCLUSTERED ([token])
);

-- CreateTable
CREATE TABLE [dbo].[account] (
    [id] NVARCHAR(255) NOT NULL,
    [accountId] NVARCHAR(255) NOT NULL,
    [providerId] NVARCHAR(255) NOT NULL,
    [userId] NVARCHAR(255) NOT NULL,
    [accessToken] NVARCHAR(max),
    [refreshToken] NVARCHAR(max),
    [idToken] NVARCHAR(max),
    [accessTokenExpiresAt] DATETIME2,
    [refreshTokenExpiresAt] DATETIME2,
    [scope] NVARCHAR(max),
    [password] NVARCHAR(max),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [account_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [account_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [account_providerId_accountId_key] UNIQUE NONCLUSTERED ([providerId],[accountId])
);

-- CreateTable
CREATE TABLE [dbo].[verification] (
    [id] NVARCHAR(255) NOT NULL,
    [identifier] NVARCHAR(255) NOT NULL,
    [value] NVARCHAR(max) NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [createdAt] DATETIME2 CONSTRAINT [verification_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2,
    CONSTRAINT [verification_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[school_domains] (
    [id] NVARCHAR(255) NOT NULL,
    [domain] NVARCHAR(255) NOT NULL,
    [schoolName] NVARCHAR(255) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [school_domains_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [school_domains_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [school_domains_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [school_domains_domain_key] UNIQUE NONCLUSTERED ([domain])
);

-- CreateTable
CREATE TABLE [dbo].[categories] (
    [id] NVARCHAR(255) NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [slug] NVARCHAR(100) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [categories_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [categories_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [categories_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [categories_name_key] UNIQUE NONCLUSTERED ([name]),
    CONSTRAINT [categories_slug_key] UNIQUE NONCLUSTERED ([slug])
);

-- CreateTable
CREATE TABLE [dbo].[activities] (
    [id] NVARCHAR(255) NOT NULL,
    [ownerId] NVARCHAR(255) NOT NULL,
    [categoryId] NVARCHAR(255) NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [description] NVARCHAR(max) NOT NULL,
    [startTime] DATETIME2 NOT NULL,
    [area] NVARCHAR(200) NOT NULL,
    [meetingPoint] NVARCHAR(500) NOT NULL,
    [slotsNeeded] INT NOT NULL,
    [approvedCount] INT NOT NULL CONSTRAINT [activities_approvedCount_df] DEFAULT 0,
    [status] NVARCHAR(32) NOT NULL CONSTRAINT [activities_status_df] DEFAULT 'OPEN',
    [isHidden] BIT NOT NULL CONSTRAINT [activities_isHidden_df] DEFAULT 0,
    [hiddenReason] NVARCHAR(500),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [activities_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [cancelledAt] DATETIME2,
    [cancelledById] NVARCHAR(255),
    [version] INT NOT NULL CONSTRAINT [activities_version_df] DEFAULT 1,
    CONSTRAINT [activities_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[join_requests] (
    [id] NVARCHAR(255) NOT NULL,
    [activityId] NVARCHAR(255) NOT NULL,
    [userId] NVARCHAR(255) NOT NULL,
    [status] NVARCHAR(32) NOT NULL CONSTRAINT [join_requests_status_df] DEFAULT 'PENDING',
    [requestedAt] DATETIME2 NOT NULL CONSTRAINT [join_requests_requestedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [reviewedAt] DATETIME2,
    [withdrawnAt] DATETIME2,
    [attendanceStatus] NVARCHAR(32) NOT NULL CONSTRAINT [join_requests_attendanceStatus_df] DEFAULT 'UNMARKED',
    [attendanceMarkedAt] DATETIME2,
    [attendanceMarkedById] NVARCHAR(255),
    [penaltyWaived] BIT NOT NULL CONSTRAINT [join_requests_penaltyWaived_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [join_requests_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [join_requests_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [join_requests_activityId_userId_key] UNIQUE NONCLUSTERED ([activityId],[userId])
);

-- CreateTable
CREATE TABLE [dbo].[reports] (
    [id] NVARCHAR(255) NOT NULL,
    [reporterId] NVARCHAR(255) NOT NULL,
    [targetUserId] NVARCHAR(255),
    [activityId] NVARCHAR(255),
    [category] NVARCHAR(64) NOT NULL,
    [description] NVARCHAR(max) NOT NULL,
    [status] NVARCHAR(32) NOT NULL CONSTRAINT [reports_status_df] DEFAULT 'PENDING',
    [isViolationConfirmed] BIT NOT NULL CONSTRAINT [reports_isViolationConfirmed_df] DEFAULT 0,
    [reviewedById] NVARCHAR(255),
    [reviewedAt] DATETIME2,
    [adminNote] NVARCHAR(max),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [reports_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [reports_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[blocks] (
    [blockerId] NVARCHAR(255) NOT NULL,
    [blockedId] NVARCHAR(255) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [blocks_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [blocks_pkey] PRIMARY KEY CLUSTERED ([blockerId],[blockedId])
);

-- CreateTable
CREATE TABLE [dbo].[notifications] (
    [id] NVARCHAR(255) NOT NULL,
    [userId] NVARCHAR(255) NOT NULL,
    [message] NVARCHAR(500) NOT NULL,
    [link] NVARCHAR(500),
    [isRead] BIT NOT NULL CONSTRAINT [notifications_isRead_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [notifications_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [notifications_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [user_schoolId_idx] ON [dbo].[user]([schoolId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [user_role_isLocked_idx] ON [dbo].[user]([role], [isLocked]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [session_userId_idx] ON [dbo].[session]([userId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [account_userId_idx] ON [dbo].[account]([userId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [verification_identifier_idx] ON [dbo].[verification]([identifier]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [activities_ownerId_idx] ON [dbo].[activities]([ownerId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [activities_categoryId_idx] ON [dbo].[activities]([categoryId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [activities_status_isHidden_startTime_idx] ON [dbo].[activities]([status], [isHidden], [startTime]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [activities_area_idx] ON [dbo].[activities]([area]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [join_requests_userId_status_idx] ON [dbo].[join_requests]([userId], [status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [join_requests_activityId_status_idx] ON [dbo].[join_requests]([activityId], [status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [reports_status_createdAt_idx] ON [dbo].[reports]([status], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [reports_reporterId_idx] ON [dbo].[reports]([reporterId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [reports_targetUserId_idx] ON [dbo].[reports]([targetUserId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [reports_activityId_idx] ON [dbo].[reports]([activityId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [blocks_blockedId_idx] ON [dbo].[blocks]([blockedId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [notifications_userId_isRead_createdAt_idx] ON [dbo].[notifications]([userId], [isRead], [createdAt]);

-- AddForeignKey
ALTER TABLE [dbo].[user] ADD CONSTRAINT [user_schoolId_fkey] FOREIGN KEY ([schoolId]) REFERENCES [dbo].[school_domains]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[session] ADD CONSTRAINT [session_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[account] ADD CONSTRAINT [account_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[activities] ADD CONSTRAINT [activities_ownerId_fkey] FOREIGN KEY ([ownerId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[activities] ADD CONSTRAINT [activities_cancelledById_fkey] FOREIGN KEY ([cancelledById]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[activities] ADD CONSTRAINT [activities_categoryId_fkey] FOREIGN KEY ([categoryId]) REFERENCES [dbo].[categories]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[join_requests] ADD CONSTRAINT [join_requests_activityId_fkey] FOREIGN KEY ([activityId]) REFERENCES [dbo].[activities]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[join_requests] ADD CONSTRAINT [join_requests_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[join_requests] ADD CONSTRAINT [join_requests_attendanceMarkedById_fkey] FOREIGN KEY ([attendanceMarkedById]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reports] ADD CONSTRAINT [reports_reporterId_fkey] FOREIGN KEY ([reporterId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reports] ADD CONSTRAINT [reports_targetUserId_fkey] FOREIGN KEY ([targetUserId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reports] ADD CONSTRAINT [reports_activityId_fkey] FOREIGN KEY ([activityId]) REFERENCES [dbo].[activities]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reports] ADD CONSTRAINT [reports_reviewedById_fkey] FOREIGN KEY ([reviewedById]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[blocks] ADD CONSTRAINT [blocks_blockerId_fkey] FOREIGN KEY ([blockerId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[blocks] ADD CONSTRAINT [blocks_blockedId_fkey] FOREIGN KEY ([blockedId]) REFERENCES [dbo].[user]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[notifications] ADD CONSTRAINT [notifications_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[user]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
