# Hands-on checks

These are the checks that no automated test can do. Use made-up values only. Do them on the version chosen for the beta, and write down the device, the browser version and what happened.

Skip a check if you do not have the device. Say so instead of guessing: a skipped check stays open.

## For Ramsey, about 25 minutes

### On a computer, with the review copy

The review copy opens with a double-click and needs no website. Unzip the folder first, so its pages can find each other.

| # | Where | Do this | It passes if |
|---|---|---|---|
| 1 | Any printer | Print a worksheet page and write in "Seen in Target" with a pen | All columns are on the paper, the text is readable, and there is room to write |
| 2 | Windows with NVDA, or a Mac with VoiceOver | Do [task 2](USER-GUIDE.md#review-tasks-for-testers) without looking at the screen | You hear each new rule, the result, and the column names in the worksheet tables |
| 3 | Mac, Safari | Open a saved draft with the file button. Change a rule, then reload | The draft opens. Write down whether Safari asked before reloading |

### On a phone, with the private preview

Phones do not run pages from a folder, so these wait until the private preview is updated. That needs its own approval.

| # | Where | Do this | It passes if |
|---|---|---|---|
| 4 | iPhone, Safari | Load an example, select Validate & preview, then download the draft and the worksheet page. Open the draft again from Files | Both files can be found and opened, and the same rules come back |
| 5 | Android phone, Chrome | The same as 4 | The same as 4 |
| 6 | Phone from 4 or 5 | Change the audience name, then close or reload the tab | Nothing to pass. Write down whether the phone asked first |

## For an Adobe Target practitioner

This walkthrough takes 15 minutes. It needs the sample worksheet from the review copy, a person who builds Target audiences, and someone to take notes. No Adobe login is needed. Do not show or name a customer's account, and do not explain the worksheet first.

| Minutes | Ask them to | Write down |
|---|---|---|
| 0 to 3 | Read section 1 and say who is in this audience | Their words, and anything they got wrong |
| 3 to 7 | Go through section 3. Is each suggested category where you would look in Target? | For each rule: yes, no, or where instead |
| 7 to 11 | Go through section 4. How would you run these test visitors? What would you expect when a signal is missing? | The tools they would use, and any row they cannot run |
| 11 to 13 | Say what is missing or unclear, and which step they would do first | Missing steps, and unclear words |
| 13 to 15 | Decide: would you use this worksheet or write your own? | Yes or no, and the reason |

Their answers are one person's experience. They do not show that a rule works in Adobe Target, and they do not change the "unverified" labels.
