import { test } from 'node:test'
import { allowed, denied, sandbox } from '../helpers.ts'

const MESSAGE = 'docs: record a note\n\nWhy: the note was missing.\nWhat: adds the note to the catalog.'

test('a repository that opted in accepts a commit and a push on main', () => {
  const { git, commit, run } = sandbox('main')
  git('config', 'kamoca.directMain', 'true')
  allowed(commit('protected-branch-commit', MESSAGE))
  allowed(run('protected-branch-push','git push origin main'))
})

test('a repository that did not opt in still denies main', () => {
  const { commit, run } = sandbox('main')
  denied(commit('protected-branch-commit', MESSAGE), /protected-branch-commit/)
  denied(run('protected-branch-push','git push origin main'), /protected-branch-push/)
})
