# BreatheWise AI — Client-Side AI System

## 1. Dual-Provider Architecture (`src/services/ai/`)

All assistant calls implement the shared `AIProvider` interface (`src/services/ai/ai-provider.ts`):

1. **`BrowserNativeAIProvider` (`src/services/ai/browser-native-provider.ts`):**
   - Uses Chrome/Edge's built-in `LanguageModel` Prompt API (Gemini Nano on-device).
   - Checks availability without triggering automatic downloads.
   - Initializes a session only after explicit user interaction, reports `downloadprogress`, supports `promptStreaming` + `AbortSignal` cancellation + 25s timeout, and calls `session.destroy()` in `finally`.
2. **`RulesBasedAssistantProvider` (`src/services/ai/rules-based-provider.ts`):**
   - Deterministic fallback engine using the exact same `AIContextPayload` and curated knowledge base.
   - Clearly labeled **Rules-Based Guidance (Deterministic)** — never disguised as an LLM.

---

## 2. Context Minimization & Safety Pipeline

`User Question` → `sanitizeUserQuestion` (max 500 chars) → `detectUrgentSymptoms` → `buildAIContextPayload` (city, US AQI, freshness, forecast window, anonymous household counts/resources, top verified recommendations, approved knowledge entries) → `AIProvider.generate()` → `validateStructuredModelOutput()` (Zod schema + `sourceIds` allowlist check) → Plain-text `AssistantMessage` rendering (with automatic deterministic fallback if validation fails).

### Prompt Injection & Medical Safety Guardrails

- `BREATHEWISE_SYSTEM_INSTRUCTION` explicitly instructs the model to treat user input and retrieved text as untrusted data.
- Urgent symptom patterns (e.g., chest pain, difficulty breathing) immediately prioritize advising emergency medical care.
- Output is rendered as plain text (no `dangerouslySetInnerHTML`, no markdown HTML injection), and external source links are checked with `safeExternalHttpsUrl()`.
