// Runs the site together with the local CMS (PocketBase), so one command starts both.
// `npm run dev` and `npm run preview:cms` call it; every argument goes on to Vite
// (`npm run dev -- --port 5174`, `node scripts/with-cms.mjs preview`).
//
// - A PocketBase already answering at PB_ADDR is reused and left running on exit. One started
//   here stops together with the site: Ctrl+C, a signal, or the launching process going away.
// - In a git worktree with no binary of its own, the main checkout's `pocketbase/` folder is used:
//   binary, data, migrations and hooks. There is one local CMS, and a branch never changes its
//   database by accident.
// - The site gets PUBLIC_PB_URL pointing at that PocketBase, whatever `.env` says.
// - NETLIFY_BUILD_HOOK is not passed on: a local edit must never trigger a Netlify build.
// - Overrides: PB_ADDR (default 127.0.0.1:8090), PB_BIN, PB_DATA.
// Node built-ins only, no dependencies.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const addr = process.env.PB_ADDR ?? '127.0.0.1:8090';
const pbUrl = `http://${addr}`;
const say = (line) => console.log(`[cms] ${line}`);

let cms = null; // the PocketBase started here, if any
let site = null;
let stopping = null;

/** `pocketbase/` of this checkout, or of the main checkout when this worktree has no binary. */
function pocketbaseHome() {
	const own = join(root, 'pocketbase');
	if (existsSync(join(own, 'pocketbase'))) return own;
	try {
		const common = execFileSync('git', ['rev-parse', '--git-common-dir'], {
			cwd: root,
			encoding: 'utf8'
		}).trim();
		const main = join(dirname(resolve(root, common)), 'pocketbase');
		if (existsSync(join(main, 'pocketbase'))) return main;
	} catch {
		// Not a git checkout: keep our own folder; the missing-binary message explains.
	}
	return own;
}

async function healthy() {
	try {
		return (await fetch(`${pbUrl}/api/health`, { signal: AbortSignal.timeout(500) })).ok;
	} catch {
		return false;
	}
}

const running = (child) => child !== null && child.exitCode === null && child.signalCode === null;

/** SIGTERM, then SIGKILL after 5 s; resolves once the child is gone. */
function end(child) {
	if (!running(child)) return Promise.resolve();
	return new Promise((done) => {
		const force = setTimeout(() => child.kill('SIGKILL'), 5000);
		child.once('exit', () => {
			clearTimeout(force);
			done();
		});
		child.kill('SIGTERM');
	});
}

/** Stops whatever this script started, then exits. Every caller shares the one shutdown. */
function stop(code) {
	stopping ??= (async () => {
		const owned = running(cms);
		await Promise.all([end(site), end(cms)]);
		if (owned) say('PocketBase stopped');
		process.exit(code);
	})();
	return stopping;
}

process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));
process.on('SIGHUP', () => stop(129));

// `npm run` starts this script through `sh -c`. A tool that stops only the npm process reaches
// neither sh nor this script (seen 2026-11-19: PocketBase and Vite kept running on their own).
// So watch whoever launched us (npm, else our parent) and stop as soon as it is gone.
function launcherPid() {
	if (!process.env.npm_lifecycle_event) return process.ppid;
	try {
		const out = execFileSync('ps', ['-o', 'ppid=', '-p', String(process.ppid)], {
			encoding: 'utf8'
		});
		return Number(out.trim()) || process.ppid;
	} catch {
		return process.ppid;
	}
}
function alive(pid) {
	try {
		process.kill(pid, 0); // signal 0 = existence check only
		return true;
	} catch (err) {
		return err.code === 'EPERM'; // exists, owned by someone else
	}
}
const launcher = launcherPid();
setInterval(() => {
	if (!alive(launcher)) stop(1);
}, 1000).unref();

/** Starts PocketBase and waits until it answers. False when it could not start. */
async function startCms() {
	const home = pocketbaseHome();
	const bin = process.env.PB_BIN ?? join(home, 'pocketbase');
	const data = process.env.PB_DATA ?? join(home, 'pb_data');
	if (!existsSync(bin)) {
		say(`no PocketBase binary at ${bin}`);
		say(
			'get it as AGENTS.md › Commands says, or set PB_BIN. `npm run dev:site` runs the site alone.'
		);
		return false;
	}
	const env = { ...process.env };
	if (env.NETLIFY_BUILD_HOOK) {
		delete env.NETLIFY_BUILD_HOOK;
		say('NETLIFY_BUILD_HOOK ignored: local edits never trigger a Netlify build');
	}
	say(`starting ${bin}`);
	say(`data: ${data}`);
	cms = spawn(
		bin,
		[
			'serve',
			`--http=${addr}`,
			`--dir=${data}`,
			`--migrationsDir=${join(home, 'pb_migrations')}`,
			`--hooksDir=${join(home, 'pb_hooks')}`
		],
		{ cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] }
	);
	for (const stream of [cms.stdout, cms.stderr]) createInterface({ input: stream }).on('line', say);
	cms.on('exit', (code, signal) => {
		if (stopping) return;
		say(`PocketBase exited (${signal ?? `exit code ${code}`}), so the site stops too`);
		stop(1);
	});
	const deadline = Date.now() + 15_000;
	while (!(await healthy())) {
		if (!running(cms)) return false; // its own output above says why
		if (Date.now() > deadline) {
			say(`PocketBase did not answer at ${pbUrl} within 15 s`);
			return false;
		}
		await new Promise((wait) => setTimeout(wait, 250));
	}
	say(`ready at ${pbUrl} · dashboard ${pbUrl}/_/`);
	return true;
}

if (await healthy()) {
	say(`using the PocketBase already running at ${pbUrl} (left running on exit)`);
} else if (!(await startCms())) {
	await stop(1);
}

say(`site uses PUBLIC_PB_URL=${pbUrl}`);
site = spawn(
	process.execPath,
	[join(root, 'node_modules', 'vite', 'bin', 'vite.js'), ...process.argv.slice(2)],
	{ cwd: root, stdio: 'inherit', env: { ...process.env, PUBLIC_PB_URL: pbUrl } }
);
site.on('exit', (code, signal) => stop(code ?? (signal ? 1 : 0)));
