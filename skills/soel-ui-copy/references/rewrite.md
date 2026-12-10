# Rewriting by function

Each section says what the text must do. Apply the one that matches the string's function from the inventory.

## Message hierarchy (every state)

For each screen state decide, in order: the one fact the reader needs now; the action available next; the context that changes that decision; the tone the moment calls for. Say each idea once. When the heading already states the situation, the intro adds something new or goes.

## Actions and navigation

- A button or link names what will happen, with a verb and an object when the outcome isn't already obvious from the screen: "Send invitation", not "Submit"; "Delete broadcast", not "OK".
- Name the outcome, not the gesture: no "Click here", "Tap to".
- The same action keeps the same verb and noun everywhere it appears.
- Link text makes sense read alone; an icon-only control has an accessible name that says the same as a visible label would.

## Confirmations and destructive actions

- Name the object and the consequence: what is lost, who loses access, whether it can be undone.
- When undo is safe, prefer it over a confirmation.
- When confirming, ask with the action ("Cancel this invitation?") and label the confirm button with the same action ("Cancel invitation"). The dismiss button says what keeping things means ("Keep invitation") or simply "Cancel" when that cannot be confused with the action.
- Never `Yes` / `No` / `OK` on a decision with consequences.

## Forms and validation

- Labels persist; a placeholder is an example, never the label.
- State format, eligibility and limits before submission, beside the field they apply to.
- Explain why you ask for something only when the reason isn't obvious.
- A validation message says what to do, not what the reader did wrong: "Enter an email address or username", not "Invalid input" or "You must enter...".
- Mark required or optional one way across the form.

## Errors and permissions

An error answers, in this order and only as far as the system knows:

1. what failed - in the reader's terms, not the endpoint's;
2. why, when the cause is known and helps the reader;
3. what they can do now: retry, change an input, contact someone, or use an alternative.

- Never invent a cause or promise a fix the system cannot know. "Couldn't save your changes. Try again." beats a guessed reason.
- Internal codes and references go after the message, as support detail, never as the message.
- One pattern for failures across the scope ("Couldn't <verb> <object>."), chosen in the Step 3 glossary.
- Money, deletion, privacy and lost access are serious: be direct and calm; no humour.
- A permission error says what the reader cannot do and who can, when that is known.

## Empty states

Say which empty this is - first use, no results for a search, everything filtered out, no permission, or a failure that looks empty - and give the next useful action for that case. Never show "No items" for a load that failed.

## Loading

Name the real operation ("Loading members"), and set an expectation only when the wait is long enough to matter. Show real progress when the system has it; never fake it.

## Success and toasts

Confirm the outcome in a few words ("Invitation sent"). Mention a next consequence only when it changes what the reader should do ("They'll get an email with a link"). Routine success stays short; a toast stays one line.

## Help and helper text

Answer the question the control raises, don't restate the control's label. Move rare detail behind a link or disclosure. A tooltip adds information; it never carries the only copy of something critical.

## Docs and long-form prose

- Lead each section with its point; cut throat-clearing openers and summaries of what the reader just read.
- One idea per paragraph; examples beside the rule they illustrate.
- Keep code, commands, file names and API names exact and in code formatting.
- Prefer cutting a sentence to adding one. If the repo ratchets word count, every addition needs a matching cut.

## Marketing copy

- Every claim traces to the claims source. Specific beats grand: what the product does, for whom, with one concrete fact.
- Say each benefit once on the page. A slogan used in three sections is a tell, not a theme.
- Headings name a thing or make a claim; they don't tease.
- Calls to action name the step ("Request access"), not the feeling.

## Accessibility and localization

- Write whole sentences around variables so translators can reorder them; never build a sentence from fragments.
- Keep numbers, dates and plurals in the formatter or message syntax the code already uses.
- Leave room for 30-40% expansion; don't abbreviate to fit.
- `alt` text carries the information in the image; decorative images get empty `alt`.
- Don't let colour, an icon or punctuation carry the meaning alone.
