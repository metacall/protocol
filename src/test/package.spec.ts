import { deepStrictEqual } from 'assert';
import { mkdir, mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { MetaCallJSON } from '../deployment';
import { detectRunnersFromFiles, Runners } from '../language';
import {
	findFilesPath,
	findMetaCallJsons,
	findRunners,
	generateJsonsFromFiles
} from '../package';

describe('Unit Package', function () {
	const basePath = join(process.cwd(), 'src', 'test', 'resources', 'package');

	it('findFilesPath all', async () => {
		const expectedFiles: string[] = [
			'loaders/a/depth/folder/metacall.json',
			'loaders/csharp/metacall-cs.json',
			'loaders/gitignore/.gitignore',
			'loaders/gitignore/c',
			'loaders/metacall.json',
			'loaders/nodejs/metacall-node.json',
			'loaders/python/metacall-py.json',
			'loaders/ruby/metacall-rb.json',
			'runners/csharp/project.csproj',
			'runners/mixed/a.csproj',
			'runners/mixed/Gemfile',
			'runners/mixed/package.json',
			'runners/mixed/requirements.txt',
			'runners/nodejs/index.js',
			'runners/nodejs/package.json',
			'runners/python/requirements.txt',
			'runners/ruby/Gemfile'
		];
		const files = await findFilesPath(basePath);
		deepStrictEqual(files, expectedFiles);
	});

	it('findFilesPath keeps project files under .github', async () => {
		const project = await mkdtemp(join(tmpdir(), 'metacall-package-'));

		try {
			await mkdir(join(project, '.git'));
			await writeFile(join(project, '.git', 'HEAD'), '');
			await mkdir(join(project, '.github'));
			await writeFile(join(project, '.github', 'handler.py'), '');
			await writeFile(join(project, '.github', 'ignored.py'), '');
			await writeFile(
				join(project, '.gitignore'),
				'/.github/ignored.py\n'
			);

			deepStrictEqual(await findFilesPath(project), [
				'.github/handler.py',
				'.gitignore'
			]);
		} finally {
			await rm(project, { recursive: true, force: true });
		}
	});

	it('findFilesPath excludes a root .git file', async () => {
		const project = await mkdtemp(join(tmpdir(), 'metacall-package-'));

		try {
			await writeFile(join(project, '.git'), 'gitdir: ../gitdir\n');
			await writeFile(join(project, 'handler.py'), '');

			deepStrictEqual(await findFilesPath(project), ['handler.py']);
		} finally {
			await rm(project, { recursive: true, force: true });
		}
	});

	it('findMetaCallJsons all', async () => {
		const loadersPath = join(basePath, 'loaders');
		const expectedFiles: string[] = [
			'a/depth/folder/metacall.json',
			'csharp/metacall-cs.json',
			'metacall.json',
			'nodejs/metacall-node.json',
			'python/metacall-py.json',
			'ruby/metacall-rb.json'
		];
		const files = await findFilesPath(loadersPath);
		deepStrictEqual(findMetaCallJsons(files), expectedFiles);
	});

	it('findMetaCallJsons empty', async () => {
		const runnersPath = join(basePath, 'runners');
		const expectedFiles: string[] = [];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(findMetaCallJsons(files), expectedFiles);
	});

	it('findRunners all', async () => {
		const runnersPath = join(basePath, 'runners');
		const expectedFiles: string[] = [
			'csharp/project.csproj',
			'mixed/a.csproj',
			'mixed/Gemfile',
			'mixed/package.json',
			'mixed/requirements.txt',
			'nodejs/index.js',
			'nodejs/package.json',
			'python/requirements.txt',
			'ruby/Gemfile'
		];
		const expectedRunners: string[] = [
			'csharp',
			'ruby',
			'nodejs',
			'python'
		];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(files, expectedFiles);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('findRunners empty', async () => {
		const loadersPath = join(basePath, 'loaders');
		const expectedRunners: string[] = [];
		const files = await findFilesPath(loadersPath);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('findRunners mixed', async () => {
		const runnersMixedPath = join(basePath, 'runners', 'mixed');
		const expectedRunners: string[] = [
			'csharp',
			'ruby',
			'nodejs',
			'python'
		];
		const files = await findFilesPath(runnersMixedPath);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('findRunners csharp', async () => {
		const runnersPath = join(basePath, 'runners', 'csharp');
		const expectedRunners: string[] = ['csharp'];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('findRunners nodejs', async () => {
		const runnersPath = join(basePath, 'runners', 'nodejs');
		const expectedRunners: string[] = ['nodejs'];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('findRunners python', async () => {
		const runnersPath = join(basePath, 'runners', 'python');
		const expectedRunners: string[] = ['python'];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('findRunners ruby', async () => {
		const runnersPath = join(basePath, 'runners', 'ruby');
		const expectedRunners: string[] = ['ruby'];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(Array.from(findRunners(files)), expectedRunners);
	});

	it('detectRunnersFromFiles all', async () => {
		const runnersPath = join(basePath, 'runners');
		const expectedRunners: string[] = [
			'csharp',
			'ruby',
			'nodejs',
			'python'
		];
		const files = await findFilesPath(runnersPath);
		deepStrictEqual(detectRunnersFromFiles(files), expectedRunners);
	});

	it('runners include install commands', () => {
		deepStrictEqual(Runners.nodejs.installCommand, 'npm install');
		deepStrictEqual(
			Runners.python.installCommand,
			'pip install -r requirements.txt'
		);
		deepStrictEqual(Runners.ruby.installCommand, 'bundle install');
		deepStrictEqual(Runners.csharp.installCommand, 'dotnet restore');
	});

	it('generateJsonsFromFiles', async () => {
		const runnersPath = join(basePath, 'runners');
		const files = await findFilesPath(runnersPath);
		const expectedJsons: MetaCallJSON[] = [
			{
				language_id: 'file',
				path: '.',
				scripts: [
					'csharp/project.csproj',
					'mixed/a.csproj',
					'mixed/Gemfile',
					'mixed/package.json',
					'mixed/requirements.txt',
					'nodejs/index.js',
					'nodejs/package.json',
					'python/requirements.txt',
					'ruby/Gemfile'
				]
			},
			{ language_id: 'node', path: '.', scripts: ['nodejs/index.js'] }
		];
		deepStrictEqual(generateJsonsFromFiles(files), expectedJsons);
	});
});
