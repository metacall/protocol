import { ProtocolError } from './protocol';

interface Request {
	email: string;
	password: string;
	'g-recaptcha-response'?: string;
}

export default async (
	email: string,
	password: string,
	baseURL: string
): Promise<string> => {
	const request: Request = {
		email,
		password
	};

	if (!baseURL.includes('localhost')) {
		request['g-recaptcha-response'] = 'empty'; // TODO: Review the captcha
	}

	const url = new URL(baseURL);
	url.pathname = `${url.pathname.replace(/\/+$/, '')}/login`;

	const res = await fetch(url.toString(), {
		method: 'POST',
		headers: {
			Accept: 'application/json, text/plain, */*',
			Host: url.host,
			Origin: url.origin,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(request)
	});

	if (!res.ok) {
		throw new ProtocolError('Login failed', res.status, await res.text());
	}

	return await res.text();
};
