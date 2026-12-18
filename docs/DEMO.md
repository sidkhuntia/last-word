# Demo recording guide (target 3:50, hard limit 5:00)

The video has eight sections. Each section has its own setup (only if it needs one), the actions to perform on screen, and the voice-over with pauses.

## Already recorded

The screen for every section was recorded with Playwright at 1920x1080 (H.264, no audio, with a visible pointer). The files are in the `last-word-demo` folder, numbered 00 to 09 (00 is the intro card, 09 the outro card), plus `last-word-demo-with-cards-silent.mp4` (3:41) and `last-word-demo-all-sections-silent.mp4` (3:30, no cards). Add the voice-over below on top in iMovie or QuickTime. Section 8 is a 12-second hold on the final Rovo answer.

On `sidkhuntia` the recording used up the demo state: the draft is published and the page "Handover: Siddhartha Khuntia (2026-12-18)" exists in LWDEMO. To record anything live again, press **Delete my draft** and move that page to trash first.

Two ways to record, pick one:

- **One take.** Screen recording with your microphone on. Read the voice-over while you click.
- **Two passes (easier).** Record the screen for each section in silence, following the actions. Then record the voice-over for each section while watching the clip. Each section lists its target length, so the clip and the voice-over end together. Merge them in QuickTime or iMovie.

Pause marks in the voice-over: `[1s]` is a short breath, `[2s]` is a beat to let something on screen land, `[3s]` is when the screen is doing the work (waiting for a result). Speak at a calm pace, about 140 words a minute.

## What was verified

| Check | Result |
| --- | --- |
| Marco sees the Last Word agent on `one-atlas-zlvu` (Rovo Home → Agents) | Yes |
| Marco asks "What did Siddhartha say about payout retries?" | The agent quotes the handover and names the source page |
| Marco asks "Who do I call when the billing export fails?" | The agent quotes the answer (Dana in finance ops) and names the source page |
| Marco searches "payout" in the app's **Find a handover** tab | Works (tested on `one-atlas-zlvu`) |
| MCP from a real client | **Not tested.** Not in the script. |

## Two sites, on purpose

| Site | Used for | Why |
| --- | --- | --- |
| `sidkhuntia.atlassian.net` | Sections 2 to 6 | Clean Payments demo data. The Teamwork Graph map works here. |
| `one-atlas-zlvu.atlassian.net` | Section 7 | Only this site has Rovo. It holds a handover page published earlier, so the agent has something to quote. |

## Section 0. One-time setup (30 minutes before)

Do these once, in this order.

1. **Window S**: your normal browser, signed in as you (siddharthakhuntia@gmail.com).
2. **Window M**: a private window, signed in as Marco Rossi (`siddharthakhuntia+marco@gmail.com`; the password is `TEAMMATE_PASSWORD` in `.env.seed`). Marco is a member of both sites.
3. In Window M, open two tabs and leave them ready:
   - Tab 1: `https://sidkhuntia.atlassian.net/wiki/apps/faffddb6-c871-4fb4-b7ea-d7f11d6cabb4/7b6ca7f9-af04-4b00-825b-acdc17f84ba9/last-word`
   - Tab 2: `https://home.atlassian.com/o/6d094506-6862-4aa9-8b24-c2d3b63c01d7/agents`, then press **Chat with Last Word** so the chat is open.
4. In Window S, on `sidkhuntia`, open Confluence → Apps → Last Word. If you see a draft, press **Delete my draft** and confirm, then reload. The first screen must read "Leave nothing only in your head".
5. On `sidkhuntia`, open the **LWDEMO** space and move any page titled "Handover: Siddhartha Khuntia" to trash, so the new page is not titled "(2)".
6. **Do not press Map my work yet.** A rehearsal uses up the clean first map, and the graph can briefly error right after pages are deleted.
7. Screen: 16:9 window (1920x1080 if you can), browser zoom 110 to 125%, Do Not Disturb on, bookmarks bar hidden. Record with QuickTime (File → New Screen Recording) or Cmd+Shift+5, with the microphone on only if you are doing a one-take.
8. Open the answer bank below on a second screen or on paper.

### Answer bank

The questions are written by the model from each page or ticket, so the wording changes every run. Read whatever it asks, then answer from this list by topic.

| If the question is about | Type |
| --- | --- |
| Billing export runbook, why it runs when it does | Finance closes the books at midnight and the export reads the closed ledger. Run it earlier and it exports half-posted payouts. |
| Billing export runbook, who to contact | Dana in finance ops. If she is out, the on-call in #payments-oncall can re-run the job by hand from the scheduler. |
| Payout retry design notes or PAY-1, why the delay | The bank times out for about 30 minutes after a failed batch, so retrying earlier just burns the quota. |
| PAY-1, where it stands | The retry loop is half done. The branch is payout-retry-v2 and the missing piece is idempotency keys. |
| Anything else | Press **Skip**. |

Answer two or three questions only. The point is the number dropping, not completeness. Answering the billing export and the payout retry questions makes sections 6 and 7 match what the agent quotes.

---

## Intro card (4 seconds, before section 1)

**Clip:** `00-intro-card.mp4` (image: `intro-card.png`). White card, "Last Word" in large type, then "Hand over what only you know, before you go." Fades in and out. All the times below start 4 seconds later when you use it.

**Voice-over:** none. Let it sit in silence, or start any music here.

---

## Section 1. The problem (0:00 to 0:20)

**Setup:** none. Start the recording on the Last Word intro screen in Window S.

**Actions:**
1. Hold on the intro screen: "Leave nothing only in your head".
2. Do not click anything.

**Voice-over:**

> When someone leaves a team, most of what they know leaves with them. [1s]
> It lives in pages and tickets that nobody else has touched. [2s]
> So I built Last Word. [1s] The last thing you do before you go, is hand that over properly. [2s]

---

## Section 2. Map the work (0:20 to 0:55)

**Setup:** the draft was deleted in section 0. This is the first map.

**Actions:**
1. Press **Map my work**. Wait for the counts and the table (about 5 to 15 seconds).
2. Rest the cursor on the **still only in your head** count.
3. Scroll the table slowly and rest the cursor on two or three **Only you** tags.
4. If a yellow note about the Teamwork Graph appears, leave it on screen and read it in the voice-over. Do not retry.

**Voice-over:**

> I press Map my work. [3s]
> Last Word asks the Teamwork Graph for every page, work item and goal I own, [1s] and checks who else has worked on each one. [2s]
> These counts are the risk. [1s] Items that only I have touched. [2s]
> If it were someone else's work, nobody would know to ask. [2s]

---

## Section 3. Questions that name the work (0:55 to 1:20)

**Setup:** none.

**Actions:**
1. Press **Prepare questions**. Wait for the first question (about 5 to 10 seconds).
2. Rest the cursor on the item name above the question, then on the question text.

**Voice-over:**

> Now Prepare questions. [3s]
> For each risky item, Forge LLM reads the page or the ticket, and asks what only I could answer. [2s]
> This one is about the billing export. [1s] It names the item, so it's never a generic form. [2s]

(Say the item name the screen actually shows. If it is a different item, replace "the billing export" with that item.)

---

## Section 4. Answer in plain words (1:20 to 2:00)

**Setup:** keep the answer bank in view.

**Actions:**
1. Click the answer box. Type the matching answer from the answer bank. Press **Save and next**.
2. Rest the cursor on the **still only in your head** count after it drops.
3. Answer a second question the same way. Press **Save and next**.
4. Rest the cursor on the **Answer in Rovo chat instead** button for two seconds. Do not press it.

**Voice-over:**

> I answer in plain words. [3s] Save and next. [2s]
> And the count drops. [1s] Every answer lowers it. [2s]
> Another one. [3s] [1s]
> I could also do this in a chat, with the agent, by pressing Answer in Rovo chat instead. [2s]

---

## Section 5. Publish the handover (2:00 to 2:35)

**Setup:** the LWDEMO space has no handover page from earlier (done in section 0).

**Actions:**
1. Scroll to **Publish**. Open the space dropdown and choose **Last Word demo (LWDEMO)**.
2. In the successor field, choose **Marco Rossi**. Leave the note checkbox on.
3. Press **Publish handover**. Wait for the green "Handover published" message.
4. Open the handover link. Show the answers grouped by item.
5. Go back, open one source page you answered about (for example **Billing export runbook**) and scroll to the note at the bottom.

**Voice-over:**

> Time to publish. [1s] I choose a space, and name Marco as the successor. [2s]
> One click. [3s]
> Last Word creates the handover page, with my answers grouped by item. [3s]
> It labels the page so it can be found. [1s]
> And on the source page, it leaves a note pointing back to the handover. [3s]

---

## Section 6. The successor searches in the app (2:35 to 3:05)

**Setup:** Window M, Tab 1 open on `sidkhuntia` Last Word (section 0).

**Actions:**
1. Switch to Window M, Tab 1. Reload.
2. Press the **Find a handover** tab.
3. Type `billing export`. Press **Search**.
4. Rest the cursor on the answer text in the result.

**Voice-over:**

> Now I'm Marco, the person taking over. [2s]
> In Last Word there's a Find a handover tab. [1s] I search for "billing export". [3s]
> It shows what I said, not just a link. [2s]
> And Marco only sees handovers he is allowed to open in Confluence. [2s]

---

## Section 7. The successor asks Rovo (3:05 to 3:40)

**Setup:** Window M, Tab 2, the Last Word agent chat open on `one-atlas-zlvu` (section 0). If the chat has old messages, press **New chat with Last Word**.

**Actions:**
1. Switch to Window M, Tab 2.
2. Click the message box and type: `What did Siddhartha say about payout retries?` Press Enter.
3. Wait for the answer (about 8 to 14 seconds). Rest the cursor on the quote and then on the **Source** link.
4. Optional, if time allows: type `Who do I call when the billing export fails?` and show the answer.

**Voice-over:**

> Rovo isn't enabled on my own site, [1s] so for the agent I switch to a second site, where it is. [2s]
> I ask the Last Word agent, "What did Siddhartha say about payout retries?" [3s]
> It searches the published handovers as me, so it can only quote what I can see. [2s]
> It quotes the answer, and it names the source page. [3s]

---

## Section 8. Close (3:40 to 3:55)

**Setup:** none. Stay on the Rovo answer, or switch back to the handover page.

**Actions:**
1. Hold on the screen. Stop the recording after the last sentence plus two seconds.

**Voice-over:**

> Last Word. [1s] Map what only you know, answer a few specific questions, and publish. [2s]
> Nothing goes with you. [2s]

---

## Outro card (7 seconds, after section 8)

**Clip:** `09-outro-card.mp4` (image: `outro-card.png`). "Nothing goes with you." with "Map what only you know. Answer a few questions. Publish.", the repo address `github.com/sidkhuntia/last-word` and "Built on Forge with the Teamwork Graph, Rovo and Forge LLM". Start the voice-over as the card fades in.

**Voice-over:**

> Last Word is built on Forge, [1s] with the Teamwork Graph, Rovo, and Forge LLM. [2s]
> The code is on GitHub. [1s] Thank you for watching. [2s]

The GitHub address only works once you make the repo public, so do that before you submit.

---

## Not in the video

- **MCP.** The Rovo MCP server is declared in the manifest and "Expose tools" is enabled on the install, but nobody has tested it from a real client. Only show it if it works in a rehearsal. Otherwise leave it out and do not claim it.
- **The interview in Rovo chat.** It works, but on `one-atlas-zlvu` the map is full of sample goals that belong to your account in that demo organization, so the questions would be about unrelated goals.

## If something goes wrong on camera

- **Yellow gap note about the Teamwork Graph:** leave it in and say "the graph wasn't available for a moment, so Last Word fell back to search and told me". That is the designed behavior.
- **The answer box looks empty after Save and next:** that is correct, it cleared for the next question.
- **Publish says the title is taken:** it retries with "(2)". Fine to leave.
- **The agent is slow:** wait up to 30 seconds, then cut the pause when trimming.
- **Marco cannot see the agent:** record section 7 in Window S instead. The wording of the question stays the same because it names Siddhartha.
- Stop and restart rather than talking through a long error. Two takes of 3 minutes beat one of 6.

## After recording

Trim the start and end, export as MP4, upload to YouTube as **Unlisted**, and paste the link into Devpost. Then make `sidkhuntia/last-word` public in the same sitting, so the link in the submission works.
