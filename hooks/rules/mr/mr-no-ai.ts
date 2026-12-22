import { bodyFile, deny, heredocBodies, mergeRequest, readInput, withoutHeredoc } from '../../lib.ts'

const WRITES_MR = /\b(gh\s+pr\s+(create|edit|comment|review)|glab\s+mr\s+(create|update|note))\b/
const AI_MENTION = /co-authored-by|generated (with|by)|🤖|\b(claude|anthropic|openai|chatgpt|gpt-?\d|copilot|gemini|codex|deepseek)/i
const INLINE_CODE = /`[^`\n]*`/g
const PATH = String.raw`(?:"[^"\n]*"|'[^'\n]*'|[^\s;&|]+)`
const FOLDER_OR_FILE_READ = new RegExp(String.raw`(?:(?:^|&&|\|\||[;\n])\s*cd\s+|\bgit\s+-C\s+|\s(?:--body-file|-F)(?:=|\s+))${PATH}`, 'g')

const input = readInput()
const command = input.tool_input.command || ''

function writtenText(): string {
  const flags = withoutHeredoc(command)
  if (WRITES_MR.test(flags)) return [flags.replace(FOLDER_OR_FILE_READ, ' '), ...heredocBodies(command), bodyFile(input) ?? ''].join('\n')
  const request = mergeRequest(input)
  return request ? `${request.title ?? ''}\n${request.description ?? ''}` : ''
}

if (AI_MENTION.test(writtenText().replace(INLINE_CODE, ''))) {
  deny('mr-no-ai', 'PR/MR text must not mention AI. Remove from the title and the description: Co-Authored-By, "Generated with", the robot emoji, session links and AI names (Claude, ChatGPT, Copilot...). A file or path in backticks can stay.')
}
