# CURRENT TASK — Phase 4.20: Full App Theme Synchronization, Gameplay SFX/Match Juice & Active-Zone Route Sidebar

**Branch:** `feat/thesis-final-product`.
**Status:** Implemented after authorization; automated verification passed. See the Phase 4.20 Execution Log for results and remaining manual checks.

## 1. Scope, baseline and safeguards

Read this entire document, ROADMAP.md, applicable repository instructions and the workspace diff before implementation. Preserve uncommitted Phase 4.19 and subsequent fixes; never reset dirty files.

Deliver all three items:

1. Full equipped-theme coverage across gameplay, feedback, modals, hubs and shared chrome.
2. Matching-pair SFX/visual feedback and missing explicit lesson/modal interaction sounds.
3. Rename CURRICULUM TREE to ZONE ROUTE and render only the active zone's nine stops.

Constraints:

- No Phase 5, auth enforcement/admin/CMS work, new npm dependencies or SQL migrations.
- Do not modify Supabase/localStorage progress persistence, shop economics, leveling, quest calculations, analytics calculations, clinical answers or `evaluateAnswer()` semantics.
- Preserve 24/24 four-star Platinum gating, Checkpoint C Pre-Mastery Sign-Off, atomic NPC completion, zero-heart remediation priority, NPC zero-heart/zero-curriculum-star behavior, `hasAwarded`, `awardedGems`, anti-farm rewards and one-time bounty protection.
- Do not change map coordinates, floor-guide geometry, stop ordering, hotspots, assets or backdrop framing. `pharmacyZones.js` and `mapObjectiveService.js` need no edits. Map CSS changes may skin chrome only, never geometry/layout.
- Preserve VN/Pilly/Onboarding/ContextualGuide APIs, target attributes, five onboarding steps, narrative collision guards and node-preview behavior.
- SFX mute must never mute `playMedicationAudio()` or `speakDrugName()`.
- Keep Profile's full 24-stage/four-zone matrix. Only Sidebar's route list is filtered.
- Retain RightInfoBar on disk for audits; do not remount it or restore a docked HUD.

## 2. Audited architecture and defects

Actual paths: the runner is `src/pages/Lesson/LessonSession.jsx`, citation is `src/components/QuestionCard/QuestionInfoModal.jsx`, NPC encounters live under `src/components/PharmacyMap/`. There is no standalone Lesson.jsx or BriefingModal.jsx to invent.

There is no theme context/provider to replace. App.jsx reads `getActiveEquippedTheme()`, calls `applyThemeToDocument()` and listens to `duoclongo:user-updated`. The service applies `data-theme` to html and body; default removes it. Portals inherit body tokens. Reuse this flow without another provider, state or persistence mechanism. ThemePreview deliberately scopes a local theme; previewing must not globally equip it.

All 16 themes require coverage: `default`, `forest_explorer`, `ocean_current`, `cloud_nine`, `midnight_galaxy`, `neon_lab`, `sakura`, `arctic`, `sunset`, `ember`, `mystic_forest`, `retro_terminal`, `biohazard_lab`, `candy_pop`, `cosmic_nebula`, `golden_scholar`.

Actual tokens in `src/styles/themes.css`:

- Surfaces: `--bg-page`, `--bg-surface`, `--bg-surface-hover`.
- Borders: `--border-color`, `--border-light`.
- Accents: `--color-primary`, `--color-primary-hover`, `--color-primary-shadow`, `--color-primary-dark`, `--color-secondary`, `--color-accent`, `--theme-glow`.
- Text: `--text-white`, `--text-light`, `--text-muted`. Despite its name, text-white is dark in Cloud Nine.

Existing `--vn-theme-*` aliases at `:root, [data-theme]` derive primary/secondary, surfaces, borders, ink, soft/muted/focus and button foreground. Preserve these contracts and earlier NPC/VN theme work. Do not reference invented tokens such as `--accent-primary` without defining an inherited alias.

| Confirmed location | Defect |
| --- | --- |
| FeedbackDrawer.css `.feedback-correct`, `.feedback-incorrect` | Fixed dark-green/red sheet surfaces. |
| Same file `.feedback-insight-box`, `.feedback-citation-btn` | Fixed white text/borders and dark overlays; Did-you-know is unsafe in light themes. |
| LessonSession.css `.lesson-runner-practice-tag` | Fixed lime tint/border. |
| MatchingQuestion.css selected/matched/progress | Fixed green despite themed base cards. |
| TallManQuestion.css guided badge/frame/input/preview | Fixed emerald gradients and mint accents. |
| MultipleChoiceQuestion.css `.mc-scenario-card` | Fixed green drug/scenario border/glow. |
| Sound-Alike/audio controls | Fixed blue/green interactive chrome. |
| LessonCompletion.css | Fixed mint stats/gate text, surfaces, glow and scrollbars. |
| MatchingQuestion.jsx | No SFX; untracked reset timers can clear newer selection state. |
| celebrationEffects.js | Star ticks already exist; audio starts around 420ms versus visual reveal around 160ms. Synchronize, do not duplicate. |
| Sidebar.jsx | All four units rendered; active-level events do not reliably identify displayed zone. |

## 3. Theme foundation and audit policy

In `src/styles/themes.css`, add derived UI surface/soft-accent/focus/scrollbar/button-foreground tokens where needed at `:root, [data-theme]`, retaining existing aliases. Use narrow per-theme foreground overrides where needed. In `src/index.css`, update shared primary/secondary/ghost controls, focus and selection; preserve import order/specificity. Audit App.jsx/userService theme application without changing its behavior.

Theme structural surfaces, borders, progress fills, selected/hover states, badges, input rings and text. Prefer theme surfaces with restrained accent mixing. Incorrect feedback may retain semantic red icons/border/tint without imposing a fixed dark-red sheet. Check normal/hover/focus/disabled/selected states.

Intentional exceptions: palette definitions, artwork/portraits, cosmetic identities/swatches, readable diegetic paper/ink, semantic warning/error indicators, gold/Platinum glyphs and small zone-identity markers. Fixed green progress fills or large panels are not semantic exceptions. Preserve icons/labels so state is not conveyed only by color.

Normal text must meet 4.5:1, large text 3:1, meaningful controls/focus 3:1. Check composited glass backgrounds and Cloud Nine/bright palettes. Primary-button foreground must work on normal AND hover fill; text-white alone is insufficient. Do not dim matched tile text below readable contrast.

## 4. File-by-file theme work

Every row is required audit coverage. Change only affected presentation and explicitly requested sound/state behavior. Confirm real paths before editing. JSX edits are needed only for inline presentation or specified wiring.

| Files | Required coverage / invariants |
| --- | --- |
| `src/pages/Lesson/LessonSession.jsx` / `.css` | PRACTICE badge, prompt, progress, footer, loading/empty/dev states; preserve heart/mastery meaning. |
| `src/components/QuestionCard/MatchingQuestion.jsx` / `.css` | Base/hover/selected/matched/focus cards, checkmarks and completion pill. |
| `src/components/QuestionCard/TallManQuestion.jsx` / `.css` | Guided target/frame/input/badge/live preview. Preserve inline-flex nowrap, --tm-seg-len, click focus, raw-case scoring, compact NPC mode. |
| `src/components/QuestionCard/MultipleChoiceQuestion.jsx` / `.css` | Drug/scenario surface, selected options and source badges. |
| `src/components/QuestionCard/SoundAlikeQuestion.jsx` / `.css` | Audio badge, speed control, option states; retain MP3 behavior. |
| `src/components/QuestionCard/DispensingDefenseQuestion.jsx` / `.css` | Outer chrome, option/stamp states; preserve cream order paper/scoring. |
| `src/components/QuestionCard/QuestionRenderer.jsx` / `.css` | Retry/origin badges, wrappers and single selection-tap ownership. |
| `src/components/FeedbackDrawer/FeedbackDrawer.jsx` / `.css` | Correct/incorrect sheets, Excellent heading, Did-you-know/Why-it-matters, citation, Continue, safe areas. |
| `src/components/QuestionCard/QuestionInfoModal.jsx` / `.css` | Official Reference & Citation shell, risk/source blocks, links, close/Got It; preserve text/URLs. |
| `src/components/AudioPronounceButton/AudioPronounceButton.jsx` / `.css` | Audio tint/ring/pulse, without changing clinical playback. |
| `src/components/TallManText/TallManText.css` | Decorative fixed-cyan underline; preserve clinical capitalization. |
| `src/components/GuidebookModal/GuidebookModal.jsx` / `.css` | Overview tabs/search/content/badges and actions; preserve selectors/content. |
| `src/components/UnitDescriptionModal/UnitDescriptionModal.jsx` / `.css` | Stage overview surface, statuses and actions. |
| `src/components/OutOfHeartsModal/OutOfHeartsModal.jsx` / `.css` | Shell/actions; retain red heart meaning and remediation. |
| `src/components/LessonCompletion/LessonCompletion.jsx` / `.css` | Shell, tier surroundings, metric strip, quests, accordion/scrollbars, gate notes/footer; preserve centered layout/mobile fit and reward guards. |
| `src/components/ClinicalPropCard/ClinicalPropCard.jsx` / `.css` | Theme outer frame/header/accent; preserve dark ink/light paper and vector stationery. |
| `src/components/PharmacyMap/NpcEncounterModal.jsx` / `.css` | Regression-audit briefing/decision/debrief/options/rewards; preserve fit, acts, transcripts, scoring and persistence. |
| `src/components/VNDialogue/VNDialogueBox.jsx` / `.css`, `DialogueLogDrawer.jsx`, `src/components/PillyDialogue/PillyDialogueBox.jsx` / `.css` | Frame, speaker halos, nameplates, log and CTA; preserve wrapper and nested Escape. |
| `src/components/ContextualGuide/ContextualGuide.jsx` / `.css`, `src/components/OnboardingTour/OnboardingTour.jsx` / `.css` | Highlight/arrow/chrome; preserve four-panel scrim, blocking and target tracking. |
| `src/pages/Practice/Practice.jsx` / `.css` | Search/filter tabs, Memory/Mistake cards, counts/actions; retain levels 1–5 and props. |
| `src/pages/Quests/Quests.jsx` / `.css` | Categories, progress, claim/completed/rewards; preserve resets/claim/cue guards. |
| `src/pages/Shop/Shop.jsx` / `.css` | Categories, prices, ownership/equipped/locked states and all cosmetics; retain swatches/art/pedestal/dual gates/cloud safety. |
| `src/pages/Profile/Profile.jsx`, `LearningAnalytics.jsx`, `Profile.css` | Cards, XP/wardrobe/charts/full matrix; audit inline green demo pill and undefined theme-primary fallbacks. |
| `src/components/LasaPairCard/LasaPairCard.jsx` / `.css` | Reference/SRS chrome, badges/actions. |
| `src/components/HubHero/HubHero.jsx` / `.css` | Overlay/text/chips over unchanged room art, including light themes. |
| `src/components/Layout/AppLayout.jsx` / `.css` | Desktop/mobile HUD, quests drawer/popover, XP/mute/progress. |
| `src/components/Sidebar/Sidebar.jsx` / `.css` | Header/status/progress and active-zone filter below. |
| `src/components/SidebarNav/SidebarNav.jsx` / `.css`, `src/components/MobileNav/MobileNav.jsx` / `.css`, `src/components/Navbar/Navbar.jsx` / `.css` | Navigation active/hover/focus surfaces; retain existing taps. |
| `src/pages/Learn/Learn.jsx` / `.css` | Floating selector/menu/step/objective chrome and resolved-zone publication. |
| `src/components/PharmacyMap/PharmacyMap.jsx` / `.css`, `NodePreviewPopover.jsx` / `.css` | Chrome-only preview/lock/quest/name/observation surfaces; never layout geometry. |
| `src/components/LevelUpToast/LevelUpToast.jsx` / `.css` | Fixed dark-green/mint shell/link; retain existing cues/level logic. |
| `src/components/RightInfoBar/RightInfoBar.jsx` / `.css` | Audit legacy presentation without remounting. |
| `src/pages/Home/Home.jsx` / `.css`, `src/pages/Login/Login.jsx` / `.css`, `src/components/AuthModal/AuthModal.jsx` / `.css`, `src/components/ProtectedRoute/ProtectedRoute.jsx` / `.css` | Presentation only; no access/auth changes. |
| `src/pages/CompletionPreview/CompletionPreview.jsx` / `.css`, `src/pages/ThemePreview/ThemePreview.jsx` / `.css`, TTS test page and remaining routed screens | Diagnostic chrome/inline styles; preserve deliberate palette previews, fixtures/audio behavior. |
| `src/components/UserAvatar/`, `src/components/VNDialogue/NpcPortraitArt.jsx`, asset/catalog files | Classify art/cosmetic colors as intentional; do not recolor identities. |

Finish with `rg` across ALL src CSS/JSX, including inline styles and green/teal classes. Review fixed navy/white/blue/purple chrome too. Document remaining literals by file/selector/reason. Optionally add `scripts/auditThemeSurfaces.js` and narrowly scoped `scripts/themeAuditAllowlist.json`; no blanket directory exemptions or indiscriminate hex bans. Static scans alone do not prove computed contrast.

## 5. Matching SFX, lesson flow and celebration timing

### Shared `src/utils/uiSfx.js`

Extend the existing lazy shared Web Audio engine, retaining all eight original cue exports and `duoclongo_completion_muted` / `duoclongo:sfx-mute-changed`. No separate preference or context per widget.

Add testable APIs:

- `playMatchSelectSound(options)`: quiet 45–55ms selection pop; no cue for disabled/matched/unchanged selection.
- Pure `getMatchChimeNotes(matchedCount, totalPairs)`: validate/clamp numeric inputs; return ascending notes, increasing approximately 0–3 semitones across four matches.
- `playMatchSuccessSound({ matchedCount, totalPairs, ...options })`: two-note chime approximately 70ms apart, once per new pair using the new count.
- `playMatchMismatchSound(options)`: distinct quiet low double-thud/buzz, brief and non-harsh.
- `playHeartLossSound(options)`: short descending cue only for actual curriculum heart loss.

Use gain envelopes, finite oscillators and disconnect cleanup. SSR, absent globals/storage, failed construction/resume, mute and suspended contexts must be harmless. Preserve the roughly 150ms stale-cue deadline; no delayed backlog after gesture unlock. Mute cancels active synthesized nodes. Reduced motion does not automatically mute audio. Clinical audio stays independent.

### `MatchingQuestion.jsx` / `.css`

Preserve pair normalization, shuffled columns, reverse selection and raw map payload. Improve existing justMatchedPair/shake state, rather than stacking animations.

1. Valid changed selection: one soft pop and themed active ring; pointer and keyboard share the same transition.
2. New correct pair: one escalating chime, crisp scale-pop/checkmark glow, then stable readable matched appearance.
3. Mismatch: one double-thud, horizontal `.animate-shake` or scoped equivalent, brief red flash and deterministic reset around 450ms. Reduced motion retains static error indication.
4. Track/cancel mismatch and success timers; guard question generation and unmount. Lock during mismatch resolution or invalidate stale timers so an old reset cannot erase newer selection. Disabled/submitted widgets cannot mutate.
5. No SFX inside render, useMemo or React state updater callbacks. Validate transitions once, play once and preserve StrictMode behavior.
6. Continue calling `onSelect(JSON.stringify(nextMap))` once only when all pairs complete. Internal mismatches do NOT deduct hearts, grade a question, append retries or record analytics. Parent evaluateAnswer still owns final grading.
7. Keep native keyboard controls and useful accessible selected/matched status; avoid noisy animation-frame announcements.

For ordinary MCQ/Dispensing Defense/Sound-Alike choices, add one quiet changed-selection tap where silent, preferably in QuestionRenderer. Exclude Matching, Tall Man keystrokes and medication playback buttons. Avoid child/parent duplicate taps.

### One owner per sound

| Interaction | Owner and behavior |
| --- | --- |
| Graded answer | Existing LessonSession → audioService correct/incorrect cues. No duplicate FeedbackDrawer effect. |
| Continue | LessonSession handleContinue after existing intro/guide/answer guards; one cue, no gameplay delay. |
| Heart loss | Existing deductHeart resolution: compare before/after and cue only real decrease. No extra deduction, no clamp/failure/Practice/NPC/re-render cue. Guard stale session/unmount and dev-override duplication. |
| Citation open | FeedbackDrawer explicit open handler. |
| Citation close | One QuestionInfoModal close wrapper for X/backdrop/Got It/Escape. Preserve links/focus and prevent bubbling duplicates. |
| Guidebook/Overview open | Existing map launch handlers already tap; keep that owner, no mount-effect sound. |
| Guidebook/UnitDescription/OutOfHearts close | One explicit common close wrapper per modal for supported paths. Auto-open stays quiet. |
| Briefing/stage intro/NPC dialogue | Existing VN Next/Skip/choice/Log taps; cover silent explicit close paths only. Learn zone briefing, LessonSession stage intro and NPC Act 1 are separate flows. Log Escape closes/sounds ONLY Log. |
| Navigation/claim/equip/level-up | Preserve Phase 4.19 ownership and guards. |
| Completion star reveal | Existing victory generator owns ticks; synchronize below. |

In `src/utils/celebrationEffects.js`, export pure `getStarRevealDelayMs(index)` using 160ms + 180ms per earned-star index. Use the same schedule for LessonCompletion visual delays and existing tick synthesis. Retain STAR_INTERVAL_MS, melody/overtones, tier particles, mute/replay and cleanup. Existing four-star accounting is four ticks + four melody notes + four overtones; do not layer another tick engine. No unearned-star sounds or replay rewards. Test StrictMode and unmount cancellation.

In `src/styles/animations.css`, reuse scoped compositor-friendly ring/pop/checkmark/shake. Reduced motion removes movement/shimmer while retaining state. Do not transform/disrupt the Tall Man editable word frame.

## 6. Active-zone route Sidebar

The sole visible route group is exactly:

`Stage 1 → Stage 2 → A → Stage 3 → Stage 4 → B → Stage 5 → Sign-Off → Unit Mastery`

Six stage buttons plus three NPC buttons = nine stops and one zone summary. Preserve X/24 ★, 4★ Platinum / 1–3★ badges, completed/locked states, NPC rewards and jump/launch behavior. Keep the map zone selector; do not create another four-zone accordion in Sidebar.

### New `src/services/zoneRouteService.js`

- Pure `resolveZoneRouteUnit({ units, hash, preferredUnitId, activeLevelId })` returns `{ unit, unitIdx, zone }` or safe empty result. Retain original index in the full units array. Filtering then reindexing a later unit to zero would bypass unlock checks.
- Priority: valid explicit stage/legacy lesson/NPC hash owner → published displayed unit → valid active-level owner → Storage. Ignore malformed IDs. Strip only `#npc_` from NPC hashes; checkpoint IDs themselves also start with npc_.
- Export stable `getActiveZoneSnapshot()`, deterministic frozen `getServerZoneSnapshot()`, `subscribeActiveZone(listener)` and `publishActiveZone({ unitId, ownerId })` or equivalent APIs. No browser globals during SSR, render-time mutation or cross-request user snapshot leakage.
- Ephemeral client navigation state only: no localStorage/Supabase changes. Deduplicate publication and emit `duoclongo:active-zone`; clean up listeners.
- Late-mounted mobile drawers read the current snapshot immediately. Reset on confirmed logout/account change, not transient profile-loading nulls; prevent previous-user state leakage.

### New `src/hooks/useActiveZoneRoute.js`

Use useSyncExternalStore with stable snapshots and unsubscribe behavior. Resolve route hashes without modifying progress or adding a provider.

### `src/pages/Learn/Learn.jsx`

Publish the resolved displayed unit in a dedicated effect covering initial load, selector/arrows, stage/NPC links, Sidebar events, programmatic selection and Back/Forward. Existing active-level effects return early on NPC hashes/unchanged levels and cannot be the only zone signal. Preserve navigate-level/navigate-npc events, hashes, preview-versus-launch behavior, Step 5 preview handoff and narrative collision guards.

### `src/components/Sidebar/Sidebar.jsx` / `.css`

- Rename header/tooltips/accessibility labels to ZONE ROUTE / Zone route. Keep internal canonical unit IDs.
- Render only subscribed active unit, preserving full-array index and previous-unit lookup. Existing mastery/unlock/NPC services remain authoritative; no duplicate math.
- Keep duoclongo:user-updated reactivity, data-sidebar-level-id/NPC attributes, hash links and event payloads.
- Preserve desktop list visibility/collapse. Mobile drawer on another hub shows last active zone; use Storage before Learn has published one.
- Re-resolve stale level highlight on zone change. Delayed old active-level events/RAF must not force another zone back into view.
- Scroll highlighted stop after filtered DOM commit using cancellable RAF/effect cleanup, not before its button exists.
- Verify keyboard focus, route readability and no horizontal overflow. Locked nodes remain non-launchable.

## 7. Regression implementation and verification

### New `scripts/testPhase420.js`

Use meaningful pure/runtime tests and mocked Web Audio; static wiring checks supplement behavior. Cover:

1. All 16 themes and listed gameplay/modal/hub families; selected/hover/focus/disabled states, Cloud Nine and explicit paper/art exceptions.
2. Original eight cue exports plus new cues: SSR, mute, failed storage/context/resume, suspended safety, bounded escalating pitches, shared context and cleanup. Clinical audio remains audible while SFX muted.
3. Matching left-first/right-first, unchanged/disabled/matched input, count escalation, final callback once, rapid mismatch/reset, question replacement/unmount and no per-mismatch grading/heart/analytics.
4. Continue/modal sound ownership, nested Escape, actual-heart-loss-only cues and no Practice/NPC loss cue.
5. Shared star schedule, existing tone counts, replay/mute and zero reward side effects.
6. Four-zone resolver/store fixtures; stage/NPC/legacy/invalid hashes, same-level zone switches, Back/Forward, late mobile mount and owner resets. Render six stage/three NPC buttons and one summary per active-zone fixture. Verify original unlock index and live stars.
7. No coordinate/gating/persistence changes and no reduction of Profile's 24-stage matrix.

Use installed project tooling. Do not add packages for a new DOM runner. If browser capability is unavailable, mark interactive checks pending rather than claiming static/SSR checks performed them.

### Existing tests: narrow intentional alignment

- `testPhase414.js`: change only Sidebar full-tree counts (24 stage/12 NPC/four summaries) to six/three/one, repeated for each zone fixture. Fully mastered active zone has six Platinum stage badges. Preserve HUD/HubHero/guide/shop/Profile assertions and Profile's full matrix.
- `testPhase411.js`: retain floating HUD/quest checks; update only directly superseded expectations.
- `testPhase2.js`, `testPhase49.js`: preserve aria-disabled=true locked-node semantics and nine-stop map rules. Sidebar filtering does not change map behavior.
- `testEncounterThemes.js`: extend VN coverage to gameplay feedback/widgets/completion/modal/hubs, light-theme readability and paper exceptions. Token-name presence alone does not prove contrast.
- `testCelebrationEffects.js`: retain tier/tone/mute/cleanup tests; add shared reveal/tick delay checks.
- `testPhase419.js`: preserve original cues/context/mute, preview placement/models, five-step target-click onboarding, Step 5 preview transition and non-overlap guards.
- Keep other regressions intact. Preserve intentional source contracts for user-state declarations, quest drawer state/handlers and guide selectors. Do not weaken behavioral tests just to get green.

Required strict ESLint command:

```powershell
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testPhase417.js scripts/testPhase418.js scripts/testPhase419.js scripts/testPhase420.js scripts/testCelebrationEffects.js scripts/testNpcViewportFit.js scripts/testEncounterThemes.js --max-warnings 0
```

Lint/run any new audit script too. Execute all 22 regression scripts and build, checking every exit code:

```powershell
$phase420Tests = @('1','2','3','4','45','46','48','49','410','411','412','413','414','415','416','417','418','419','420')
foreach ($phase420Test in $phase420Tests) {
    node "scripts/testPhase$phase420Test.js"
    if ($LASTEXITCODE -ne 0) { throw "Phase $phase420Test regression failed" }
}
node scripts/testCelebrationEffects.js
if ($LASTEXITCODE -ne 0) { throw 'Celebration regression failed' }
node scripts/testNpcViewportFit.js
if ($LASTEXITCODE -ne 0) { throw 'Viewport regression failed' }
node scripts/testEncounterThemes.js
if ($LASTEXITCODE -ne 0) { throw 'Theme regression failed' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
```

Record exact outputs/counts/exit codes and build advisories; do not suppress warnings or claim warning-free results without evidence. Confirm no package/lockfile/SQL/map-data changes attributable to this phase.

## 8. Manual browser acceptance

Test desktop 1366×768, 1920×1080 and short 1280×720; mobile 360px, 375×812, 390px, 430px and 768px breakpoint. Separate performed and pending checks.

- Equip all 16 themes through Shop; verify immediate propagation, reload/default restoration, portal inheritance and local ThemePreview isolation.
- Inspect PRACTICE/prompt/matching/Tall Man/all question types, feedback, Did-you-know, citation, Guidebook/overview, zero-heart, completion and every NPC/VN act/log under each theme. Check text/hover/focus contrast and readable paper.
- Inspect all hubs/guides; preserve search, five levels, wardrobe, quest claims and full analytics matrix; art/props unchanged.
- Match four pairs in either order: escalating chimes, ring/pop/checkmarks and one final callback. Wrong pairs flash/shake/thud once. Spam/keyboard/reset cannot corrupt state or submit twice.
- Toggle HUD/completion mute desktop/mobile; verify sync and clinical audio independence. Test fresh autoplay restrictions and repeated opens without errors/backlog.
- Exercise every supported citation/Guidebook/overview/briefing close path, nested Log Escape and Continue. Real curriculum heart loss sounds once; Practice/NPC/internal tile mismatch never deducts hearts.
- Complete 0–4-star sessions: ticks/reveals align, tier melodies remain distinct, reduced motion retains status, replay never awards again.
- Switch all zones; Sidebar shows exactly current nine stops/one summary. Test stage/NPC deep links, Back/Forward, live stars/NPC completion, late mobile drawer, logout/account change and locked-zone/Sign-Off rules.
- Verify desktop/mobile overlay fit, safe-area CTAs, unclipped Tall Man preview, no horizontal overflow and no guide/narrative/preview collisions.

## 9. Implementation order and future handoff log

1. Capture existing dirty-workspace baseline; inspect source and regressions.
2. Establish theme/foreground tokens, migrate gameplay/modals then hubs/shared chrome; maintain reviewed literal-color exceptions.
3. Extend SFX, stabilize matching transitions/timers, wire single sound owners and align existing star ticks.
4. Add active-zone store/hook, publish resolved Learn zone and filter Sidebar without changing progression indices.
5. Add tests, narrowly align Sidebar assertions, run verification and document browser QA.
6. After implementation append `## Phase 4.20 Execution Log` with every created/modified file, theme exceptions, sound ownership/timing, intentional test changes, exact results and desktop/mobile outcomes or limitations.

The original handoff was documentation only. Implementation was subsequently authorized; its results are recorded below.


## Phase 4.20 Execution Log

Date: 2026-12-03 (Asia/Shanghai). Implemented on `feat/thesis-final-product` over the existing dirty workspace, preserving previous work.

### Delivered

- Migrated fixed green/teal/navy/white UI chrome to inherited theme tokens across gameplay, modals, hubs and navigation. Added readable primary/hover/secondary, semantic, metal and scrollbar tokens. Fixed filled-control overrides, Tall Man highlights, Cloud Nine labels, citation/overview actions and status chips. Exact paper/art/cosmetic/semantic exceptions are documented in the audit allowlist.
- Added distinct matching select/success/mismatch and actual-heart-loss cues through the shared mute-safe context. Matching has a guarded transition path, mismatch lock, timer cleanup, retry-generation keys and one-time completion protection. Internal mismatches still have zero heart/scoring/analytics side effects. Continue/citation/modal closes have explicit sound owners. Existing star ticks share the 160/340/520/700ms reveal schedule; stale autoplay requests are dropped.
- Added ephemeral active-zone resolution/subscription, resolved Learn publication, account-owner reset and late-drawer snapshots. ZONE ROUTE displays six stages plus A/B/Sign-Off for the active zone, preserving original unlock indices, live stars/NPC states and post-commit active-stop scrolling. Profile retains its full 24-stage matrix.

### Files created

- `scripts/auditThemeSurfaces.js`
- `scripts/testPhase420.js`
- `scripts/themeAuditAllowlist.json`
- `src/hooks/useActiveZoneRoute.js`
- `src/services/zoneRouteService.js`

### Existing files modified in this phase

- `scripts/testCelebrationEffects.js`
- `scripts/testEncounterThemes.js`
- `scripts/testPhase414.js`
- `src/components/AudioPronounceButton/AudioPronounceButton.css`
- `src/components/AuthModal/AuthModal.css`
- `src/components/ClinicalPropCard/ClinicalPropCard.css`
- `src/components/ContextualGuide/ContextualGuide.css`
- `src/components/FeedbackDrawer/FeedbackDrawer.css`
- `src/components/FeedbackDrawer/FeedbackDrawer.jsx`
- `src/components/GuidebookModal/GuidebookModal.css`
- `src/components/GuidebookModal/GuidebookModal.jsx`
- `src/components/HubHero/HubHero.css`
- `src/components/LasaPairCard/LasaPairCard.css`
- `src/components/Layout/AppLayout.css`
- `src/components/Layout/AppLayout.jsx`
- `src/components/LessonCompletion/LessonCompletion.css`
- `src/components/LessonCompletion/LessonCompletion.jsx`
- `src/components/LevelUpToast/LevelUpToast.css`
- `src/components/MobileNav/MobileNav.css`
- `src/components/Navbar/Navbar.css`
- `src/components/OutOfHeartsModal/OutOfHeartsModal.css`
- `src/components/OutOfHeartsModal/OutOfHeartsModal.jsx`
- `src/components/PharmacyMap/NodePreviewPopover.css`
- `src/components/PharmacyMap/NpcEncounterModal.css`
- `src/components/PharmacyMap/PharmacyMap.css`
- `src/components/PillyDialogue/PillyDialogueBox.css`
- `src/components/ProtectedRoute/ProtectedRoute.css`
- `src/components/QuestionCard/DispensingDefenseQuestion.css`
- `src/components/QuestionCard/MatchingQuestion.css`
- `src/components/QuestionCard/MatchingQuestion.jsx`
- `src/components/QuestionCard/MultipleChoiceQuestion.css`
- `src/components/QuestionCard/QuestionInfoModal.css`
- `src/components/QuestionCard/QuestionInfoModal.jsx`
- `src/components/QuestionCard/QuestionRenderer.css`
- `src/components/QuestionCard/QuestionRenderer.jsx`
- `src/components/QuestionCard/SoundAlikeQuestion.css`
- `src/components/QuestionCard/TallManQuestion.css`
- `src/components/RightInfoBar/RightInfoBar.css`
- `src/components/Sidebar/Sidebar.css`
- `src/components/Sidebar/Sidebar.jsx`
- `src/components/SidebarNav/SidebarNav.css`
- `src/components/TallManText/TallManText.css`
- `src/components/UnitDescriptionModal/UnitDescriptionModal.css`
- `src/components/UnitDescriptionModal/UnitDescriptionModal.jsx`
- `src/components/VNDialogue/VNDialogueBox.css`
- `src/components/VNDialogue/VNDialogueBox.jsx`
- `src/index.css`
- `src/pages/CompletionPreview/CompletionPreview.css`
- `src/pages/Home/Home.css`
- `src/pages/Learn/Learn.css`
- `src/pages/Learn/Learn.jsx`
- `src/pages/Lesson/LessonSession.css`
- `src/pages/Lesson/LessonSession.jsx`
- `src/pages/Login/Login.css`
- `src/pages/NotFound/NotFound.css`
- `src/pages/Practice/Practice.css`
- `src/pages/Profile/Profile.css`
- `src/pages/Profile/Profile.jsx`
- `src/pages/Quests/Quests.css`
- `src/pages/Shop/Shop.css`
- `src/pages/ThemePreview/ThemePreview.css`
- `src/pages/TtsTestPage/TtsTestPage.css`
- `src/pages/TtsTestPage/TtsTestPage.jsx`
- `src/styles/themes.css`
- `src/utils/celebrationEffects.js`
- `src/utils/uiSfx.js`
- `docs/thesis-plan/CURRENT_TASK.md`
- `docs/thesis-plan/ROADMAP.md`


### Verification

Strict ESLint: section 7's exact command plus `scripts/auditThemeSurfaces.js`, exit 0, **0 errors / 0 warnings**; repeated after the final navigation refinements.

All 22 regression scripts listed in section 7 passed, each exit 0. Sidebar/HUD and Phase 4.20 were repeated after the final scroll/account refinements. Only intended Sidebar expectations were aligned in Phase 4.14; the global Profile matrix assertions remain unchanged. Exact suite result lines (mock-transport debug chatter omitted):

```text
Phase 1 regression assertions passed (demo persistence and mocked cloud transport).
Phase 2 component-render checks passed for all 4 zones.
Phase 3 NPC pools, rendering, randomization, rewards, replay, and mastery regression checks passed.
Phase 4 search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
Phase 4.5 dialogue, selectors, spotlight fallback, narrative isolation/mastery, persistence/reload/reset, cloud compatibility, and migration checks passed.
Phase 4.6 guide normalization, compatibility, concurrency/reload/reset, cloud fallback, all hub/mode selectors, rendering, pause guards, animations, and migration checks passed.
Phase 4.8 duration/pace, triggered quests, Pilly moods, count-up SSR, completion rendering, zero-heart/mastery gates, award invariants, and responsive CSS checks passed.
Phase 4.9 Checkpoint gating, multi-speaker scripts, shared VN/Pilly markup, nine-stop map states, all decision artifacts, save retry, and cleanup guards passed.
Phase 4.10 twelve checkpoints, 24 verified cases, distinct scripts/rewards, staged unlocking, sign-off/mastery replay, portrait aliases, nine-stop map and dynamic debrief/CTA checks passed.
Phase 4.11 Learn rail suppression, compact HUD/quest drawer, app-wide floating HUD compatibility, slim zone header, NPC medallions, and responsive CSS checks passed.
Phase 4.12 passed: 442 spoken beats audited; 12 checkpoints / 24 cases; zero stat narration; transcript ordering/deduplication; VN/Pilly log compatibility; first-assist/replay/review/save debriefs; keyboard, cleanup, and reduced-motion guards.
Phase 4.13 bespoke desktop/mobile routes, 12 observations, objective priorities/replays/clearance, Bezier geometry, responsive floor paths, diegetic stations, onboarding selectors, hotspot isolation, and full-bleed HUD checks passed.
Phase 4.14 passed: nine active-zone sidebar stops (all four zone fixtures), star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.
Phase 4.15 leveling boundaries/milestones, balanced rewards/unlimited hearts, demo reload/reset, dual-gate and cloud failure/concurrency safety, Migration 06/03 alignment, four costume assets, border/HUD/shop/profile SSR, live costume updates and level-up baseline guards passed.
Phase 4.16 exact responsive landmark coordinates, unchanged routes/legacy fields, 12 bounds audits with 4 approved spacing exceptions, four 900×1600 backdrops, SSR variables/fallbacks, live toggle/selection/Escape/modal/close behavior and mobile CSS guards passed.
Phase 4.17 inline/compact Tall Man, all-zone checkpoint handoffs and remediation precedence, PNG/SVG dual-speaker stage, 24 short stage intros and guide collision guards passed.
Phase 4.18 passed: seven RGBA props and safe registry mappings; four CSS/SVG stationery variants without raster frames; all 24 NPC decisions and Rx order fields/choices; scoped >7:1 paper ink, compact Tall Man, Practice props and five Shop pedestals with guide/economy anchors preserved.
Phase 4.19 SFX/mute/clinical-audio separation, shared context/throttle/stale resume, confetti cleanup, edge-clamped stage/NPC/locked previews, live preview-before-launch/native modifiers, HUD controls, onboarding collision and app-wide feedback checks passed.
Phase 4.20 passed: zone resolution/ownership/SSR/late subscribers; match transitions, reverse order, timer cleanup and single completion; escalating SFX/mute/context safety; star schedule and theme/lesson integration guards.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
NPC briefing checks passed: all 24 scenarios, three live dialogue beats, reward/replay stakes, shared card anchor, responsive framing and reduced-motion guards.
NPC viewport-fit presentation checks passed: all 24 decision cases retain full clinical metadata, controls, Tall Man preview, dual cast and CTA; desktop-only sizing and mobile fallback verified.
Encounter themes passed: default + 15 unlockables, root/body application, all-zone briefing/decision and Pilly SSR, primary/hover/selected/muted contrast >=4.5:1, captured paper-safe accents, responsive/reduced-motion and no stale teal surfaces.
```

`node scripts/auditThemeSurfaces.js` exited 0:

```text
Theme surface audit: 261 exact documented exceptions; 0 unreviewed literals.
```

`npm run build` exited 0. Final output summary:

```text
vite v8.0.16 building client environment for production...
transforming...✓ 2042 modules transformed.
dist/assets/index-gWadjr5U.css                                287.63 kB │ gzip:  45.91 kB
dist/assets/index-CLGbACyc.js                               2,492.12 kB │ gzip: 369.38 kB
✓ built in 835ms
(!) Some chunks are larger than 500 kB after minification. Consider:
```

The large-chunk advisory remains and was not suppressed. No packages, lockfile changes or migrations were introduced. Baseline SHA-256 comparisons confirm unchanged map data/objective service/map JSX, user data/schema, persistence, scoring, mastery/NPC-gating, shop/quest services and dependencies. PharmacyMap CSS changes affect color presentation only; all coordinate/path regressions pass.

### Browser checks performed

Used installed Edge with isolated temporary fixtures/profiles; no browser/test packages were installed. Temporary QA helpers/profiles are removed after verification.

- **416 automated rendered-state checks:** 16 themes × 13 gameplay/modal/hub fixtures × 375×812 and 1366×768. Final result: `textScan: [], checks: 416, overflow: [], failures: []`. Text was checked against composited background colors. This is rendered-state coverage, not a claim of inspecting every possible hover/disabled/animation frame. Completion/hub fixtures used actual SSR component markup in the browser to avoid award/account side effects.
- Mounted matching: wrong-pair flash/reset, reverse-order selection and full completion passed. Mounted feedback/citation open and Escape-close passed.
- Actual `/learn` with isolated demo fixtures: all four stage deep links yielded six stage/three NPC buttons and ZONE ROUTE; live zone switching updated Sidebar; opening the mobile drawer afterward retained the same Prescription Counter route in both instances.
- Existing suites separately cover all 24 NPC decisions, clinical paper contrast, mute/clinical-audio separation, guides, atomic rewards and progression guards.

### Remaining manual desktop/mobile checklist

- [ ] Listen on physical speakers/headphones to selection, escalating pair chimes, mismatch, heart loss, Continue, modal and 0–4-star cues; check volume/timing and fresh-browser autoplay.
- [ ] Equip/reset all themes through Shop and reload; inspect hover/focus/disabled states, citation links and every close path, including Log-only Escape.
- [ ] Inspect short 1280×720 and 1920×1080 desktop, plus 360/390/430/768px mobile; check safe-area CTAs, Tall Man preview, reduced motion, touch and keyboard focus.
- [ ] Exercise real-account logout/switch, Back/Forward, NPC hash launch, live stars and locked-zone/Sign-Off states; confirm Sidebar tracks the displayed zone without changing gameplay gates.
