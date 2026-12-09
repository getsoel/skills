# AI tells, and fixing them without breaking the file

Interface text that reads as generated loses trust. Remove these patterns from everything you write or touch. Exempt any word that is literal for the product or its domain (a "seamless" knit, a "robust" statistical method) and the product's own names.

## Words and phrases

Cut or replace with the plain, specific word:

- **Hype:** seamless, seamlessly, effortless, robust, powerful, cutting-edge, world-class, best-in-class, next-generation, revolutionary, game-changer, supercharge, unlock, unleash, elevate, empower, transform, streamline, leverage (as a verb), delve, tapestry, landscape, realm, journey (for a workflow), ecosystem (for a product).
- **Empty intensifiers and hedges:** very, really, truly, simply, just, actually, basically, essentially, quite, perhaps, arguably, "it's worth noting", "it's important to note".
- **Throat-clearing:** "In today's fast-paced world", "Whether you're X or Y", "Let's dive in", "Here's the thing", "At its core".
- **Chatbot residue:** "Certainly!", "Great question", "I hope this helps", "As an AI", "Feel free to", leftover markdown (`**`, `##`) in rendered strings.
- **Vague actions:** "Submit", "Click here", "Learn more" with no object, "Get started" when the next step has a name.

## Structures

- **Negative parallelism:** "It's not just X, it's Y." / "Not X. Y." - state Y.
- **Rule of three by reflex:** lists of three adjectives or three "your X" phrases ("Your brand, your domain, your audience"). Keep a list only when it has exactly the items the product has.
- **The repeated slogan:** one antithesis or tagline reused across sections ("You run the events; we run the video"). Say it once, where it matters most.
- **The same feature told on every section.** Mention it where it answers the section's question.
- **Fragments as emphasis:** "Fast. Simple. Yours." in body copy.
- **Participial tails:** ", making it easy to...", ", ensuring that...". End the sentence; start a new one if the consequence matters.
- **Uniform heading shape:** every heading "Verb X, and Y." or "X, done right." Vary by what each heading has to say.
- **Vague attribution:** "Many teams find...", "Studies show..." without a source.

## Punctuation, by host syntax

Em dashes are the best-known tell. Rewrite most of them, but how depends on where the text lives:

| Where the text is | Safe replacement | Never |
| --- | --- | --- |
| Rendered UI string, JSX text, docs body | A full stop and a new sentence, a comma, or parentheses | A spaced hyphen or `--` as a stand-in |
| **YAML frontmatter** (`title:`, `description:` in `.md`/`.mdx`) | A full stop, a comma, or parentheses | **A colon followed by a space** - it is invalid in an unquoted YAML value and breaks the build. If a colon is truly needed, quote the whole value |
| JSON and i18n message files | Any of the above, inside the existing quotes | Unescaped quotes; changing ICU `{plural}` / `{select}` syntax |
| Template literals and strings with `${}` | Any of the above | Moving text across the `${}` boundary so a fragment is left dangling |
| JSX with entities (`&apos;`, `&quot;`) | Keep the entity style the file uses | Mixing raw and escaped quotes in one file if the linter forbids one |
| Ranges (`2-4`, `9:00-17:00`) | An en dash or "to", per the repo's style | Rewriting a range as a sentence |

Keep at most one dash-like aside per paragraph in long-form prose, and none in buttons, labels, toasts or errors.

## Final pass

Search every string you changed for each word above, for the structures, and for `—` (U+2014), ` -- ` and ` - ` used as dashes. Then parse every changed frontmatter and JSON file.
