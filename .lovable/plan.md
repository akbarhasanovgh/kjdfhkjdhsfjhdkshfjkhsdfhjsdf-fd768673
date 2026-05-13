# Subscription Limits Overhaul

This is a large change touching the database, several hooks, multiple pages, and the legal/pricing copy. Below is what I'll build. Please confirm a few open points at the bottom before I start.

## 1. New limit matrix (single source of truth)

I'll move all of these into `check_usage_limit` / `get_productivity_limits` / new helpers on the DB so client and server agree.

| Capability | Free | Scholar | Ivy |
|---|---|---|---|
| `translation` (lug'at tarjima) | 0 | 50 / mo | 100 / mo |
| `vocab_word_save` (so'z qo'shish) | 10 / mo | 150 / mo | 300 / mo |
| `vocab_folders_created` (jild) | 1 / mo | 5 / mo | 10 / mo |
| `ai_requests` (AI Ustoz) | 0 | 50 / mo | 70 / mo |
| `ai_recommendations` (deep research tavsiya) | 0 | 1 / mo | 2 / mo |
| `ai_chats_open` (parallel chats) | 5 max (3 permanent + 2) | 10 max | 20 max |
| `notes_created` (daftar) | blocked | 30 / mo | 100 / mo |
| `boards_created` (doska) | blocked | 10 / mo | 30 / mo |
| Avatar slots unlocked | base set | +3 premium | all |
| Portfolio avatar upload | ❌ | ✅ | ✅ |
| Portfolio: schools / projects / awards | 2 each | 10 each | unlimited |
| Crossword create | 1 / mo | 10 / mo | 30 / mo |
| SAT Battle | view-only | unlimited | unlimited |
| Courses premium modules | locked | ✅ | ✅ |
| Community access | ❌ | ✅ | ✅ |
| Priority support | ❌ | ✅ | ✅ |

## 2. Referral bonus fix (bug)

Today `check_usage_limit` adds `ref_count` to `ai_requests` and `boards_created` every reset, so each referral acts as a permanent monthly bonus → user reported 32 instead of 30 boards.

Change: referral reward is a **one-time** bonus credited on completion, not a monthly multiplier.

- Drop `+ ref_count` from `check_usage_limit`.
- Add `referral_credits` table: `(user_id, capability, credits_remaining)` consumed by `increment_usage` before the monthly counter.
- On `referrals.status → completed`, grant `+5 ai_requests` and `+1 boards_created` once (configurable). No monthly stacking.
- Backfill: zero out current implicit bonuses; existing completed referrers get the one-time credit added.

## 3. Database changes (migration)

- New columns / tables: `vocab_folders.user_id` index check, `referral_credits` table, new usage_type rows.
- Update `check_usage_limit` to add cases: `translation`, `vocab_folders_created`, `ai_recommendations`, `ai_chats_open`, `crossword_create`, and adjust existing `ai_requests`, `vocab_word_save`, `notes_created`, `boards_created`, `dictionary_lookups` (deprecate, fold into translation).
- Update `enforce_notebook_count_limit` and `enforce_board_count_limit` to **block free tier** (raise specific message).
- New trigger `enforce_vocab_folder_limit` on `vocab_folders` insert.
- New trigger `enforce_ai_chat_open_limit` on `ai_conversations` insert that counts non-archived rows for that user.
- New RPC `consume_translation()` and `consume_recommendation()` that wrap `check_usage_limit` + `increment_usage`.
- New RPC `get_all_usage(user_id)` returning every limit + used + max → fuels the dropdown.

## 4. Frontend changes

**Hooks**
- `useSubscription` / new `useAllUsage` hook calling `get_all_usage` with 60s staleTime.
- `useVocabulary`, `useVocabFolders`: call `consume_*` RPCs, surface `check_violation` toasts.
- `useAIAdvisor` / chat list: enforce open-chat cap; show "delete a chat to open a new one".
- `useReferrals`: stop showing "+1 each" copy.

**Components**
- `Header.tsx` (and mobile equivalent): replace static "AI so'rovlar" pill with a `UsageDropdown` showing all 8 capabilities (used / max, progress bar, reset date). Click opens shadcn `DropdownMenu`.
- `AvatarPicker.tsx`: lock avatars per tier (Free = base, Scholar = +3, Ivy = all).
- `PortfolioEditor.tsx`: gate avatar upload; add `MAX_*` per tier with inline upgrade CTA.
- `CrosswordPage.tsx`, `SATBattlePage.tsx`: gate create/play with `SubscriptionGuard`.
- `BookDrawingPane.tsx` / NotebookPage / BoardDashboard: free tier blocked entirely (was previously 5/3).
- `PricingPage.tsx`: rewrite the comparison matrix exactly per table above.
- `TermsOfServicePage.tsx` + `PrivacyPolicyPage.tsx`: update the limits / data-retention sections to reflect new caps and one-time referral credits.

## 5. Open questions

Before I start, please confirm:

1. **Crossword & SAT Battle** — are the caps above (Free 1, Scholar 10, Ivy 30 crosswords; SAT Battle Scholar+Ivy only) what you want? You only said "krossword yaratish, sat battle" without numbers.
2. **AI chat cap** — "5 they can only open new 5" — I read this as Free has **5 max** simultaneous chats (must delete to open a 6th). Correct?
3. **Portfolio limits for Free** — you didn't give numbers for schools / projects / awards. I propose Free = 2 each, Scholar = 10 each, Ivy = unlimited. OK?
4. **Existing free users with > new limit** of notebooks/boards — keep what they have (read-only over-limit) or hide overflow? I'll go with **keep + read-only** unless you say otherwise.
5. **Referral one-time credit amounts** — I propose +5 `ai_requests` and +1 `boards_created` per completed referral, credited once. Want different amounts?

Reply with answers (or "go with your defaults") and I'll implement everything in one pass.
