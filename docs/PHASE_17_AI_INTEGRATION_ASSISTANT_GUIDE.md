# Phase 17: AI-Powered Integration Assistant Guide

**Product:** FlowReach AI  
**Owner:** Cloud Current International Limited  
**Module:** AI Integration Assistant (`AiIntegrationAssistantService`)  
**Database Table:** `ai_integration_sessions`  

---

## 1. Mission & Assistant Role

The AI Integration Assistant acts as an interactive architectural copilot for system administrators and non-technical business operators. It guides users through connecting third-party systems without requiring deep technical knowledge of OAuth protocols or API parameters.

---

## 2. Interactive Assistant Capabilities

1. **Provider Scope Guidance:** Explains which OAuth scopes are mandatory versus optional for specific business workflows (e.g. why HubSpot requires `crm.objects.contacts.read` to sync leads).
2. **Setup Prerequisites:** Outlines required administrative roles in the target third-party system (e.g. creating a Salesforce Connected App, obtaining a Twilio Account SID).
3. **Field Mapping Suggestions:** Recommends optimal field mappings between external records and FlowReach AI schemas.
4. **Error Triage & Explanation:** Translates opaque HTTP status codes (401, 403, 429) into clear remedial actions.

---

## 3. Strict Security Guardrails

> [!CAUTION]
> **ZERO-PLAINTEXT CREDENTIAL RULE:**
> The AI Integration Assistant is explicitly programmed to **NEVER** request, accept, or log secret keys, client secrets, passwords, or personal access tokens in conversational messages.
> 
> If a user inadvertently pastes credentials into the chat input, the assistant flags a Security Alert and directs the user to enter their credentials securely into the encrypted vault modal.

---

## 4. Session Persistence (`AiIntegrationSession`)

Each configuration interaction is stored in `ai_integration_sessions`:
```prisma
model AiIntegrationSession {
  id                  String   @id @default(uuid())
  organisationId      String   @map("organisation_id")
  userId              String   @map("user_id")
  targetProviderKey   String?  @map("target_provider_key")
  sessionTitle        String   @map("session_title")
  status              String   @default("in_progress")
  conversationHistory Json     @default("[]")
  recommendedConfig   Json     @default("{}")
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  @@index([organisationId, userId, status])
  @@map("ai_integration_sessions")
}
```
