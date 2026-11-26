# LASA-Quest — Visual Novel-Style Mascot Conversation Demo Report (Refined: "Show More, Say Less")

**Document Title**: `LASA_QUEST_VISUAL_NOVEL_DEMO_REPORT.md`  
**Isolated Prototype Directory**: [`prototypes/visual-novel/`](file:///d:/3/duoclonego/prototypes/visual-novel/index.html)  
**Localhost Live URL**: **http://localhost:5173/prototypes/visual-novel/index.html**  
**Application Safety Confirmation**: **100% Isolated.** Zero production files in `src/` or `prototypes/navigation/` were modified.

---

## 1. Summary of Refinements ("Show More, Say Less")

Following our review of the initial prototype, we redesigned the Visual Novel conversation experience to eliminate text bloat and visual clutter:

### What Was Shortened
* **Mascot Dialogue Cut by ~70%**: Every mascot dialogue line is now **1 short, natural sentence (8–15 words)** instead of multi-sentence pharmacology paragraphs.
* **Player Choice Buttons Simplified**: Replaced long full-sentence choices and verbose category headers with **3 crisp, 3-word conversational pills** (`Check the prescription`, `Compare the drug names`, `Inspect both bottles`).
* **Single-Step Branching**: Choosing a dialogue response now triggers an immediate 1-sentence mascot reaction + visual object spotlight without forcing extra intermediate "Continue" screens.

### What Was Removed
* **Removed the Secondary Sub-Toolbar**: Eliminated the crowded second toolbar row of verbose scene titles and 7 emotion buttons above the stage.
* **Removed Overlapping Text Panels**: Removed the stacked intro paragraph + 3 full-text cards + magnified paragraph box inside the dialogue dock during Scenes 3 & 4.
* **Removed Redundant Chrome**: Removed duplicate character badges, footer metadata lines, and noisy SVG background text labels behind the mascot.

### What Was Redesigned Around Visual Storytelling
* **Visual Counter Props on Stage**: Instead of describing `Rx #409`, `hydrALAZINE 25 mg`, and `hydrOXYzine 25 mg` in long dialogue paragraphs, the three items sit visually on the counter stage with a bouncing **`👈 Check this`** indicator when Pilly points to them.
* **Visual Bottle Selection Activity (Scene 4)**: Instead of reading 3 long multiple-choice paragraphs inside the dialogue box, the player simply taps the right bottle card directly on the stage (`💊 hydrALAZINE 25 mg` vs `⚠️ hydrOXYzine 25 mg`).
* **One-Line Visual Takeaway Cards (Scenes 5 & 6)**: Clinical explanations are now presented as a single, scannable visual equation (`hydrALAZINE = Vasodilator (BP) • hydrOXYzine = Antihistamine (Sedative)`) paired with Pilly's expressive reaction.

### What Was Preserved
* All three switchable presentation variants (**`🅰️ Classic VN`**, **`🅱️ Modern Game`**, **`🅲 Environmental VN`**) and the **Comparison Hub**.
* The blank placeholder background default + **`🖼️ BG: Blank / BG: ON`** toggle button.
* Pilly's **Companion-Mentor** personality and **7 animated emotional states** (`👋 Friendly`, `❗ Concerned`, `❓ Curious`, `🔎 Inspecting`, `💡 Explaining`, `🌟 Excited!`, `💙 Supportive`).
* Real neural pronunciation audio buttons (`🔊`) for `hydralazine.mp3` and `hydroxyzine.mp3`.
* Both **Correct** (`🎉`) and **Encouraging Mistake** (`💙`) mascot feedback states.
