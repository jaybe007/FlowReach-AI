# FLOWREACH AI — PHASE 19 DATABASE SCHEMA REFERENCE
## MODELS 236 TO 255 DATA DICTIONARY

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Database:** PostgreSQL 16  
**ORM:** Prisma ORM  

---

### Model 236: `SupportDepartment`
- `id`: UUID (Primary Key)
- `organisationId`: UUID (Tenant FK)
- `name`: String
- `code`: String (Unique per tenant, e.g. `TIER1_GENERAL`, `TIER2_TECH`)
- `description`: String?
- `email`: String?
- `managerUserId`: String?
- `isActive`: Boolean (Default: true)
- `workingHoursId`: String?
- `defaultSlaPolicyId`: String?

### Model 237: `SupportDepartmentMember`
- `id`: UUID (Primary Key)
- `departmentId`: UUID (FK to `SupportDepartment`)
- `userId`: UUID (FK to `User`)
- `role`: String (agent, senior_agent, team_lead, manager)
- `skills`: JSON array of skill strings
- `maxConcurrentTickets`: Integer (Default: 10)
- `assignedAt`: DateTime

### Model 238: `SupportAgentAvailability`
- `id`: UUID (Primary Key)
- `userId`: UUID (Unique FK to `User`)
- `organisationId`: UUID
- `status`: String (online, busy, away, offline)
- `activeTicketsCount`: Integer (Default: 0)
- `lastStatusChange`: DateTime
- `lastSeenAt`: DateTime

### Model 239: `SupportBusinessHours`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `name`: String
- `timezone`: String (Default: UTC)
- `schedule`: JSON schedule map (days, start, end)
- `is24x7`: Boolean (Default: false)

### Model 240: `SupportHolidayCalendar`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `name`: String
- `countryCode`: String (ISO 3166-1 alpha-2)
- `holidayDates`: JSON array of YYYY-MM-DD strings

### Model 241: `SupportSlaPolicy`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `name`: String
- `description`: String?
- `firstResponseMinutes`: Integer (Default: 60)
- `resolutionMinutes`: Integer (Default: 1440)
- `priorityOverrides`: JSON map
- `escalationEmail`: String?
- `isActive`: Boolean

### Model 242: `SupportSlaEvent`
- `id`: UUID (Primary Key)
- `ticketId`: UUID
- `policyId`: UUID?
- `eventType`: String (`FIRST_RESPONSE_MET`, `FIRST_RESPONSE_BREACHED`, `RESOLUTION_MET`, `RESOLUTION_BREACHED`, `ESCALATED`)
- `targetMinutes`: Integer
- `actualMinutes`: Integer
- `isBreached`: Boolean
- `timestamp`: DateTime

### Model 243: `SupportTicketEvent`
- `id`: UUID (Primary Key)
- `ticketId`: UUID
- `actorUserId`: UUID?
- `actorType`: String (agent, customer, ai_assistant, system)
- `eventType`: String (`CREATED`, `STATUS_CHANGED`, `ASSIGNED`, `ESCALATED`, `REPLIED_AGENT`, `REPLIED_CUSTOMER`, `REPLIED_AI`, `NOTE_ADDED`, `MERGED`, `FEEDBACK_RECEIVED`)
- `eventDetails`: JSON
- `timestamp`: DateTime

### Model 244: `SupportTicketAttachment`
- `id`: UUID (Primary Key)
- `ticketId`: UUID
- `commentId`: UUID?
- `fileName`: String
- `fileSize`: Integer
- `mimeType`: String
- `storageUrl`: String
- `uploadedBy`: String
- `uploadedAt`: DateTime

### Model 245: `SupportTicketTag`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `name`: String
- `color`: String (Hex)

### Model 246: `SupportTicketTagAssignment`
- `id`: UUID (Primary Key)
- `ticketId`: UUID
- `tagId`: UUID (FK to `SupportTicketTag`)

### Model 247: `SupportConversation`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `customerId`: UUID?
- `ticketId`: UUID?
- `channel`: String (livechat, email, whatsapp, telegram, portal)
- `externalThreadId`: String?
- `status`: String (open, assigned, waiting_customer, resolved, closed)
- `lastMessageSnippet`: String?
- `lastMessageAt`: DateTime

### Model 248: `SupportConversationMessage`
- `id`: UUID (Primary Key)
- `conversationId`: UUID (FK to `SupportConversation`)
- `senderType`: String (customer, agent, ai_assistant, system)
- `senderId`: String?
- `senderName`: String
- `content`: Text
- `isInternal`: Boolean (Default: false)
- `deliveryStatus`: String
- `attachments`: JSON array
- `createdAt`: DateTime

### Model 249: `SupportChannelIdentity`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `customerId`: UUID (FK to `CustomerAccount`)
- `channel`: String (email, whatsapp, telegram, livechat)
- `channelIdentifier`: String (e.g. email, phone number, telegram user id)
- `isVerified`: Boolean
- `linkedAt`: DateTime

### Model 250: `SupportLivechatSession`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `sessionToken`: String (Unique)
- `visitorName`: String?
- `visitorEmail`: String?
- `visitorIp`: String?
- `userAgent`: String?
- `pageUrl`: String?
- `conversationId`: String?
- `status`: String (active, ended, abandoned)
- `startedAt`: DateTime
- `endedAt`: DateTime?

### Model 251: `SupportKnowledgeCategory`
- `id`: UUID (Primary Key)
- `organisationId`: UUID
- `name`: String
- `slug`: String
- `description`: String?
- `parentCategoryId`: String?
- `orderIndex`: Integer

### Model 252: `SupportKnowledgeArticleVersion`
- `id`: UUID (Primary Key)
- `articleId`: UUID (FK to `CustomerKnowledgeArticle`)
- `versionNumber`: Integer
- `title`: String
- `content`: Text
- `changeSummary`: String?
- `authorUserId`: UUID
- `publishedAt`: DateTime

### Model 253: `SupportKnowledgeFeedback`
- `id`: UUID (Primary Key)
- `articleId`: UUID
- `isHelpful`: Boolean
- `feedbackComment`: String?
- `visitorToken`: String?
- `userId`: UUID?
- `createdAt`: DateTime

### Model 254: `SupportAiConfig`
- `id`: UUID (Primary Key)
- `organisationId`: UUID (Unique)
- `autonomyMode`: String (ASSISTANCE, SUPERVISED, AUTONOMOUS)
- `responseTone`: String (professional, friendly, technical, concise)
- `confidenceThreshold`: Decimal(3,2) (Default: 0.85)
- `autoEscalateUrgent`: Boolean (Default: true)
- `emergencyShutoff`: Boolean (Default: false)
- `allowedCategories`: JSON array
- `restrictedKeywords`: JSON array

### Model 255: `SupportCustomerFeedback`
- `id`: UUID (Primary Key)
- `ticketId`: UUID (Unique FK to `CustomerSupportTicket`)
- `customerId`: UUID
- `satisfactionScore`: Integer (1 to 5 stars)
- `feedbackComment`: Text?
- `agentScore`: Integer?
- `resolutionQuality`: String? (exceeded, satisfied, poor)
- `submittedAt`: DateTime
