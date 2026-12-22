import { test } from 'node:test'
import { allowed, BODY, denied, otherRepo, sandbox, TRAILERS } from '../helpers.ts'

const RULE = 'protected-branch-commit'
const MAIN_PROMPT = '<command-name>/git:commit</command-name>\n<command-args>/git:main</command-args>'

test('outside main, it passes without trailers', () => {
  allowed(sandbox().commit(RULE, `fix: patch\n\n${BODY}`))
})

test('on main, it denies without /git:main in the user prompt', () => {
  const { commit, run } = sandbox('main')
  denied(commit(RULE, `fix: patch\n\n${BODY}\n\n${TRAILERS}`), /git:main/)
  denied(run(RULE, 'git commit --amend --no-edit'), /git:main/)
})

test('on main with /git:main, it requires the trailers', () => {
  const { commit, prompt } = sandbox('main')
  prompt(MAIN_PROMPT)
  denied(commit(RULE, `fix: patch\n\n${BODY}`), /Main-Justification/)
  allowed(commit(RULE, `fix: patch\n\n${BODY}\n\n${TRAILERS}`))
})

const REMINDER = { type: 'text', text: '<system-reminder>\nLinked sessions now.\n</system-reminder>' }
const humanPrompt = (text: string) => ({
  type: 'user',
  origin: { kind: 'human' },
  message: { role: 'user', content: [REMINDER, { type: 'text', text }] },
})
const skillExpansion = {
  type: 'user',
  isMeta: true,
  message: { role: 'user', content: [{ type: 'text', text: 'Base directory for this skill. Modifier: /git:main' }] },
}

test('reads /git:main from a human prompt stored as text blocks (desktop app)', () => {
  const { commit, transcript } = sandbox('main')
  transcript([humanPrompt('approved, commit the items with /git:main'), skillExpansion])
  allowed(commit(RULE, `fix: patch\n\n${BODY}\n\n${TRAILERS}`))
})

test('a later human prompt in text blocks without /git:main denies', () => {
  const { commit, transcript } = sandbox('main')
  transcript([humanPrompt('commit with /git:main'), humanPrompt('fix the plugin'), skillExpansion])
  denied(commit(RULE, `fix: patch\n\n${BODY}\n\n${TRAILERS}`), /git:main/)
})

test('/git:main only inside a system reminder or a quote does not allow', () => {
  const { commit, transcript } = sandbox('main')
  const reminder = { type: 'text', text: '<system-reminder>\nUse /git:main\n</system-reminder>' }
  transcript([
    { type: 'user', origin: { kind: 'human' }, message: { role: 'user', content: [reminder, { type: 'text', text: 'ok' }] } },
  ])
  denied(commit(RULE, `fix: patch\n\n${BODY}\n\n${TRAILERS}`), /git:main/)
  transcript([humanPrompt('> the hook needs /git:main in your prompt\n\nwhy?')])
  denied(commit(RULE, `fix: patch\n\n${BODY}\n\n${TRAILERS}`), /git:main/)
})

test('checks the branch of the repo from cd or git -C, not the session branch', () => {
  const { run } = sandbox('main')
  const repo = otherRepo('feat/x')
  allowed(run(RULE, `cd ${repo} && git commit -F - <<'EOF'\nfix: patch\n\n${BODY}\nEOF`))
  allowed(run(RULE, `git -C ${repo} commit -F - <<'EOF'\nfix: patch\n\n${BODY}\nEOF`))
})

test('a cd to another repo on main does not escape the rule', () => {
  const { run } = sandbox('feat/x')
  const repo = otherRepo('main')
  denied(run(RULE, `cd ${repo} && git commit -F - <<'EOF'\nfix: patch\n\n${BODY}\nEOF`), /git:main/)
  denied(run(RULE, `git -C "${repo}" commit -F - <<'EOF'\nfix: patch\n\n${BODY}\nEOF`), /git:main/)
})
