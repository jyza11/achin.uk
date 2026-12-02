/// Runs inside PocketBase's JS VM (not Node) — excluded from ESLint.
/// Loaded from works_images.pb.js handlers via require() — PocketBase runs each handler in
/// an isolated VM, so shared code must live in a module like this one.
///
/// Media pipeline for `works` (AGENTS.md › Art direction / CMS design):
///   - the file the editor uploads is kept UNTOUCHED in `original` (protected field:
///     served only with a file token, never on a plain URL)
///   - `image` (the public field) becomes a copy resized to fit 2400×2400 — long edge
///     2400 px, aspect kept, never cropped, never upscaled; re-encoding drops EXIF
///     (phone photos carry the studio's GPS)
/// `image_processed` is hidden/server-owned and identifies the exact saved derivative.
/// Filenames supplied by an editor are never evidence that processing has happened.
/// The download hook also refuses images without this proof, including the interval
/// between the initial upload save and the derivative save.
/// If processing fails, markFailed moves the source to protected original, clears image
/// and its proof, and returns the work to draft without throwing from the success hook.
/// Storage must be the local disk (default) — files are read from $app.dataDir().

const WEB_MARKER = '_web';
const WEB_BOX = '2400x2400f'; // f = fit inside the box, no crop; smaller images are not upscaled

function isProcessed(record) {
	const image = record.getString('image');
	return image !== '' && record.getString('image_processed') === image;
}

function processWorkImage(app, record) {
	const image = record.getString('image');
	if (!image || isProcessed(record)) return false;

	const base = record.baseFilesPath(); // "<collectionId>/<recordId>"
	const dir = app.dataDir() + '/storage/' + base;
	const stem = image.replace(/\.[^.]+$/, '');
	const webName = stem + WEB_MARKER + '.jpg';

	// 1) derivative via PocketBase's own thumb generator, written next to the source
	const fs = app.newFilesystem();
	try {
		fs.createThumb(base + '/' + image, base + '/' + webName, WEB_BOX);
	} finally {
		fs.close();
	}

	// 2) read both into memory, then let PocketBase re-attach them as proper field values
	//    (it renames with a random suffix, deletes the old `image` file, and validates)
	const originalBytes = $os.readFile(dir + '/' + image);
	const webBytes = $os.readFile(dir + '/' + webName);
	$os.remove(dir + '/' + webName); // temp file; the saved copy gets its own name

	const fresh = app.findRecordById('works', record.id);
	// Do not replace a newer upload that arrived while this one was being processed.
	if (fresh.getString('image') !== image) return false;
	const webFile = $filesystem.fileFromBytes(webBytes, webName);
	fresh.set('original', $filesystem.fileFromBytes(originalBytes, image));
	fresh.set('image', webFile);
	fresh.set('image_processed', webFile.name);
	app.save(fresh);
	return true;
}

// File-field persistence still runs with saveNoValidate. Validation is intentionally skipped
// only for this quarantine save: image is required for ordinary creates/edits, but a failed
// upload must leave it empty. Empty images immediately stop the recursive success hook.
function markFailed(app, record, err) {
	try {
		const fresh = app.findRecordById('works', record.id);
		const image = fresh.getString('image');
		if (!image || isProcessed(fresh) || image !== record.getString('image')) return;
		const path = app.dataDir() + '/storage/' + fresh.baseFilesPath() + '/' + image;
		fresh.set('original', $filesystem.fileFromBytes($os.readFile(path), image));
		fresh.set('image', '');
		fresh.set('image_processed', '');
		fresh.set('status', 'draft');
		app.saveNoValidate(fresh);
		console.log(
			'[works_images] FAILED ' + record.id + ' — raw image quarantined in original: ' + String(err)
		);
	} catch (quarantineError) {
		// Fail closed at download even if disk/database errors prevent the quarantine save.
		console.log(
			'[works_images] FAILED ' +
				record.id +
				' — quarantine failed; image download blocked: ' +
				String(err) +
				'; quarantine error: ' +
				String(quarantineError)
		);
	}
}

function guardPublicImageDownload(e) {
	if (e.record && e.fileField && e.fileField.name === 'image' && !isProcessed(e.record)) {
		throw new NotFoundError();
	}
	e.next();
}

function rejectHeic(e) {
	let files = [];
	try {
		files = e.findUploadedFiles('image') || []; // throws / empty on non-multipart requests
	} catch (_) {
		return;
	}
	for (const f of files) {
		if (/\.(heic|heif)$/i.test(f.name)) {
			throw new BadRequestError(
				'HEIC is not supported — please export the photo as JPEG (iPhone: Settings › Camera › Formats › Most Compatible).'
			);
		}
	}
}

module.exports = { processWorkImage, markFailed, rejectHeic, guardPublicImageDownload };
