# Eligibility check builder: staff guide

**Where:** Staff console → **Eligibility check** (`/admin/eligibility`)
**Who:** Super admins and Admins can edit and publish. Content editors can edit and save drafts; an Admin publishes.
**What it controls:** the free eligibility check on the website (`/eligibility`): every question, every answer, which questions each visitor sees, and the result they get at the end.

---

## Contents

1. [How it works, in five ideas](#1-how-it-works-in-five-ideas)
2. [Before you start](#2-before-you-start)
3. [Quick test: try every feature in 15 minutes](#3-quick-test-try-every-feature-in-15-minutes)
4. [Creating and editing questions](#4-creating-and-editing-questions)
5. [Conditions: "Show only if"](#5-conditions-show-only-if)
6. [Organising different types of questions (students, nurses, future types)](#6-organising-different-types-of-questions)
7. [Results: what the visitor sees at the end](#7-results-what-the-visitor-sees-at-the-end)
8. [Testing, previewing, publishing and rolling back](#8-testing-previewing-publishing-and-rolling-back)
9. [Worked example: adding the nursing branch](#9-worked-example-adding-the-nursing-branch)
10. [Adding a new type later (checklist)](#10-adding-a-new-type-later-checklist)
11. [Links for ads and buttons](#11-links-for-ads-and-buttons)
12. [Where results show up for staff](#12-where-results-show-up-for-staff)
13. [Rules of thumb](#13-rules-of-thumb)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. How it works, in five ideas

1. **Questions** are asked **one per screen**, in the order shown in the Questions tab. Each question has 2–12 answers, and the visitor picks one.
2. **"Show only if"** hides a question unless the visitor gave certain earlier answers. This is how one form serves students, nurses and anyone else: each group only sees its own questions.
3. **Results** are checked **from the top down**. The **first** result whose conditions all match is the one the visitor sees. The **last** result is the **default**: it catches everyone who matched nothing above it.
4. **Draft, then live.** Everything you change goes into a **draft**. The website keeps showing the **live** (published) version until an Admin presses **Publish**.
5. **Every publish is saved as a version.** You can copy any old version back into the draft and publish it again.

```
Visitor answers → questions shown depend on earlier answers → results checked top to bottom → first match is shown
```

---

## 2. Before you start

- Sign in to the staff console and open **Eligibility check** in the left menu.
- **Recommended first step (one time only):** without changing anything, press **Publish** once with the note *"Original form"*. The original form is then saved as a version, so you can always return to it from **Versions**. (Until the first publish the website uses a built-in copy, which doesn't appear in Versions.)
- **When testing the real form:** every test you send is a real enquiry. Afterwards, delete test enquiries in **Inquiries** (open the enquiry → *Delete this enquiry*, Admins only). Spam protection allows **3 enquiries per phone number per hour**, so use a different phone number for each test.

### The screen

```
[ Save draft ]  [ Preview draft ↗ ]  [ Publish ]                 Discard draft
───────────────────────────────────────────────────────────────────────────────
Status: "You're looking at the live version" / "Unsaved changes" / "Draft saved…"
───────────────────────────────────────────────────────────────────────────────
( Questions (7) )  ( Results (5) )  ( Test answers )  ( Versions )
```

| Button | What it does |
|---|---|
| **Save draft** | Checks the form for mistakes, then saves it as the draft. The website doesn't change. |
| **Preview draft** | Opens the real website form using the **draft**, in a new tab. Only signed-in staff can see it; nothing you enter there is saved or sent. Available after saving. |
| **Publish** (Admins) | Makes the saved draft live. It asks for an optional short note, e.g. *"Added nursing questions"*. |
| **Discard draft** | Throws the draft away and goes back to the live version. |

---

## 3. Quick test: try every feature in 15 minutes

Do this once to see everything working, then use **Discard draft** at the end so nothing changes on the website. (Steps 1–9 only change the draft.)

| # | Do this | You should see |
|---|---|---|
| 1 | Open **Eligibility check**. | The status says you're looking at the live (or built-in) form. 11 questions (each visitor sees 4–6 of them), 4 results. |
| 2 | **Questions** tab → click **Edit** on question 1 *"What is your goal?"* → **Add answer** → type `Work as a nurse abroad`. In the `?goal=` box next to it type `nursing`. | A 5th answer appears. |
| 3 | Scroll down → **Add question**. A new question appears **at the bottom**, already open. Set **Short name** `Nursing registration`, **Question** `Are you registered with the Sri Lanka Nursing Council?`. Leave the answers **Yes** / **No**. | — |
| 4 | In the new question, under **Show only if** → **Add condition** → choose **Goal** → tick **Work as a nurse abroad**. | The card header now says *"Only if Goal = Work as a nurse abroad"*. |
| 5 | **Results** tab → **Add result** (it appears just above *Default*, already open). **Internal name** `Nurse – registered`. Under **Show this result when**, tick **Work as a nurse abroad** in the first condition. **Add condition** → choose **Nursing registration** → tick **Yes**. **Title** `Nursing migration: you may be ready to apply`. **Message**: anything. **Button text** `Book a nursing consultation`, **Button link** `/contact`. | — |
| 6 | **Test answers** tab → pick **Work as a nurse abroad** in the first box. | *"Steps the visitor sees"* now ends with **Nursing registration**. |
| 7 | Answer **Yes** to *Are you registered…*. | The result box shows **Rule: Nurse – registered** and your title and button. |
| 8 | Change the registration answer to **No**. | The result falls through to **Default** (*"Let's talk it through"*). |
| 9 | Change the goal to **Study abroad**. | *Nursing registration* disappears from the steps and the result is **Student visa**. |
| 10 | Press **Save draft**. | *"Draft saved. Use Preview to try it, then Publish."* |
| 11 | Press **Preview draft**. In the new tab, go through the form choosing the nurse answer. | A gold banner *"Preview of the unpublished draft"*. The nursing question appears, and the nursing result shows at the end. Nothing is saved. |
| 12 | Open `/eligibility?goal=nursing` in a private browser window (not signed in). | The **live** form: no nurse answer yet, because the draft isn't published. |
| 13 | Back in the console → **Discard draft** → confirm. | Back to the live version. Nothing on the website changed. |

If you want to see the full live flow, publish in step 13 instead. Then fill in the form in a private window, check the enquiry in **Inquiries**, and use **Versions → Copy into draft** on *"Original form"* followed by **Publish** to undo.

---

## 4. Creating and editing questions

### Add a question

1. **Questions** tab → **Add question** (bottom of the list).
2. The new question is added **at the end** and opened. Fill in:

| Field | What to write | Example |
|---|---|---|
| **Short name** | 1–3 words. Shown in the progress list on the left of the form, and as the label on enquiries and in the CSV. | `English test` |
| **Question** | The full question, as the visitor reads it | `Have you taken an English test?` |
| **Help text** *(optional)* | One short line under the question | `A rough guide is fine.` |
| **Answers** | 2–12 answers. Keep each short (under 60 characters). | `IELTS 7+`, `OET B+`, `Not yet` |

3. Use **↑** / **↓** on the card to move it into the right position (see [§6](#6-organising-different-types-of-questions)).
4. **Save draft.**

### Answers

- **Add answer** adds a blank answer; type its text. **Remove** deletes one (each question needs at least 2).
- **"Not sure" answer** tick box: tick it for answers like *Not sure yet*. When a result message inserts this question's answer (see [§7](#inserting-answers-into-the-result-text)), it uses the fallback text instead, e.g. *"Student Visa – your chosen country"* rather than *"Student Visa – Not sure yet"*.
- **`?goal=` link name** (first question only): see [§11](#11-links-for-ads-and-buttons).

### Renaming is safe

Every question and answer has a fixed internal **ID** (shown at the bottom of an open question card: *"ID: dest"*). You can change the wording of any question or answer at any time; conditions and results keep working because they use the IDs, not the wording.

### Deleting

- **Delete question** (bottom of the open card) and **Remove** (answer) are blocked while a condition or result still uses them. The message tells you exactly where (e.g. *"used in result 'Nurse – registered'"*). Remove those conditions first.

### Limits

Up to **15 questions**, **12 answers** per question, **5 "show only if" conditions** per question, **8 conditions** per result, **30 results**. Visitors are on phones: fewer questions means more people finish.

---

## 5. Conditions: "Show only if"

A condition is: **[a question] is any of [answers you tick]**.

### How conditions combine

| You set up | Meaning |
|---|---|
| One condition, one answer ticked | `Goal = Nurse` |
| One condition, **several answers ticked** | **OR**: `Goal = Nurse` **or** `Goal = Caregiver` |
| **Several conditions** | **AND**: all must be true. `Goal = Nurse` **and** `Registered = Yes` |
| No conditions | Always shown |

In the editor it reads like this:

```
Show only if
  ┌ Goal              is any of  [✓ Work as a nurse abroad] [ Study abroad ] [ Travel / tourism ] …
  └ AND English test  is any of  [✓ OET B+] [✓ IELTS 7+] [ Not yet ]
```

### Rules the builder enforces

- **"Show only if" can only use questions that come earlier** in the list, because the visitor must already have answered them. If you try to move a question above one it depends on, the builder refuses and explains why.
- If a question is hidden, its answer doesn't count. If a visitor picks *Nurse*, answers a nurse question, then goes back and changes to *Study abroad*, the nurse answer is dropped automatically.

### Chaining (questions that depend on questions that depend on…)

A follow-up can depend on another conditional question:

```
1. Goal                                  (always)
2. Have you taken OET?                   show only if Goal = Nurse
3. Your OET grade                        show only if "Have you taken OET?" = Yes
```

Question 3 can only appear for nurses who said yes, because question 2 only appears for nurses.

### "OR across different questions"

One condition can't say *"Goal = Nurse **or** Registered = Yes"* (two different questions). If you need that, it's usually a sign to split it into two separate results instead (see [§7](#7-results-what-the-visitor-sees-at-the-end)).

---

## 6. Organising different types of questions

### The pattern to use

**The first question decides the path.** Put each group's questions in its own **block**, and give every question in the block the same "Show only if" on question 1.

```
 #  Question                         Show only if                       Who sees it
 1  Goal                              —                                  everyone
 ── Students ─────────────────────────────────────────────────────────────────────
 2  Where would you like to study?    Goal = Study abroad                students
 3  Age                               Goal = Study abroad                students
 4  Highest education                 Goal = Study abroad                students
 5  English test                      Goal = Study abroad                students
 6  Yearly budget                     Goal = Study abroad                students
 ── Tourists ─────────────────────────────────────────────────────────────────────
 7  Where would you like to travel?   Goal = Travel / tourism            tourists
 8  Who is travelling?                Goal = Travel / tourism            tourists
 ── Visiting family ──────────────────────────────────────────────────────────────
 9  Which country is your family in?  Goal = Visit family                visitors
 ── Tourists and visitors ────────────────────────────────────────────────────────
10  When are you planning to travel?  Goal = Travel / tourism, Visit family   both
11  Travelled abroad before?          Goal = Travel / tourism, Visit family   both
 ── Nurses (example: add when ready) ─────────────────────────────────────────────
12  Nursing qualification             Goal = Nurse                       nurses
13  SLNC registration                 Goal = Nurse                       nurses
 …
```

This is the built-in form. A student sees 1–6 (6 questions), a tourist 1, 7, 8, 10, 11 (5 questions) and a family visitor 1, 9, 10, 11 (4 questions).


### Guidelines

- **Shared questions first** (asked of everyone, no conditions): only Goal in the built-in form.
- **Then one block per type**, each question with the same "Show only if" on Goal.
- **Keep blocks together** in the list. It's easier to read, and "Show only if" always points back to question 1.
- **Don't reuse one question for two groups if the answers differ.** Students' *"English test"* (IELTS 6.5+ / under 6.5 / PTE / Not yet) and nurses' *"OET / IELTS result"* (OET B+ / OET C+ / IELTS 7+ / Not yet) should be **separate questions**, each shown only to its group.
- **Shared answers across groups:** if a question applies to two groups, tick both answers in one condition (`Goal is any of: Study abroad, Nurse`).
- **Each destination question is separate.** Students choose from the 7 study countries, tourists from the 11 tourist countries. To add a country, edit the right question (and its result title will pick it up automatically).

### Moving questions into place

New questions are added at the end. Use **↑** to move them up into their block. Order rules:

- A question can't move **above** a question it depends on.
- A question can't move **below** a question that depends on it.

---

## 7. Results: what the visitor sees at the end

### How a result is chosen

The builder goes down the **Results** list and shows the **first** result whose conditions all match. The last one, **Default**, has no conditions and catches everyone else.

**Order matters: put specific results above general ones.**

```
1. Nurse – ready to apply       when Goal = Nurse AND Registered = Yes AND English = OET B+ / IELTS 7+
2. Nurse – English first        when Goal = Nurse AND English = Not yet
3. Nurse – general              when Goal = Nurse
4. Student visa                 when Goal = Study abroad
5. Tourist visa                 when Goal = Travel / tourism
…
   Default                      (everyone else)
```

If *"Nurse – general"* were first, every nurse would get it and results 1–2 would never show. Use **↑ / ↓** to reorder (*Default* always stays last).

### Fields

| Field | Purpose | Example |
|---|---|---|
| **Internal name** | Staff only. Shown on the enquiry ("result shown: …") and in the CSV. Keep it stable, because you'll use it for reports. | `Nurse – ready to apply` |
| **Style** | **Good news (green)**: heading *"Good news: you may be eligible for"*. **Suggestion (neutral)**: heading *"Here's what we suggest"*. | Use Suggestion when the next step is preparation (e.g. English first). |
| **Show this result when** | Conditions (same editor as "Show only if"). Can use **any** question. | `Goal = Nurse` AND `English = Not yet` |
| **Title** | The big line the visitor sees | `Nursing migration: you may be ready to apply` |
| **Message** | 1–3 sentences: what this means and what happens next | `As a registered nurse, the next step is…` |
| **Button text / link** *(optional)* | An extra button under the message | `Start OET preparation` → `/services/ielts-preparation` |

The visitor's result page always also has **Chat on WhatsApp** and **Book a free consultation**; your button is in addition to those.

**Button links:**
- a page on this site, starting with `/`: `/contact?service=IELTS%20Preparation`, `/services/student-visa`, `/destinations/australia`
- or a full `https://` link

### Inserting answers into the result text

Put a question's **ID** in curly brackets to insert the visitor's answer:

| You write | Visitor sees |
|---|---|
| `Student Visa – {dest}` | *Student Visa – Japan* |
| `Student Visa – {dest\|your chosen country}` | *Student Visa – Japan*, or *Student Visa – your chosen country* if they picked a **"Not sure"** answer |

The ID is shown at the bottom of each open question card (*"ID: dest"*). New questions get IDs like `question-2`; that's fine, just copy it from the card.

### Results for a question nobody saw

If a result needs an answer to a nurse-only question, only nurses can match it; for everyone else that question was never shown, so it can't match. You don't need to add `Goal = Nurse` to such results, but adding it makes them easier to read.

### Wording

- Say **"you may be eligible"**, never "you are eligible". The result page always adds *"This is a guide, not a visa decision"*, and a consultant confirms everything.
- The **criteria** (which qualification, registration status or English score counts as "ready") must come from your consultants. Don't publish rules you're not sure about.

---

## 8. Testing, previewing, publishing and rolling back

### 1. Test answers (inside the console)

**Test answers** tab: answer as a visitor with the drop-downs. You see:
- **Steps the visitor sees**: which questions appear, in order
- **Rule**: which result matched, with its title, message and button

It uses your **current edits, even unsaved ones**, so you can check rules as you build them. Test every path: each goal, plus the "Not sure" and "Not yet" answers.

### 2. Save draft

Checks for mistakes first. If something's wrong you get a list, e.g. *"Write the answer text"* or *"Question 'SLNC': 'Show only if' can only use questions that come earlier"*. Nothing is saved until they're fixed.

### 3. Preview draft

Opens the real website form with the draft. Go through it on your phone too. Signed-in staff only, with a gold banner, and nothing is saved or emailed.

### 4. Publish (Admins)

Press **Publish**, add a short note, and confirm. The website changes within seconds.

- A visitor who was **part-way through** when you published gets *"We've just updated this form. Please refresh the page…"* instead of a wrong result.
- The published version appears in **Versions** with the date, who published it, and the note.

### 5. Roll back

**Versions** → **Copy into draft** on the version you want → check it → **Publish**.

---

## 9. Worked example: adding the nursing branch

> The answers and rules below are **placeholders** to show the mechanics. Replace them with your consultants' real criteria before publishing.

**Step 1: the entry point.** Question 1 (Goal) → **Add answer** `Work as a nurse abroad`, link name `nursing`.

**Step 2: nurse questions.** Add each one, set **Show only if: Goal = Work as a nurse abroad**, and move it up so the block sits together after the shared questions.

| Short name | Question | Answers |
|---|---|---|
| Nursing qualification | What is your nursing qualification? | Diploma in Nursing · BSc Nursing · Post-basic · Other |
| SLNC registration | Are you registered with the Sri Lanka Nursing Council? | Yes · In progress · No |
| Nursing experience | How many years have you worked as a nurse? | Under 1 year · 1–3 years · 3+ years |
| Nursing English | Your English test result? | OET B or higher · OET C+ · IELTS 7+ · Not yet |

**Step 3: shorten the student path** (optional). Set **Show only if: Goal = Study abroad** on *Education* and *Budget*.

**Step 4: nurse results**, added above the existing ones and ordered from most specific to least:

| Order | Internal name | When | Style | Title | Button |
|---|---|---|---|---|---|
| 1 | Nurse – ready to apply | Goal = Nurse **AND** SLNC = Yes **AND** Nursing English = OET B or higher / IELTS 7+ **AND** Experience = 1–3 / 3+ | Good news | Nursing migration: you may be ready to apply | Book a nursing consultation → `/contact` |
| 2 | Nurse – English first | Goal = Nurse **AND** Nursing English = Not yet / OET C+ | Suggestion | Start with your English test | IELTS & OET preparation → `/services/ielts-preparation` |
| 3 | Nurse – registration first | Goal = Nurse **AND** SLNC = In progress / No | Suggestion | Complete your SLNC registration first | — |
| 4 | Nurse – general | Goal = Nurse | Suggestion | Let's plan your nursing pathway | — |
| … | *(existing student, tourist, visitor results)* | | | | |
| last | Default | — | | | |

**Step 5: test** with **Test answers**, checking each nurse path lands on the right result:

| Answers | Expected result |
|---|---|
| Nurse, registered, 3+ years, OET B | Nurse – ready to apply |
| Nurse, registered, 3+ years, Not yet | Nurse – English first |
| Nurse, not registered, OET B | Nurse – registration first |
| Nurse, in progress, Under 1 year, Not yet | Nurse – English first *(rule 2 comes before rule 3: check that's what you want)* |
| Study abroad, Japan | Student visa (no nurse questions shown) |

**Step 6:** Save draft → Preview draft (on a phone too) → Publish with the note *"Added nursing branch"*.

**Step 7: advertise** `https://greenwayvisacenter.lk/eligibility?goal=nursing` on Facebook and TikTok. Visitors start on the nursing path with the goal already chosen.

---

## 10. Adding a new type later (checklist)

For example, *"Caregiver jobs in Japan"* or *"Working holiday in Australia"*:

- [ ] Question 1 (Goal): **add an answer** for the new type, with a link name (e.g. `caregiver`).
- [ ] **Add its questions** (only what a consultant needs to judge eligibility). Set **Show only if: Goal = the new type** on each.
- [ ] **Move them** into one block after the shared questions.
- [ ] If any shared question doesn't apply to the new type, add the new type's answer to (or exclude it from) that question's "Show only if".
- [ ] **Add results** for the new type (most specific first), above the existing ones.
- [ ] **Test answers**: every path of the new type, plus one student path to make sure nothing else changed.
- [ ] **Save draft → Preview draft → Publish** with a note.
- [ ] Share the link `/eligibility?goal=<link name>`.

---

## 11. Links for ads and buttons

Each answer on **question 1** can have a **link name** (the `?goal=` box). Then:

```
/eligibility?goal=nursing   → opens the check with "Work as a nurse abroad" already chosen
/eligibility?goal=study     → "Study abroad"
/eligibility?goal=travel    → "Travel / tourism"
```

- Use lowercase letters, numbers and dashes only, each name once.
- The website's own buttons already use `study`, `travel` and `visit` (the home page *"I want to…"* panel). **Don't rename these three**, or those buttons will stop preselecting.

---

## 12. Where results show up for staff

- **Staff email** for each eligibility enquiry: the answers in question order, and the result title as the "Service".
- **Inquiries → enquiry panel:** *"Eligibility answers · result shown: Nurse – ready to apply (form v3)"*, followed by every answer.
- **Inquiries list:** the **Service** column shows the result title, so you can search for e.g. *"Nursing"*.
- **Export CSV:** an *Eligibility result* column (the internal name) and one column per question.

Answers are saved as text when the enquiry arrives, so old enquiries stay readable even after you rename or delete questions later.

---

## 13. Rules of thumb

- **Fewer questions finish better.** Aim for 5–8 per path.
- **One idea per question**, short answers, and a "Not sure yet" option where people might genuinely not know.
- **Specific results above general ones**, and always test the order.
- **Keep internal names stable**: reports and CSVs group by them.
- **Rename freely**, but don't change what an answer *means* (e.g. turning "OET B+" into "OET C+"). Add a new answer instead, so old enquiries and rules stay correct.
- **Always Preview on a phone** before publishing.
- **Publish with a note** saying what changed. It makes the Versions list useful.
- Before a big change, check that **Versions** has a version you can go back to.

---

## 14. Troubleshooting

| Message or problem | What it means / what to do |
|---|---|
| *Write the answer text* | An answer is blank. Type something or **Remove** it. |
| *Give at least two answers* | Every question needs 2+ answers. |
| *'Show only if' can only use questions that come earlier* | Move the question below the one it depends on, or change the condition. |
| *Tick at least one answer* | A condition has a question selected but no answers ticked. Tick one or **Remove** the condition. |
| *The last result must be the default (no conditions)* | Shouldn't happen in normal use. Move the default back to the bottom, or remove its conditions. |
| *Link name "…" is used twice* | Two goal answers have the same `?goal=` name. |
| *"… is used in result '…'"* when deleting | Remove that answer or question from the listed conditions first. |
| *Can't move there* | The move would put a question above one it depends on (or below one that depends on it). |
| **Preview draft** is greyed out | Save the draft first. |
| **Publish** is missing | You're a Content editor. Save the draft and ask an Admin to publish. |
| A result never shows in Test answers | A result **above** it already matches those answers. Move it higher, or make the one above more specific. |
| A question never appears | Check its "Show only if": is the question it depends on itself hidden for that path? |
| The website still shows the old form | Has the draft been **published**? (The status line says "Draft saved… Not live yet" until it is.) |
| A visitor says "We've just updated this form" | They started before a publish. They just refresh the page; nothing is lost except their answers so far. |
