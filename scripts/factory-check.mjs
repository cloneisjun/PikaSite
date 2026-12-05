import { spawn, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs'
import { resolve, relative, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')
process.chdir(root)
const requestPath = resolve(root, process.argv[2] ?? 'factory/requests/005-user-story-reliability.md')
if (!requestPath.startsWith(resolve(root, 'factory/requests') + sep) || !existsSync(requestPath)) {
  console.error('Provide an existing request under factory/requests/.')
  process.exit(2)
}
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', cwd: root }).trim()
const hash = value => createHash('sha256').update(value).digest('hex')
const stamp = new Date().toISOString().replaceAll(':', '-')
const directory = resolve(root, 'factory/runs', `${stamp}-${git('rev-parse', '--short', 'HEAD')}`)
mkdirSync(directory, { recursive: true })
const untracked = git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)
const report = {
  request: relative(root, requestPath), requestSha256: hash(readFileSync(requestPath)),
  branch: git('branch', '--show-current'), commit: git('rev-parse', 'HEAD'),
  dirty: git('status', '--porcelain'),
  trackedDiffSha256: hash(execFileSync('git', ['diff', 'HEAD', '--binary'], { cwd: root })),
  untracked: untracked.map(path => ({ path, sha256: hash(readFileSync(path)) })),
  startedAt: new Date().toISOString(), status: 'running', steps: [],
  scope: 'Lint, unit and local agent suites, production build, development-server startup, agent, map-first, conversation, inquiry, ocean, Round 6 and Round 7 acceptance suites; no automatic code generation, merge or deployment in this command.',
}
const save = () => writeFileSync(resolve(directory, 'result.json'), JSON.stringify(report, null, 2) + '\n')
save()
const commands = [
  ['diff', 'git', ['diff', '--check']],
  ['lint', 'npm', ['run', 'lint']],
  ['unit', 'npm', ['test']],
  ['agent', 'npm', ['run', 'test:agent']],
  ['build', 'npm', ['run', 'build']],
  ['browser', 'npm', ['run', 'test:e2e', '--', 'tests/dev-server.spec.ts', 'tests/agent.spec.ts', 'tests/agent-research.spec.ts', 'tests/map-first.spec.ts', 'tests/conversation.spec.ts', 'tests/inquiry-workflow.spec.ts', 'tests/ocean.spec.ts', 'tests/round6.spec.ts', 'tests/round7.spec.ts']],
]
for (const [name, command, args] of commands) {
  const step = { name, command: [command, ...args], startedAt: new Date().toISOString(), status: 'running', log: `${name}.log` }
  report.steps.push(step); save()
  console.log(`\n[factory] ${name}`)
  const logPath = resolve(directory, step.log)
  writeFileSync(logPath, '')
  const exitCode = await new Promise(resolveExit => {
    // Use the owned Playwright preview, never an unrelated external server.
    const env = { ...process.env }
    delete env.PLAYWRIGHT_BASE_URL
    const child = spawn(command, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'], shell: false })
    for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => {
      appendFileSync(logPath, bytes); process.stdout.write(bytes)
    })
    child.on('error', error => { appendFileSync(logPath, error.message + '\n'); resolveExit(1) })
    child.on('close', code => resolveExit(code ?? 1))
  })
  step.exitCode = exitCode; step.finishedAt = new Date().toISOString(); step.status = exitCode === 0 ? 'passed' : 'failed'
  save()
  if (exitCode !== 0) { report.status = 'failed'; break }
}
if (report.status === 'running') report.status = 'passed'
report.finishedAt = new Date().toISOString()
save()
writeFileSync(resolve(root, 'factory/runs/latest.json'), JSON.stringify({ report: relative(root, resolve(directory, 'result.json')), status: report.status }, null, 2) + '\n')
console.log(`\n[factory] ${report.status}: ${relative(root, resolve(directory, 'result.json'))}`)
process.exitCode = report.status === 'passed' ? 0 : 1
