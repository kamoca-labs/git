# Review comments

How to write and publish review comments on a PR/MR. The comments go out under the user's account, so they read as the user wrote them.

## Contents

- [Voice](#voice)
- [Shape of a comment](#shape-of-a-comment)
- [Severity](#severity)
- [Anchor](#anchor)
- [Summary](#summary)
- [Publish](#publish)
- [Never](#never)

## Voice

The reader is the author of the PR/MR. They must understand the problem and the fix from the comment alone, without opening another tab or asking back.

- Write in the language of the project. If it is unclear, use the user's language.
- State the problem as a fact the reader can check: the input or state that triggers it, and what goes wrong. "With more than 100 videos, the ones after the 100th are not loaded" and not "this may have problems with pagination".
- Calibrate, do not hedge. A real trigger is stated plainly. When you could not confirm a premise, say what to check and what follows from each answer: "If `replace()` keeps the `path`, the old copy is served; if it changes it, this is fine".
- Propose one concrete change, by name: the function, the option, the value. Not "review this", "improve the handling" or "consider refactoring".
- Name code in backticks: `CacheManualVideo::copy`, `page[size]`, `LockTimeoutException`. Point to another place by file and line.
- Write as a colleague. No praise as padding, no "great work, but", no "we found", no "the analysis shows", no apology.
- One comment, one problem. Two lines that need different changes get two comments, even when they belong to the same bug. The same mistake repeated in several places gets one comment on the first place, which names the others.

## Shape of a comment

```markdown
**<the problem in one sentence>.** <what triggers it and what the reader sees, in one to three sentences>

Suggestion: <the change>.
```

The headline is a claim, not a label: "**The manual reads only the first page.**", not "**Pagination:**" or "**Possible issue.**". When the fix is obvious and fits in the commented line, add the suggestion block of the forge (` ```suggestion `) after the text. Translate `Suggestion:` into the language of the comment.

## Severity

The severity orders the comments and goes in the summary. It is not a prefix of the comment: the headline and the trigger already show the weight.

| Severity | When | From a `/code-review` finding |
|---|---|---|
| `blocking` | a bug this change adds or makes worse, with a trigger someone can hit | `important` |
| `suggestion` | a real problem that does not block the merge, or a bug that already existed and the change exposes | `pre_existing` |
| `nit` | minor: a type, a name, a message, a broken project rule | `nit` |

A bug that already existed says so in the text ("this already came from main"), so the author does not take it as a regression.

## Anchor

A comment on the wrong line confuses more than it helps.

- Take the line from the diff, not from the finding. Count it in the new side of the hunk: a hunk `@@ -a,b +c,d @@` starts at line `c` of the new file, and each line that is not removed (`+` or context) adds one. Check that the text on that line is the code the comment talks about.
- Use `new_line` for an added or unchanged line and `old_line` for a removed line.
- A finding on a line outside the diff cannot be anchored. Put it in the summary, with `file:line`.

## Summary

Two or three lines, after the comments: how many comments of each severity (`blocking` as "to fix before the merge"), the ones that matter most by name, and the verdict: `Approved`, `Approved with suggestions` or `Changes required`. "Details in the line comments" ends the text.

## Publish

Publish everything in a single review:

- **GitHub (MCP)**: create the pending review (`pull_request_review_write` with `method: create`), add one comment per finding (`add_comment_to_pending_review`, with `path`, `line` and `side`) and submit with `method: submit_pending`, `event: COMMENT` or `REQUEST_CHANGES`;
- **GitHub (CLI)**: `gh api repos/{owner}/{repo}/pulls/<n>/reviews` with `commit_id`, `event`, `body` and `comments[]` (`path`, `line`, `side`, `body`);
- **GitLab (MCP)**: `save_merge_request_review` with `method: submit_review`, `comments` (`file`, `new_line` or `old_line`, `body`), `summary` and `verdict`. Send at most 20 comments per call. Above that, split the call, and send the `summary` only in the last one;
- **GitLab (CLI)**: one discussion per finding (`glab api projects/:id/merge_requests/<iid>/discussions` with `position`), then the summary with `glab mr note`.

Before you publish, read the open discussions of the PR/MR. A finding that a discussion already raises, by the user or by another reviewer, is not published again.

## Never

- A line that starts with `/` on GitLab: GitLab runs it as a quick action.
- An AI mention, `Co-Authored-By` or "Generated with" in a comment or in the summary.
- An approval, unless the user asked for it in the arguments.
