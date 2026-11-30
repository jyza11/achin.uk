// Runs inside PocketBase's JS VM, not Node. Only non-secret settings are saved for down.
migrate(
	(app) => {
		const works = app.findCollectionByNameOrId('works');
		const users = app.findCollectionByNameOrId('users');
		const original = works.fields.getByName('original');
		const image = works.fields.getByName('image');
		const settings = app.settings();
		const before = {
			originalHidden: original.hidden,
			originalProtected: original.protected,
			imageMimeTypes: image.mimeTypes,
			viewRule: works.viewRule,
			createRule: works.createRule,
			updateRule: works.updateRule,
			usersUpdateRule: users.updateRule,
			rateLimits: {
				enabled: settings.rateLimits.enabled,
				excludedIPs: settings.rateLimits.excludedIPs,
				rules: settings.rateLimits.rules.map((rule) => ({
					label: rule.label,
					audience: rule.audience,
					duration: rule.duration,
					maxRequests: rule.maxRequests
				}))
			},
			trustedProxy: {
				headers: settings.trustedProxy.headers,
				useLeftmostIP: settings.trustedProxy.useLeftmostIP
			},
			batchEnabled: settings.batch.enabled
		};
		app
			.db()
			.newQuery('INSERT INTO _params (id, value) VALUES ({:id}, {:value})')
			.bind({ id: 'phase1_protect_before', value: JSON.stringify(before) })
			.execute();

		original.hidden = true;
		original.protected = true;
		image.mimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
		works.fields.add(new TextField({ name: 'image_processed', hidden: true, max: 500 }));
		// Public record reads must not authorize a protected-file download.
		works.viewRule =
			'@request.auth.collectionName = "users" || (@request.context != "protectedFile" && status = "published")';
		const serverFields =
			'@request.body.image_processed:isset = false && @request.body.original:isset = false';
		works.createRule = `(${works.createRule}) && ${serverFields}`;
		works.updateRule = `(${works.updateRule}) && ${serverFields}`;
		app.save(works);

		// Preserve the established media, using the old hook's exact processed predicate.
		for (const record of app.findAllRecords(works)) {
			const filename = record.getString('image');
			if (filename.includes('_web') && record.getString('original') !== '') {
				record.set('image_processed', filename);
				app.save(record);
			}
		}

		if (users.updateRule !== null) {
			users.updateRule = `(${users.updateRule}) && @request.body.role:isset = false`;
		}
		users.createRule = null;
		app.save(users);

		settings.rateLimits.enabled = true;
		settings.trustedProxy.headers = ['X-Forwarded-For'];
		settings.trustedProxy.useLeftmostIP = false;
		settings.batch.enabled = false;
		app.save(settings);
	},
	(app) => {
		const saved = new DynamicModel({ value: '' });
		app
			.db()
			.newQuery('SELECT value FROM _params WHERE id = {:id}')
			.bind({ id: 'phase1_protect_before' })
			.one(saved);
		const before = JSON.parse(saved.value);
		const works = app.findCollectionByNameOrId('works');
		const original = works.fields.getByName('original');
		original.hidden = before.originalHidden;
		original.protected = before.originalProtected;
		works.fields.getByName('image').mimeTypes = before.imageMimeTypes;
		works.fields.removeByName('image_processed');
		works.viewRule = before.viewRule;
		works.createRule = before.createRule;
		works.updateRule = before.updateRule;
		app.save(works);

		const users = app.findCollectionByNameOrId('users');
		users.updateRule = before.usersUpdateRule;
		users.createRule = null;
		app.save(users);

		const settings = app.settings();
		settings.rateLimits.enabled = before.rateLimits.enabled;
		settings.rateLimits.excludedIPs = before.rateLimits.excludedIPs;
		settings.rateLimits.rules = before.rateLimits.rules;
		settings.trustedProxy.headers = before.trustedProxy.headers;
		settings.trustedProxy.useLeftmostIP = before.trustedProxy.useLeftmostIP;
		settings.batch.enabled = before.batchEnabled;
		app.save(settings);
		app
			.db()
			.newQuery('DELETE FROM _params WHERE id = {:id}')
			.bind({ id: 'phase1_protect_before' })
			.execute();
	}
);
