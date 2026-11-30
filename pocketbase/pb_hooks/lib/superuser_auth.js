function refuseForwarded(e) {
	const headers = e.requestInfo().headers;
	if (Object.prototype.hasOwnProperty.call(headers, 'x_forwarded_for')) {
		throw new ForbiddenError('Superuser authentication is available through the SSH tunnel only.');
	}
	e.next();
}

module.exports = { refuseForwarded };
