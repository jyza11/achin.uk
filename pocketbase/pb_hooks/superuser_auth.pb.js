// Direct tunnel access has no proxy header. Public Caddy requests always carry it.
// Each handler runs in its own VM, so resolve the shared function inside the handler.
onRecordAuthWithPasswordRequest((e) => {
	require(`${__hooks}/lib/superuser_auth.js`).refuseForwarded(e);
}, '_superusers');

onRecordAuthWithOTPRequest((e) => {
	require(`${__hooks}/lib/superuser_auth.js`).refuseForwarded(e);
}, '_superusers');

onRecordRequestOTPRequest((e) => {
	require(`${__hooks}/lib/superuser_auth.js`).refuseForwarded(e);
}, '_superusers');

onRecordAuthWithOAuth2Request((e) => {
	require(`${__hooks}/lib/superuser_auth.js`).refuseForwarded(e);
}, '_superusers');

onRecordAuthRefreshRequest((e) => {
	require(`${__hooks}/lib/superuser_auth.js`).refuseForwarded(e);
}, '_superusers');

onRecordAuthRequest((e) => {
	require(`${__hooks}/lib/superuser_auth.js`).refuseForwarded(e);
}, '_superusers');
