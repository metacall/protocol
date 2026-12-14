import { strictEqual } from 'assert';
import login from '../login';
import signup from '../signup';

describe('Unit Auth URLs', function () {
	const origin = 'https://example.test';
	const originalFetch = globalThis.fetch;

	afterEach(() => {
		globalThis.fetch = originalFetch;
	});

	for (const { endpoint, authenticate } of [
		{
			endpoint: 'login',
			authenticate: (baseURL: string) =>
				login('user@example.test', 'password', baseURL)
		},
		{
			endpoint: 'signup',
			authenticate: (baseURL: string) =>
				signup('user@example.test', 'password', 'user', baseURL)
		}
	]) {
		it(`${endpoint} accepts a base URL with a trailing slash`, async () => {
			for (const path of ['', '/faas']) {
				globalThis.fetch = (url, init) => {
					strictEqual(String(url), `${origin}${path}/${endpoint}`);
					strictEqual(
						new Headers(init?.headers).get('Origin'),
						origin
					);
					return Promise.resolve(new Response('token'));
				};

				strictEqual(await authenticate(`${origin}${path}/`), 'token');
				strictEqual(await authenticate(`${origin}${path}`), 'token');
			}
		});
	}
});
