# PHASE 15 AI LEARNING AND FEEDBACK GUIDE

**Product:** FlowReach AI  
**Product Owner:** Cloud Current International Limited  
**Tagline:** Discover. Connect. Automate. Grow.  
**Phase:** 15  
**Topic:** Continuous Human-in-the-Loop Feedback & Agent Reinforcement

---

## 1. Overview

FlowReach AI incorporates closed-loop feedback collection mechanisms (`AiFeedbackRecord`) that capture implicit and explicit human signals across the platform:
- One-click recommendation approval or rejection.
- Proposal edits and margin adjustments before sending.
- Tone modifications in generated outreach emails.
- Executive rating of conversational BI responses (thumbs up / thumbs down).

---

## 2. Feedback Schema (`AiFeedbackRecord`)

```prisma
model AiFeedbackRecord {
  id                    String      @id @default(uuid())
  organisationId        String      @map("organisation_id")
  feedbackSource        String      @map("feedback_source") // 'human_approval', 'human_rejection', 'prompt_edit'
  targetEntityType      String      @map("target_entity_type")
  targetEntityId        String      @map("target_entity_id")
  originalAiOutput      String      @db.Text @map("original_ai_output")
  humanFeedbackText     String?     @db.Text @map("human_feedback_text")
  sentimentScore        Float       @default(0.0) @map("sentiment_score")
  isEligibleForTraining Boolean     @default(true) @map("is_eligible_for_training")
  createdAt             DateTime    @default(now()) @map("created_at")
}
```

---

## 3. Training & Optimization Pipeline

1. **Intake & Normalization:** Feedback is normalized and tagged with entity type and agent code.
2. **Sentiment Weighting:** Positive approvals assign $+1.0$; edits assign $+0.2$; explicit declines assign $-0.5$.
3. **Few-Shot Prompt Augmentation:** Approved proposals and outreach emails are indexed into semantic memory pools to serve as in-context examples for subsequent agent invocations.
4. **Tenant Isolation:** Feedback records never cross organization boundaries, ensuring zero leakage of proprietary pricing, templates, or competitive playbooks.
