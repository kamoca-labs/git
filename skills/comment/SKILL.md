---
name: comment
description: Publishes the findings of a review already in the conversation, such as /code-review, as one review with inline comments on the PR/MR, under the user's account. Only the user calls it, with /git:comment.
argument-hint: "[<link|PR/MR number>] [only <n,...>|skip <n,...>] [approve] [instructions]"
disable-model-invocation: true
---

# git:comment

Takes the findings of a review that already ran in this conversation and publishes them on the PR/MR, each one on its line. It does not review again: the findings come from the conversation. Typing `/git:comment` is the user's approval to publish them under the user's account.

## References

Read with Read:

- [../mr/references/forge.md](../mr/references/forge.md): the forge, the project, the PR/MR and the tool.
- [../review/references/comments.md](../review/references/comments.md): voice, shape, severity, anchor, summary and how to publish.

## Arguments

- `<link|PR/MR number>`: the PR/MR. Without it, use the PR/MR that the review in the conversation targeted. If there is none, use the open PR/MR of the current branch.
- `only <n,...>` or `skip <n,...>`: which findings to publish, by their order in the review. Without it, publish all of them.
- `approve`: approve after the review, only when no finding is `blocking`.
- Any other text is an instruction for the comments, for example "leave out the nits" or "softer on the second one".

## Steps

1. Find the findings in the conversation: the last `/code-review` report, or the last list of findings that the user saw. If there is none, say so and stop. Do not run a review.
2. Identify the PR/MR and read its top commit (`head.sha`, `diff_head_sha`), its whole diff and its open discussions, as the forge reference says. Read the diff from the forge, not from the local clone: the clone can be on another branch.
3. For each finding, anchor the line and rewrite the text as the comments reference says. Map the severity of the review to `blocking`, `suggestion` or `nit`. A finding the open discussions already raise is not published.
4. Publish one review with all the comments and the summary.
5. If the forge rejects a line, move that finding to the summary with `file:line` and publish the rest. Do not drop it.
6. If `approve` is in the arguments and no published finding is `blocking`, approve: `event: APPROVE` on GitHub, `method: approve` with the `diff_head_sha` read in step 2 on GitLab (or `gh pr review --approve`, `glab mr approve`).
7. Return the link of the PR/MR, a table with `file`, `line` and the claim of each comment, and what went to the summary or was left out.

If the review reported its findings with `ReportFindings`, the findings are not changed by publishing them: do not call `ReportFindings` again.
