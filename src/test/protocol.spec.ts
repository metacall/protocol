import { strictEqual } from 'assert';
import { waitFor } from '../protocol';

describe('Unit Protocol', function () {
	this.timeout(10000);

	it('waitFor stops after cancel when maxRetries is above MaxRetries', async () => {
		let calls = 0;
		let message = '';

		try {
			await waitFor(
				cancel => {
					calls++;
					// Guard so a broken cancel can not loop forever
					if (calls > 150) {
						return Promise.resolve();
					}
					cancel('stop');
					return Promise.reject(new Error('not ready'));
				},
				200,
				0
			);
		} catch (err) {
			message = (err as Error).message;
		}

		strictEqual(calls, 1);
		strictEqual(
			message.endsWith('Operation cancelled with message: stop'),
			true
		);
	});
});
