# SignalHarrier user guide

SignalHarrier helps you plan an audience, find mistakes in its rules, and hand it to the person who builds it in Adobe Target. It runs in your browser, sends nothing anywhere, and has no connection to Adobe.

**Before you start:** never enter personal data, customer names or real visitor details. SignalHarrier catches obvious patterns only and cannot recognize a person's name. Your site's parameter names and category values are fine.

## Build an audience

1. **Start.** Load an example, open a saved draft, or edit the rule on the page. "Undo loading rules" brings your previous rules back and keeps your edits. The page asks before a load would discard unsaved work.
2. **Set the rule.** Choose AND or OR for each group. Add conditions and groups as needed. The limits are 12 conditions, 6 groups and 3 levels.
3. **Add your site's names.** Enter the parameter names and values your site uses. You can plan without them, but the worksheet cannot be signed off while a needed name is missing.
4. **Select Validate & preview.** Fix anything under "Audience checks" before you go on.
5. **Try a synthetic visitor** to see why someone would match or not.
6. **Download the build worksheet** and give it to the person who builds the audience. It is a page that opens in any browser and prints. Ticked boxes are not saved, so print it or keep notes. A Markdown copy is also available.
7. **Export the draft** if you want to open it again later. Nothing is saved in the browser. Check that the file is in your downloads, then select "I have the draft file". Most browsers ask before you close or reload the page with unsaved rules or site names, but phones may not.

## Read the results

| Result | Meaning |
|---|---|
| Match or No match | The rule is decided by the values shown. |
| Unknown | A value is missing and could still change the result. SignalHarrier never treats a missing value as "not equal". |
| Problem | Part of the rule can never match. |
| Warning | Part of the rule matches everything or changes nothing. |
| "Matches 3 of 36 combinations" | A count of made-up value combinations. It is not audience size, reach or traffic. |

## Use the worksheet

- It is a guide for a person, not a file that Adobe Target can import.
- Its Adobe categories and evaluators are candidates from public documentation. Confirm each one in your own test environment.
- Run every test visitor there and write down what you see. If a result differs from the worksheet, stop and check the rule it names.
- If the worksheet says "Do not sign off yet", fix the rules or add the site names it lists, then download a new one.
- For missing signals, ask an Adobe Target practitioner which cases can be reproduced in an authorized test account. Record what Target does, or why a case cannot be reproduced. The Adobe pages reviewed do not say.

## What it cannot do yet

- Only five signals exist: page type, device type, visitor type, locale and cart items from 0 to 5. Their categories are fixed.
- It does not read pages, count visitors, or create or upload audiences.
- Nothing has been tested against an Adobe Target account.

## Review tasks for testers

Try these without help, and note where you hesitate:

1. Load "Impossible audience". Explain why it fails, then fix it.
2. Build "returning visitors on mobile or tablet, but not on checkout". Check that the plain-language rule says the same thing.
3. Export the draft, reload the page, and open the draft again.
4. Download the worksheet. Explain what you would do with it, and whether Adobe Target could import it.
5. Repeat task 2 using only the keyboard, and again with a screen reader if you use one.
