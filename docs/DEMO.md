# Demo recording guide (target 3:30, hard limit 5:00)

You record the screen and your voice. Nothing here needs editing tools beyond trimming the ends.

## Two sites, on purpose

| Site | Use it for | Why |
| --- | --- | --- |
| `sidkhuntia.atlassian.net` | Mapping, questions, answering, publishing, the in-app "Find a handover" tab | Clean Payments demo data, and the Teamwork Graph map works here. |
| `one-atlas-zlvu.atlassian.net` | Asking the Last Word agent in Rovo | Only this site has Rovo. It also holds a handover page that was published earlier, so the agent has something to quote. |

Say this out loud once in the video: "Rovo isn't enabled on my own site, so for the agent I switch to a second site where it is." Judges accept it, and it is true.

## Setup (30 minutes before)

1. Two browser windows, same Mac: **Window S** signed in as you (siddharthakhuntia@gmail.com), **Window M** in a private window signed in as Marco Rossi (`siddharthakhuntia+marco@gmail.com`, password in `.env.seed` as `TEAMMATE_PASSWORD`). Marco is on both sites.
2. Window S, site `sidkhuntia`: open Confluence → Apps → Last Word. If a draft exists, press **Delete my draft**, then reload. The first screen must be "Leave nothing only in your head".
3. Delete any "Handover: Siddhartha Khuntia" page in the LWDEMO space on `sidkhuntia` (space → Pages, trash it) so publishing does not add "(2)" to the title.
4. Do not press Map my work before recording. The graph can briefly error right after pages are deleted, and a rehearsal run uses up the clean first map.
5. Window M, site `one-atlas-zlvu`: open `https://home.atlassian.com/o/6d094506-6862-4aa9-8b24-c2d3b63c01d7/agents`, find **Last Word**, press **Chat with Last Word**. Ask it once, off camera: "What did Siddhartha say about payout retries?" If it answers with a quote and a link, you are ready. If Marco cannot see the agent, use Window S for this scene and keep the wording the same.
6. Screen: 1920x1080 or a 16:9 window, browser zoom 110 to 125%, notifications off (Do Not Disturb), bookmarks bar hidden. Record with QuickTime (File → New Screen Recording) or Cmd+Shift+5, with the microphone on.
7. Have the answer bank below open on a second screen or printed. Answers are typed live, so keep them short.

## Answer bank

The questions are written by the model from each page or ticket, so the exact wording changes every run. Read whatever it asks, then answer from this list by topic.

| If the question is about | Say or type |
| --- | --- |
| Billing export runbook, why it runs when it does | Finance closes the books at midnight and the export reads the closed ledger. Run it earlier and it exports half-posted payouts. |
| Billing export runbook, who to contact | Dana in finance ops. If she is out, the on-call in #payments-oncall can re-run the job by hand from the scheduler. |
| Payout retry design notes or PAY-1, why the delay | The bank times out for about 30 minutes after a failed batch, so retrying earlier just burns the quota. |
| PAY-1, where it stands | The retry loop is half done. The branch is payout-retry-v2 and the missing piece is idempotency keys. |
| Anything else | Press **Skip**. Skipping is honest and fast. |

Only answer two or three. The point is the number dropping, not completeness.

## Script

Spoken text is in quotes. Actions are in plain text. Times are targets.

### 0:00 to 0:20, the problem (Window S, Confluence home or the Last Word intro)

"When someone leaves a team, most of what they know leaves with them. It lives in pages and tickets nobody else has touched. I built Last Word so the last thing you do before you go is hand that over properly."

### 0:20 to 0:50, map with the Teamwork Graph (Window S, Last Word)

Press **Map my work**. Wait for the counts.

"Last Word uses the Teamwork Graph to find every page, work item and goal I own, and checks who else has worked on each one." Point at the counts. "These are the items only I have touched. That is the risk." Scroll the table slowly and point at the **Only you** tags. If a yellow note appears, read it as it is. Do not hide it.

### 0:50 to 1:15, questions (Window S)

Press **Prepare questions**.

"For each risky item, Forge LLM reads the page or ticket and asks what only I could answer." Read one question aloud and point at the item it names. "It names the item, so it is never a generic form."

### 1:15 to 1:55, answer in the app (Window S)

Click the answer box, type the matching answer from the bank, press **Save and next**.

"I answer in plain words." Save a second one. Point at the **still only in your head** number. "Every answer lowers it."

Optional ten seconds: point at the **Answer in Rovo chat instead** button. "I could also answer this by chatting to the agent in Rovo."

### 1:55 to 2:25, publish (Window S)

Scroll to **Publish**. Choose the space **LWDEMO** in the dropdown, pick **Marco Rossi** as successor, leave the note checkbox on, press **Publish handover**.

"One click creates the handover page, labels it so it can be found, and leaves a note on each source page I answered about." Open the handover page: answers grouped by item. Then open one source page and show the note at the bottom.

### 2:25 to 3:00, successor without Rovo (Window M on `sidkhuntia`)

Open Last Word, press the **Find a handover** tab, type `payout`, press **Search**.

"Whoever takes over opens the Find a handover tab. They only see handovers they are allowed to open in Confluence. The search shows what I said, not just a link."

Point at the answer.

### 3:00 to 3:35, successor in Rovo (Window M on `one-atlas-zlvu`)

Switch to the Rovo chat with Last Word.

"Rovo isn't enabled on my own site, so for the agent I switch to a second site where it is." Type: `What did Siddhartha say about payout retries?` Wait for the answer.

"The agent calls Last Word's search action as Marco, so it can only quote handovers Marco can see, and it links the page."

### 3:35 to 3:50, close (any window, back on the handover page)

"Last Word: map what only you know, answer a few specific questions, publish. Nothing goes with you."

## Not in the script

- **MCP.** The Rovo MCP server is declared in the manifest and "Expose tools" is enabled on the install, but nobody has tested it from a real client. Only show it if it works in a rehearsal. Otherwise leave it out and do not claim it.
- **The interview in Rovo chat.** It works, but on `one-atlas-zlvu` the map is full of sample goals that belong to your account in that demo organization, so the questions would be about unrelated goals. Skip it there. The in-app interview covers the same ground.

## If something goes wrong on camera

- Yellow gap note about the Teamwork Graph: leave it in and say "the graph was not available for a moment, so Last Word fell back to search and told me". That is the designed behavior.
- The answer box looks empty after Save and next: that is correct, it cleared for the next question.
- Publish says the title is taken: it retries with "(2)". Fine to leave.
- Rovo is slow: wait up to 30 seconds, then cut the pause out when trimming.
- Stop and restart the recording rather than talking through a long error. Two takes of 3 minutes beat one of 6.

## After recording

Trim the start and end, export as MP4, upload to YouTube as **Unlisted**, and paste the link into Devpost. Then make `sidkhuntia/last-word` public, in the same sitting, so the link in the submission works.
