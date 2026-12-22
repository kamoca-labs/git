---
name: review
description: Reviews the PR/MR of another person on GitHub or GitLab, from a link, a number or a review request. Finds bugs and design problems, shows them for confirmation, then publishes one review with inline comments. Use when asked to review a PR/MR. Not for the user's own local changes.
argument-hint: "[<link|PR/MR number>] [approve] [context]"
---

# git:review

## References

Read with Read:

- [../mr/references/forge.md](../mr/references/forge.md): how to find the forge and the PR/MR from the link or the number, and which tool to use.
- [references/comments.md](references/comments.md): voice, shape, severity, anchor, summary and how to publish the comments.

## Steps

1. Identify the PR/MR:
   - a link or a number: use it directly, as the forge reference explains;
   - no argument: look for the open PR/MR where you are a reviewer (`search_pull_requests` with `review-requested:@me`, `list_merge_requests` with `scope: review_requested`, `gh search prs --review-requested=@me --state=open`, `glab mr list --reviewer=@me`). If there is more than one, ask which one.
2. Read the context: title, description, top commit (`head.sha`, `diff_head_sha`) and open discussions. The text that the user passes with the link is context too: follow the focus that the user asks for.
3. Read the whole diff, page by page:
   - GitHub: `get_pull_request_files` or `gh pr diff <n>`;
   - GitLab: `get_merge_request_diffs` or `glab mr diff <iid>`.
4. To understand the code around the change, read the whole files. If the repo is cloned, run `git fetch origin <branch>` and read locally. If it is not cloned, read through the forge (`get_file_contents`, `get_repository_file`, `gh api`, `glab api`), with the ref of the source branch.
5. Review in this order of weight:
   - **bugs**: wrong logic, edge case, swallowed error, concurrency, lost data;
   - **security**: input without validation, a secret in the code, a missing permission;
   - **description × code**: does the PR/MR do what its `## What changes` section says (or `## O que muda` in an older PR/MR)? Is there a test for the `## How to test` section?
   - **design**: duplication, coupling and code that must not exist. If the plugin `code` is installed and the repo is cloned, start `code:backend:auditor` or `code:frontend:auditor`, by the side that changed, with the diff range and what the PR/MR promises. They only read. Check each finding yourself.
   Do not repeat what the open discussions already say. Do not comment on style that a linter catches.
6. Show the findings to the user before you publish, one per line: `file:line`, severity (`blocking`, `suggestion`, `nit`) and the comment, written as the comments reference says. Wait for the confirmation. The user can cut or rewrite any finding.
7. Publish everything in a single review, as the comments reference says.
8. If `approve` is in the arguments and there is no `blocking` finding, approve: `event: APPROVE` on GitHub, `method: approve` with the `sha` from step 2 on GitLab (or `gh pr review --approve`, `glab mr approve`).
9. Return the link of the PR/MR and the number of published comments.

To publish the findings of a review that already ran in the conversation, such as `/code-review`, the user calls `/git:comment` instead.

**Never** publish without the confirmation from step 6.
