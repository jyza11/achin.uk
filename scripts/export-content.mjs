// Exports published content from PocketBase into a committed snapshot the static site can
// build from with no backend (AGENTS.md › Deployment). Anonymous reads only — `works` and
// `content_blocks` are both publicly readable for published rows.
//
//   node scripts/export-content.mjs
//
// Reads PUBLIC_PB_URL from the environment, else from .env, else http://127.0.0.1:8090.
// Writes src/lib/content/{works.json,blocks.json,meta.json,images/<id>.jpg}. Re-running with
// no content change downloads nothing and leaves meta.json (and therefore git) untouched.
// A failed export keeps the previous snapshot and warns; REQUIRE_CMS_BUILD=1 makes it fatal.
//
// Safety: an empty works/blocks result is refused when the snapshot on disk is not empty
// (pass --allow-empty to really clear it); images under 4 KB are refused (not a painting,
// and Vite would inline them). Stage the complete snapshot before swapping directories;
// failed reads, downloads or validation never partly overwrite the previous snapshot.
import {
	readFileSync,
	writeFileSync,
	existsSync,
	readdirSync,
	mkdirSync,
	mkdtempSync,
	cpSync,
	rmSync,
	statSync,
	renameSync,
	unlinkSync
} from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import PocketBase from 'pocketbase';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = resolve(root, 'src/lib/content');
const imagesDir = resolve(contentDir, 'images');
const worksPath = resolve(contentDir, 'works.json');
const blocksPath = resolve(contentDir, 'blocks.json');
const metaPath = resolve(contentDir, 'meta.json');

function readEnvFile() {
	const envPath = resolve(root, '.env');
	if (!existsSync(envPath)) return {};
	return Object.fromEntries(
		readFileSync(envPath, 'utf8')
			.split('\n')
			.filter((l) => l.includes('=') && !l.trim().startsWith('#'))
			.map((l) => {
				const i = l.indexOf('=');
				return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
			})
	);
}

const PB_URL = process.env.PUBLIC_PB_URL ?? readEnvFile().PUBLIC_PB_URL ?? 'http://127.0.0.1:8090';

const MIN_IMAGE_BYTES = 4096; // Vite's default assetsInlineLimit — smaller files get base64-inlined
const EXPORT_TIMEOUT_MS = 10_000;

function writeAtomic(path, data) {
	const tmp = `${path}.tmp`;
	try {
		writeFileSync(tmp, data);
		renameSync(tmp, path);
	} finally {
		if (existsSync(tmp)) unlinkSync(tmp);
	}
}

function fail(message) {
	throw new Error(message);
}

function readJsonIfExists(path) {
	if (!existsSync(path)) return null;
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch {
		return null;
	}
}

async function main() {
	const pb = new PocketBase(PB_URL);
	pb.autoCancellation(false);

	const records = await pb.collection('works').getFullList({
		filter: 'status = "published"',
		sort: 'collection,-sort,-created',
		signal: AbortSignal.timeout(EXPORT_TIMEOUT_MS)
	});
	const blockRecords = await pb.collection('content_blocks').getFullList({
		signal: AbortSignal.timeout(EXPORT_TIMEOUT_MS)
	});

	// Fixed key order per row — keeps `git diff` on works.json readable.
	const newWorks = records.map((r) => ({
		id: r.id,
		collection: r.collection,
		sort: r.sort,
		title_zh: r.title_zh ?? '',
		title_en: r.title_en ?? '',
		description_zh: r.description_zh ?? '',
		description_en: r.description_en ?? '',
		year: r.year ? r.year : null,
		medium: r.medium ?? '',
		size: r.size ?? '',
		sold: Boolean(r.sold),
		image: `${r.id}.jpg`,
		source_image: r.image ?? '',
		collectionId: r.collectionId
	}));

	const oldWorks = readJsonIfExists(worksPath) ?? [];
	const oldBlocks = readJsonIfExists(blocksPath) ?? {};
	const allowEmpty = process.argv.includes('--allow-empty');
	if (!allowEmpty && newWorks.length === 0 && oldWorks.length > 0) {
		fail(
			`PocketBase at ${PB_URL} returned 0 published works but the snapshot has ${oldWorks.length}. ` +
				'Refusing to wipe it (wrong URL, or content unpublished?). Pass --allow-empty to really clear it.'
		);
	}
	if (!allowEmpty && blockRecords.length === 0 && Object.keys(oldBlocks).length > 0) {
		fail(
			`PocketBase at ${PB_URL} returned 0 content blocks but the snapshot has ${Object.keys(oldBlocks).length}. ` +
				'Refusing to wipe them. Pass --allow-empty to really clear them.'
		);
	}
	const oldSourceById = new Map(oldWorks.map((w) => [w.id, w.source_image]));

	// collectionId is only needed to build the download URL above — drop it from the
	// committed snapshot so the row shape matches the spec exactly.
	const worksForFile = newWorks.map((entry) => {
		const rest = { ...entry };
		delete rest.collectionId;
		return rest;
	});

	const newBlocks = Object.fromEntries(
		blockRecords
			.map((r) => [r.slug, { zh: r.text_zh ?? '', en: r.text_en ?? '' }])
			.sort(([a], [b]) => a.localeCompare(b))
	);

	const newWorksStr = JSON.stringify(worksForFile, null, 2) + '\n';
	const newBlocksStr = JSON.stringify(newBlocks, null, 2) + '\n';
	const oldWorksStr = existsSync(worksPath) ? readFileSync(worksPath, 'utf8') : null;
	const oldBlocksStr = existsSync(blocksPath) ? readFileSync(blocksPath, 'utf8') : null;

	// Sibling directories guarantee same-filesystem renames. Only this invocation's staging
	// directory is ever removed; the previous snapshot is restored if publication fails.
	const stagingRoot = mkdtempSync(resolve(root, 'src/lib/.content-export-'));
	const next = resolve(stagingRoot, 'next');
	const previous = resolve(stagingRoot, 'previous');
	let keepStaging = false;
	try {
		if (existsSync(contentDir)) cpSync(contentDir, next, { recursive: true });
		const nextImages = resolve(next, 'images');
		mkdirSync(nextImages, { recursive: true });
		for (const file of readdirSync(nextImages)) {
			if (file.endsWith('.tmp')) unlinkSync(resolve(nextImages, file));
		}

		let downloaded = 0;
		for (const entry of newWorks) {
			const dest = resolve(nextImages, entry.image);
			const needsDownload = !existsSync(dest) || oldSourceById.get(entry.id) !== entry.source_image;
			if (!needsDownload) {
				if (statSync(dest).size < MIN_IMAGE_BYTES)
					fail(`cached image for work ${entry.id} is under 4 KB`);
				continue;
			}

			const url = `${PB_URL}/api/files/${entry.collectionId}/${entry.id}/${entry.source_image}`;
			const res = await fetch(url, { signal: AbortSignal.timeout(EXPORT_TIMEOUT_MS) });
			if (!res.ok) {
				fail(`image fetch for work ${entry.id} returned HTTP ${res.status} (${url})`);
			}
			const type = res.headers.get('content-type') ?? '';
			if (!type.startsWith('image/')) {
				fail(
					`image fetch for work ${entry.id} returned ${type || 'no content-type'}, not an image`
				);
			}
			const buf = Buffer.from(await res.arrayBuffer());
			if (buf.length < MIN_IMAGE_BYTES) {
				fail(
					`image for work ${entry.id} is only ${buf.length} bytes — refusing (a web copy of a painting ` +
						'is never this small, and Vite would inline it into the HTML)'
				);
			}
			writeAtomic(dest, buf);
			downloaded += 1;
		}

		const currentIds = new Set(newWorks.map((w) => w.id));
		const toRemove = readdirSync(nextImages).filter(
			(file) => file.endsWith('.jpg') && !currentIds.has(file.slice(0, -'.jpg'.length))
		);
		const removed = toRemove.length;
		const kept = newWorks.length - downloaded;
		const changed =
			newWorksStr !== oldWorksStr || newBlocksStr !== oldBlocksStr || downloaded > 0 || removed > 0;

		if (changed) {
			writeAtomic(resolve(next, 'works.json'), newWorksStr);
			writeAtomic(resolve(next, 'blocks.json'), newBlocksStr);
			writeAtomic(
				resolve(next, 'meta.json'),
				JSON.stringify(
					{
						exported_at: new Date().toISOString(),
						source: PB_URL,
						works: worksForFile.length,
						blocks: Object.keys(newBlocks).length
					},
					null,
					2
				) + '\n'
			);
			for (const file of toRemove) unlinkSync(resolve(nextImages, file));

			const hadSnapshot = existsSync(contentDir);
			if (hadSnapshot) renameSync(contentDir, previous);
			try {
				renameSync(next, contentDir);
			} catch (err) {
				if (hadSnapshot) {
					try {
						renameSync(previous, contentDir);
					} catch {
						keepStaging = true;
						fail(`could not restore the previous snapshot; it is preserved at ${previous}`);
					}
				}
				throw err;
			}
		}
		console.log(
			`export-content: ${worksForFile.length} works, ${Object.keys(newBlocks).length} blocks, ` +
				`images downloaded ${downloaded} / kept ${kept} / removed ${removed}, changed: ${changed ? 'yes' : 'no'}`
		);
	} finally {
		if (!keepStaging) rmSync(stagingRoot, { recursive: true, force: true });
	}
}

main().catch((err) => {
	console.error(`export-content: export from ${PB_URL} failed: ${err.message ?? err}`);
	if (process.env.REQUIRE_CMS_BUILD === '1') {
		console.error('export-content: REQUIRE_CMS_BUILD=1 requires a successful CMS export.');
		process.exitCode = 1;
		return;
	}
	// Never permit an unavailable/corrupt fallback to turn a failed export into a blank build.
	const works = readJsonIfExists(worksPath);
	const blocks = readJsonIfExists(blocksPath);
	const meta = readJsonIfExists(metaPath);
	const usable =
		Array.isArray(works) &&
		works.length > 0 &&
		blocks &&
		Object.keys(blocks).length > 0 &&
		meta?.exported_at &&
		works.every((work) => {
			const image = resolve(imagesDir, work.image);
			return existsSync(image) && statSync(image).size >= MIN_IMAGE_BYTES;
		});
	if (!usable) {
		console.error('export-content: no complete, non-empty snapshot is available for fallback.');
		process.exitCode = 1;
		return;
	}
	console.warn(
		`export-content: WARNING — using the existing snapshot exported ${meta.exported_at}. ` +
			'Set REQUIRE_CMS_BUILD=1 to forbid stale-snapshot builds.'
	);
});
