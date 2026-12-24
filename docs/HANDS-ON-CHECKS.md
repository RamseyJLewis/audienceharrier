# Hands-on checks

These are the checks that no automated test can do. Use made-up values only. Do them on the version chosen for the beta, and write down the device, the browser version and what happened.

Skip a check if you do not have the device. Say so instead of guessing: a skipped check stays open.

## For Ramsey, about 25 minutes

| # | Where | Do this | It passes if |
|---|---|---|---|
| 1 | iPhone, Safari | Load an example, select Validate & preview, then download the draft and the worksheet page. Open the draft again from Files | Both files can be found and opened, and the same rules come back |
| 2 | Android phone, Chrome | The same as 1 | The same as 1 |
| 3 | Phone from 1 or 2 | Change the audience name, then close or reload the tab | Nothing to pass. Write down whether the phone asked first |
| 4 | Any printer | Print a worksheet page and write in "Seen in Target" with a pen | All columns are on the paper, the text is readable, and there is room to write |
| 5 | Windows with NVDA, or a Mac with VoiceOver | Do [task 2](USER-GUIDE.md#review-tasks-for-testers) without looking at the screen | You hear each new rule, the result, and the column names in the worksheet tables |
| 6 | Mac, Safari | Open a saved draft with the file button. Change a rule, then reload | The draft opens. Write down whether Safari asked before reloading |

## For an Adobe Target practitioner

This takes about 15 minutes and needs no login. Give them one worksheet page made from an example with made-up site names. Do not explain it first, and do not ask them to build it in a customer's account.

1. In your own words, who is in this audience?
2. Which step would you do first in Target? Which steps are unclear?
3. For each condition, is the suggested category where you would look? If not, where?
4. Is anything wrong or missing for the way your site sends these values?
5. Could you run the test visitors with the tools you have? What would you use?
6. What would you expect Target to do when a signal is missing?
7. Would you use this worksheet or write your own? Why?

Their answers are one person's experience. They do not show that a rule works in Adobe Target, and they do not change the "unverified" labels.
