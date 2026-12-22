import assert from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { rulePath } from './helpers.ts'

const HOOKS_DIR = path.join(import.meta.dirname, '..')
const rules = fs.readdirSync(path.join(HOOKS_DIR, 'rules'), { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.ts'))
  .map((file) => file.slice(0, -'.ts'.length))
type HookGroup = { hooks: { command: string }[] }

const hooks: Record<string, HookGroup[]> = JSON.parse(fs.readFileSync(path.join(HOOKS_DIR, 'hooks.json'), 'utf8')).hooks
const wired = Object.values(hooks)
  .flat()
  .flatMap((group) => group.hooks.map((hook) => hook.command))
  .map((command) => command.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/rules\/([\w/-]+)\.ts"/)?.[1] ?? command)

test('every rule sits in one domain folder', () => {
  assert.deepStrictEqual(rules.filter((rule) => rule.split(path.sep).length !== 2), [])
})

test('every rule name is unique across domains', () => {
  const names = rules.map((rule) => path.basename(rule))
  assert.deepStrictEqual(names.filter((name, index) => names.indexOf(name) !== index), [])
})

test('a rule name resolves to its file in a domain folder', () => {
  assert.strictEqual(rulePath('commit-body'), path.join(HOOKS_DIR, 'rules', 'commit', 'commit-body.ts'))
})

test('an unknown rule name fails with its name', () => {
  assert.throws(() => rulePath('no-such-rule'), /no-such-rule/)
})

test('every rule has a dedicated hook in hooks.json', () => {
  assert.deepStrictEqual(rules.filter((rule) => !wired.includes(rule)), [])
})

test('every hook in hooks.json points to a rule that exists', () => {
  assert.deepStrictEqual(wired.filter((rule) => !rules.includes(rule)), [])
})

test('each rule appears only once in hooks.json', () => {
  assert.strictEqual(new Set(wired).size, wired.length)
})

test('every rule has its own test', () => {
  const missing = rules.filter((rule) => !fs.existsSync(path.join(import.meta.dirname, `${rule}.test.ts`)))
  assert.deepStrictEqual(missing, [])
})

const PLUGIN_DIR = path.join(HOOKS_DIR, '..')
const SKILLS_DIR = path.join(PLUGIN_DIR, 'skills')
const ENTRY = ['ci', 'ci-cd', 'commit', 'daily', 'mr', 'review', 'split', 'sync', 'undo']
const DESCRIPTION_LIMIT = 300
const skills = fs.readdirSync(SKILLS_DIR).sort()
const skillText = (skill: string) => fs.readFileSync(path.join(SKILLS_DIR, skill, 'SKILL.md'), 'utf8')
const references = skills.flatMap((skill) => {
  const dir = path.join(SKILLS_DIR, skill, 'references')
  return fs.existsSync(dir) ? fs.readdirSync(dir).map((file) => ({ skill, file, text: fs.readFileSync(path.join(dir, file), 'utf8') })) : []
})

test('only the entry skills are visible to Claude', () => {
  const visible = skills.filter((skill) => !/^disable-model-invocation: true$/m.test(skillText(skill)))
  assert.deepStrictEqual(visible, ENTRY)
})

test('the skills that merge, tag, authorize main or comment as the user are user-only', () => {
  const hidden = skills.filter((skill) => /^disable-model-invocation: true$/m.test(skillText(skill)))
  assert.deepStrictEqual(hidden, ['comment', 'main', 'publish', 'release'])
})

test('no skill uses user-invocable: false without disable-model-invocation: true', () => {
  const wrong = skills.filter((skill) => /^user-invocable: false$/m.test(skillText(skill)) && !/^disable-model-invocation: true$/m.test(skillText(skill)))
  assert.deepStrictEqual(wrong, [])
})

test('every description has 300 characters or fewer', () => {
  for (const skill of skills) {
    const description = skillText(skill).match(/^description: (.*)$/m)?.[1] ?? ''
    assert.ok(description.length <= DESCRIPTION_LIMIT, `${skill}: ${description.length}`)
  }
})

test('every reference is linked from a SKILL.md and links no other reference', () => {
  const skillFiles = skills.map(skillText).join('\n')
  for (const reference of references) {
    assert.ok(skillFiles.includes(`references/${reference.file}`), `${reference.skill}/${reference.file} is not linked`)
    assert.doesNotMatch(reference.text, /\]\([^)]*references\/[\w-]+\.md/, `${reference.skill}/${reference.file} links a reference`)
  }
})

test('a reference with more than 100 lines starts with a table of contents', () => {
  for (const reference of references.filter((item) => item.text.split('\n').length > 100)) {
    assert.match(reference.text.slice(0, 600), /^## Contents$/m, `${reference.skill}/${reference.file}`)
  }
})

test('the review of the design uses the read-only auditors of the plugin code', () => {
  assert.match(skillText('review'), /`code:backend:auditor`.*`code:frontend:auditor`/)
  for (const skill of skills) assert.doesNotMatch(skillText(skill), /craft:craft\b/, skill)
})

test('no file names the git:forge skill, which is now a reference', () => {
  const files = [
    ...skills.map(skillText),
    ...references.map((reference) => reference.text),
    ...rules.map((rule) => fs.readFileSync(path.join(HOOKS_DIR, 'rules', `${rule}.ts`), 'utf8')),
    fs.readFileSync(path.join(HOOKS_DIR, 'lib.ts'), 'utf8'),
    fs.readFileSync(path.join(PLUGIN_DIR, 'README.md'), 'utf8'),
    fs.readFileSync(path.join(PLUGIN_DIR, 'USAGE.md'), 'utf8'),
  ]
  for (const text of files) assert.doesNotMatch(text, /git:forge\b/)
})
