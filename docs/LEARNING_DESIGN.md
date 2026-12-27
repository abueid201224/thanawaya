# Learning Features Design (Phase 5)

Status: **Proposal. Design only. No code changes in this phase.**
Tracks issue #11. Base commit: `8b645d0` (`stage/5-code-splitting`).

Values marked **[proposed]** are starting points to tune with real student data. Values marked **[to verify]** rely on external research or specifications that have not been checked yet.

---

## 0. Current behaviour (verified in code)

| Area | Current behaviour | Where |
|---|---|---|
| Spaced review intervals | `[1, 3, 7, 14]` days | `src/services/studyPersistenceService.ts:19` |
| Interval advance | Correct answer moves to the next interval. Passing the last one marks the item *resolved*. Wrong answer resets to 1 day (CONCEPTUAL) or the first interval (others). | `src/services/studyPersistenceService.ts:199-220` |
| Daily practice mix | 50% current unit, 30% spaced-due mistakes, remainder cumulative | `src/services/studyPersistenceService.ts:105-107` |
| Error categories | `CONCEPTUAL`, `FORMULA_SELECTION`, `ALGEBRAIC_CALC`, `MISREAD_GIVENS` | `src/types/index.ts:125-129` |
| "Mastery" | `masteryPercentage` = completed chapters / total chapters × 100. **Not a mastery measure.** | `src/types/index.ts:77`; `src/App.tsx:204, 384, 438` |
| Hints | Only user-written text on a study item. No hint ladder. | `src/components/CurriculumStudyHubPanels.tsx:547, 567` |
| Focus timer | 50 min study, 10 min break | `src/components/DailyPlannerView.tsx:61, 210` |
| Streaks | None | — |

**Finding:** the app currently reports chapter completion as "mastery". A student who finishes chapters without solving problems correctly would show 100%. Section 2 fixes this.

---

## 1. Hint ladder

### 1.1 Levels (per solution step)
| Level | Content | Mastery credit for a correct answer on this step |
|---|---|---|
| 0 | No hint | 1.00 |
| 1 | General hint: which concept or theorem applies. Example: "فكّر في قاعدة السلسلة." | 0.75 |
| 2 | Targeted hint: the first operation to perform, without the result. | 0.50 |
| 3 | The step itself, worked out. | 0.00 (the step is shown, not credited) |

### 1.2 Rules
- The full solution (all steps) is never shown before the student has attempted the first step.
- Level 3 reveals only the current step. The student must then answer the next step.
- Each step has its own ladder. Hints cannot be requested for steps the student has not reached.
- Hint content is stored with the question, not generated at runtime, so it works offline.

### 1.3 Recording
Each attempt stores `{ questionId, stepId, hintLevelUsed, isCorrect, timestamp }`. Hint use is counted in analytics, and it affects mastery only through the credit table above.

### 1.4 Acceptance criteria
- **AC-H1:** 0 occurrences of the full solution rendered before the first step attempt. Measured by a unit test on the hint-state reducer across all seeded questions.
- **AC-H2:** ≥ 95% of questions with a worked solution have all three levels authored. Measured by a content audit script (to be written in the implementation phase).

---

## 2. Mastery model

### 2.1 Definition
Mastery is a per-**skill** score, not per chapter. A skill is a single learning outcome from the curriculum.

For a skill with attempts `a_1 … a_n` (oldest to newest), using the most recent `N` attempts:

```
c_i = credit(hintLevel_i) × isCorrect_i          (credit from section 1.1)
w_i = 0.8^(n - i)                                 (recent attempts weigh more)
score = 100 × Σ w_i·c_i / Σ w_i
```

**[proposed]** `N = 10`, decay `0.8`.

### 2.2 Display rules
- Show a numeric score only after **≥ 5 attempts**. Below that, show "لم تكتمل المحاولات بعد".
- **"Mastered"** = score ≥ **80** AND ≥ **8** attempts AND the last **3** attempts are all correct at hint level 0 or 1. **[proposed]**
- A mastered skill can drop back to "in progress" if later attempts fall below 80. This is intentional: mastery must be current.

### 2.3 Replacing `masteryPercentage`
1. Rename the existing field to `chapterCompletionPercentage`. Its three uses in `src/App.tsx` (lines 204, 384, 438) change with it. Behaviour does not change.
2. Add `skillMastery` per skill, computed from attempt history.
3. Show chapter completion and skill mastery as separate labels. Never label chapter completion as mastery.

### 2.4 Migration
- Existing attempt data (where stored) is replayed to compute scores. Hint levels are treated as 0, since they were not recorded.
- Skills with no attempt history show "لم تكتمل المحاولات بعد". Do not fabricate scores from chapter completion.

### 2.5 Acceptance criteria
- **AC-M1:** Every displayed mastery value is reproducible from stored attempts. Measured by a property test: recomputing from the same attempt log gives the same score.
- **AC-M2:** No UI element labels chapter completion as mastery. Measured by a grep for `masteryPercentage` in UI components returning zero matches after the change.
- **AC-M3:** Skills with < 5 attempts show no numeric score. Measured by a component test.

---

## 3. Spaced repetition

### 3.1 Options
| Option | How it works | Cost | Offline | Data needed |
|---|---|---|---|---|
| **A. Keep current `[1,3,7,14]`** | Fixed ladder; correct moves up, wrong resets | None (already built) | Yes | None |
| **B. SM-2** | Ease factor per item adjusts the interval after each review | Low: a small pure function | Yes | Per-item ease value |
| **C. FSRS** | Models memory stability and difficulty; parameters fitted to data | High: parameter training and calibration | Yes, if parameters are shipped | Review history for fitting **[to verify: parameter defaults and licensing]** |

### 3.2 Recommendation
- **v1:** keep option A. It already exists, is tested, and is easy to explain to students.
- **v2:** move to option B once there are enough review logs to show that fixed intervals are too short or too long for some error categories. Measure before switching.
- **Defer C** until there is enough data to fit parameters. It is not justified now.

### 3.3 Error-category tuning (applies to any option)
The current rule already gives `CONCEPTUAL` errors a 1-day reset. **[proposed]** keep this, and also give `MISREAD_GIVENS` a 1-day reset, since that is usually a reading habit rather than a knowledge gap.

### 3.4 Acceptance criteria
- **AC-S1:** After any wrong answer, the next due date is ≤ 1 day. Measured by a unit test over all four error categories.
- **AC-S2:** The 30% spaced-review quota is met within ±1 question on sets of ≥ 10 questions. Measured by the existing quota logic's tests, extended to cover this.

---

## 4. Streaks

### 4.1 Definition of an active day
A calendar day (device local time) in which the student completes **at least one graded attempt** OR **at least 10 minutes** of focus time.

### 4.2 Missed days
- A missed day **pauses** the streak. It does not reset it.
- **[proposed]** 2 freeze days per rolling 7 days, granted automatically. Freezes used are shown to the student.
- The streak resets only after more than 2 consecutive unfrozen missed days. **[proposed]**

Rationale: a reset that erases weeks of work increases quitting. Freezes keep the motivation, and the student still sees real consistency.

### 4.3 Minors and offline use
- Streaks must never create pressure to study late at night. Do not send streak-loss notifications after 21:00 local time. **[proposed]**
- Streak state is computed on the device from local attempt logs. Sync merges by `(userId, localDate)` so offline days are not lost or counted twice.

### 4.4 Acceptance criteria
- **AC-T1:** A single missed day with an available freeze leaves the streak unchanged. Measured by a unit test on a fixed date sequence.
- **AC-T2:** No streak notification is scheduled between 21:00 and 07:00 local time. Measured by a unit test on the notification scheduler.
- **AC-T3:** Offline days merge without double counting. Measured by a test that syncs the same day twice.

---

## 5. Time guidance for minors

### 5.1 Current baseline
The focus timer runs 50 minutes of study and 10 minutes of break (`DailyPlannerView.tsx:61, 210`). A break guide already opens at the end of a study block (`DailyPlannerView.tsx:182`).

### 5.2 Proposals **[proposed]**
- **Reminder, not a lock.** At the end of each 50-minute block, show the existing break guide. Never block the app.
- **Daily guidance.** Show a gentle message after **3 hours** of total study in a day. Do not stop the student.
- **Rest day suggestion.** After **7 consecutive active days**, suggest a lighter day. Do not reset the streak.
- **Parent controls are out of scope for Phase 5.** They need account design (Phase 4 gap: guardian consent).

### 5.3 Acceptance criteria
- **AC-R1:** The break guide opens at every study-block end. Measured by an E2E test over one full Pomodoro cycle.
- **AC-R2:** No code path blocks the UI on a time limit. Measured by a grep for any time-based modal that does not offer a dismiss action (manual review, plus a test on the timer hook).

---

## 6. Measurable outcomes (product level)

| Metric | Definition | Target **[proposed]** | How measured |
|---|---|---|---|
| Skill mastery coverage | % of skills with a mastery score (≥ 5 attempts) | ≥ 60% of students after 4 weeks | Local analytics export, aggregated, no personal data |
| Hint-ladder use before answer | % of wrong first attempts followed by a hint request rather than a guess | Rising over time; no fixed target until baseline exists | Attempt log |
| 7-day return | % of students with an active day in days 5–7 after first use | ≥ 40% | Attempt log, aggregated |
| Break adherence | % of study blocks followed by a break | ≥ 50% | Timer events |

All metrics are computed locally and aggregated. No individual student data leaves the device for these metrics. Any upload requires Phase 4 (privacy) to be complete.

---

## 7. Decisions needing review

Each decision lists the options and a recommendation. Nothing in this list is implemented until it is approved.

1. **Mastery threshold: 80 or 70?** Options: 80 (stricter), 70 (more encouraging). Recommendation: 80, because it matches exam-level accuracy expectations. *To verify with a teacher.*
2. **Decay factor 0.8 vs. a fixed window.** Options: exponential decay, or a plain average of the last 10. Recommendation: decay, so recent performance counts more.
3. **Hint credit values (1.0 / 0.75 / 0.5 / 0).** Options: these values, or a flat penalty. Recommendation: the table in section 1.1, tuned after data.
4. **Level-3 hints give zero credit.** Options: zero, or partial credit. Recommendation: zero, so a fully worked step never counts as mastery.
5. **Keep `[1,3,7,14]` in v1.** Options: keep, or switch to SM-2 now. Recommendation: keep, then measure.
6. **Reset `MISREAD_GIVENS` to 1 day.** Options: 1 day, or the first interval. Recommendation: 1 day.
7. **Active day definition.** Options: attempt only, or attempt or 10 minutes. Recommendation: attempt or 10 minutes, so reading and planning count.
8. **Number of freeze days: 2 per 7.** Options: 1, 2, or unlimited. Recommendation: 2, per section 4.2.
9. **Quiet hours for notifications: 21:00–07:00.** Options: these hours, or no notifications at all. Recommendation: these hours, with the student able to change them.
10. **3-hour daily guidance.** Options: 2, 3, or 4 hours. Recommendation: 3 hours, as a reminder only. *To verify with guardians and teachers.*
11. **Parent or guardian visibility.** Options: none in v1, a read-only summary, or full dashboard. Recommendation: none in v1. This depends on Phase 4 consent design.
12. **Migrating existing `masteryPercentage` values.** Options: rename and recompute, or show "not enough data" until attempts accumulate. Recommendation: rename, and show "not enough data" for skills without history (section 2.4).

---

## 8. Out of scope for Phase 5
- Any code change.
- Parent dashboards, accounts, or guardian consent (Phase 4).
- FSRS parameter fitting (deferred, see section 3.2).
- Server-side analytics.
