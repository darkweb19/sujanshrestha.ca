/* eslint-disable @typescript-eslint/no-require-imports -- Standalone browser acceptance checks. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { unzipSync } = require('fflate');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const baseURL = process.env.TOOLKIT_BASE_URL || 'http://localhost:3000';
const PAGE = `${baseURL}/agents-skill`;
const DOWNLOAD = '/api/agents-skill/download';
const FAILED = 'The ZIP could not be prepared. Check your connection and try again.';
const UNAVAILABLE =
	'GitHub is not responding, so skills cannot be downloaded right now. Try again in a few minutes.';
const PAIR = ['a11y-audit', 'seo-audit'];
const TOOLS = [
	{ label: 'Claude Code', folder: '.claude/skills/' },
	{ label: 'Codex', folder: '.agents/skills/' },
	{ label: 'Cursor', folder: '.cursor/skills/' },
	{ label: 'GitHub Copilot', folder: '.github/skills/' },
	{ label: 'Something else', folder: '' },
];

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const skillsIn = (label) => Number(label.split(' ')[0]);

async function open(browser, options = {}) {
	const context = await browser.newContext({
		viewport: { width: 1440, height: 1000 },
		reducedMotion: 'reduce',
		acceptDownloads: true,
		...options,
	});
	const page = await context.newPage();
	page.setDefaultTimeout(15000);
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	return { context, page, errors };
}

// Wait until React has attached its handlers, so typing and clicks are handled.
async function hydrated(page, selector) {
	await page.waitForFunction((sel) => {
		const el = document.querySelector(sel);
		return !!el && Object.keys(el).some((key) => key.startsWith('__reactProps'));
	}, selector);
}

async function openList(page) {
	await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
	await hydrated(page, '#skill-search');
}

const search = (page) => page.getByRole('searchbox', { name: 'Search skills' });
const countLabel = (page) => page.locator('p[aria-live="polite"]').first().textContent();
const rowCount = (page) => page.locator('[data-skill-row]').count();
const shownRows = (page) =>
	page.evaluate(() => [...document.querySelectorAll('[data-skill-row]')].filter((row) => !row.hidden).length);
const slugBox = (page, slug) => page.getByRole('checkbox', { name: slug, exact: true });
const overflows = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const statusText = (page) => page.locator('#download [role="status"]').textContent();

async function active(page) {
	return page.evaluate(() => {
		const el = document.activeElement;
		return { tag: el.tagName, id: el.id, label: el.getAttribute('aria-label') || '' };
	});
}

async function typeSearch(page, text) {
	await search(page).fill(text);
	await page.waitForFunction(
		(expected) => (new URL(location.href).searchParams.get('q') ?? '') === expected,
		text,
	);
}

async function waitForCount(page, label) {
	await page.waitForFunction(
		(expected) => document.querySelector('p[aria-live="polite"]')?.textContent === expected,
		label,
	);
}

function zipPaths(file) {
	return Object.keys(unzipSync(new Uint8Array(fs.readFileSync(file)))).filter((name) => !name.endsWith('/'));
}

// 1. Search and topics
async function searchAndTopics(browser, done) {
	const { context, page, errors } = await open(browser);
	const requests = [];
	page.on('request', (request) => {
		if (request.url().includes(DOWNLOAD)) requests.push(request.url());
	});
	page.on('download', () => requests.push('download'));
	try {
		await openList(page);
		const total = await rowCount(page);
		assert.ok(total > 1, 'list has skills');
		const totalLabel = `${total} skills`;
		assert.equal(await countLabel(page), totalLabel);

		await typeSearch(page, 'accessibility');
		await page.waitForFunction((label) => document.querySelector('p[aria-live="polite"]').textContent !== label, totalLabel);
		const matchLabel = await countLabel(page);
		assert.equal(await shownRows(page), skillsIn(matchLabel), 'visible rows match count');
		assert.equal(
			await page.evaluate(() => !document.querySelector('input[aria-label="a11y-audit"]').closest('[data-skill-row]').hidden),
			true,
			'a11y-audit stays visible',
		);
		done.push(`search "accessibility" keeps a11y-audit and updates count to "${matchLabel}" and ?q=`);

		await typeSearch(page, 'zqxvkwpl');
		await waitForCount(page, '0 skills');
		await page.getByText(/^No skills match/).waitFor();
		await page.getByRole('button', { name: 'Clear search' }).click();
		await waitForCount(page, totalLabel);
		assert.equal(await search(page).inputValue(), '');
		assert.equal(new URL(page.url()).searchParams.has('q'), false);
		assert.equal((await active(page)).id, 'skill-search', 'Clear search focuses the search box');
		done.push('nonsense text shows empty message; "Clear search" restores list and focuses search');

		const topicGroup = page.getByRole('group', { name: 'Topic' });
		const topicName = (await topicGroup.getByRole('button').nth(1).textContent()).replace(/\s*\d+\s*$/, '').trim();
		const topicButton = topicGroup.getByRole('button', { name: new RegExp(`^${escapeRe(topicName)}\\s+\\d+$`) });
		await topicButton.click();
		await page.waitForFunction((name) => new URL(location.href).searchParams.get('topic') === name, topicName);
		assert.equal(await topicButton.getAttribute('aria-pressed'), 'true');
		assert.equal(await topicGroup.getByRole('button').nth(0).getAttribute('aria-pressed'), 'false');

		await typeSearch(page, 'audit');
		await page.reload({ waitUntil: 'domcontentloaded' });
		await hydrated(page, '#skill-search');
		assert.equal(await search(page).inputValue(), 'audit', 'reload keeps search');
		assert.equal(await topicButton.getAttribute('aria-pressed'), 'true', 'reload keeps topic');
		const restored = new URL(page.url());
		assert.equal(restored.searchParams.get('topic'), topicName);
		assert.equal(restored.searchParams.get('q'), 'audit');
		done.push(`topic "${topicName}" sets aria-pressed and ?topic=; reload keeps topic and search`);

		await openList(page);
		const showAll = page.getByRole('button', { name: /^Show all \d+ skills$/ });
		assert.equal(await showAll.count(), 1, 'Show all is offered on the unfiltered list');
		assert.ok((await shownRows(page)) < total, 'list starts shorter than the full set');
		await showAll.click();
		await page.waitForFunction(
			(n) => [...document.querySelectorAll('[data-skill-row]')].filter((row) => !row.hidden).length === n,
			total,
		);
		assert.equal(await showAll.count(), 0);
		done.push(`"Show all" reveals all ${total} rows`);

		await typeSearch(page, 'seo');
		await search(page).press('Enter');
		await typeSearch(page, 'seo-audit');
		assert.equal(new URL(page.url()).pathname, '/agents-skill');
		assert.deepEqual(requests, [], 'Enter in search starts no download');
		done.push('Enter in the search box starts no download');

		assert.deepEqual(errors, [], 'no uncaught page errors');
	} finally {
		await context.close();
	}
}

// 2. Selection
async function selection(browser, done) {
	const { context, page, errors } = await open(browser);
	try {
		await openList(page);
		await typeSearch(page, 'audit');
		for (const slug of PAIR) await slugBox(page, slug).check();

		await page.getByRole('link', { name: 'a11y-audit', exact: true }).click();
		await page.waitForURL(/\/agents-skill\/a11y-audit$/);
		await page.goBack();
		await page.waitForFunction(() => location.pathname === '/agents-skill' && location.search.includes('q=audit'));
		await page.waitForFunction(
			() =>
				document.querySelector('input[aria-label="a11y-audit"]')?.checked &&
				document.querySelector('input[aria-label="seo-audit"]')?.checked,
		);
		assert.equal(await search(page).inputValue(), 'audit');
		assert.equal(await page.locator('#download li').count(), 2);
		done.push('two ticked skills, search kept, after detail page and Back');

		await page.getByRole('button', { name: 'Remove seo-audit' }).focus();
		await page.keyboard.press('Enter');
		await page.waitForFunction(() => document.querySelector('input[aria-label="seo-audit"]')?.checked === false);
		const focus = await active(page);
		assert.ok(
			(focus.tag === 'BUTTON' && focus.label.startsWith('Remove ')) || focus.id === 'download-heading',
			`focus after keyboard remove: ${JSON.stringify(focus)}`,
		);
		done.push('keyboard remove moves focus to another button or the panel heading');

		await page.getByRole('button', { name: 'Clear all' }).click();
		await page.getByText('Tick a skill to add it here.').waitFor();
		assert.equal(await slugBox(page, 'a11y-audit').isChecked(), false);
		assert.equal(await page.getByRole('button', { name: /^Remove / }).count(), 0);
		assert.equal((await active(page)).id, 'download-heading');
		done.push('"Clear all" empties the panel');

		assert.deepEqual(errors, [], 'no uncaught page errors');
	} finally {
		await context.close();
	}
}

// 3. Download
async function downloadFlow(browser, done) {
	const { context, page, errors } = await open(browser, { acceptDownloads: true });
	try {
		await openList(page);
		await typeSearch(page, 'audit');
		for (const slug of PAIR) await slugBox(page, slug).check();

		let previous = null;
		for (const tool of TOOLS) {
			await page.getByRole('radio', { name: tool.label, exact: true }).check();
			if (previous) {
				assert.equal((await statusText(page)).trim(), '', `status cleared before ${tool.label}`);
				assert.equal(await page.locator('#download ol').count(), 0);
			}
			const [download] = await Promise.all([
				page.waitForEvent('download'),
				page.getByRole('button', { name: 'Download ZIP' }).click(),
			]);
			assert.equal(download.suggestedFilename(), 'agent-skills.zip', `${tool.label} file name`);
			const paths = zipPaths(await download.path());
			assert.ok(paths.length > 0, `${tool.label} has entries`);
			assert.ok(paths.every((p) => p.startsWith(tool.folder)), `${tool.label} paths start with "${tool.folder}"`);
			for (const slug of PAIR) {
				assert.ok(paths.includes(`${tool.folder}${slug}/SKILL.md`), `${tool.label} ${slug}/SKILL.md`);
				assert.ok(paths.includes(`${tool.folder}${slug}/LICENSE`), `${tool.label} ${slug}/LICENSE`);
			}
			await page.waitForFunction(() =>
				document.querySelector('#download [role="status"]')?.textContent.includes('Downloaded agent-skills.zip.'),
			);
			assert.equal(await page.locator('#download ol li').count(), 3, 'next steps shown');
			previous = tool;
		}
		done.push('five tools: two-skill ZIP with the right folder, SKILL.md, LICENSE; status and next steps shown; tool change clears status');

		await page.goto(`${PAGE}/a11y-audit`, { waitUntil: 'domcontentloaded' });
		await hydrated(page, '#download input[type="radio"]');
		await page.getByRole('radio', { name: 'Codex', exact: true }).check();
		const [single] = await Promise.all([
			page.waitForEvent('download'),
			page.getByRole('button', { name: 'Download ZIP' }).click(),
		]);
		assert.equal(single.suggestedFilename(), 'a11y-audit.zip');
		const paths = zipPaths(await single.path());
		const folder = '.agents/skills/a11y-audit/';
		assert.ok(paths.length > 0 && paths.every((p) => p.startsWith(folder)));
		assert.ok(paths.includes(`${folder}SKILL.md`) && paths.includes(`${folder}LICENSE`));
		done.push('detail page downloads a11y-audit.zip with SKILL.md and LICENSE');

		assert.deepEqual(errors, [], 'no uncaught page errors');
	} finally {
		await context.close();
	}
}

// 4. Errors
async function errorsAndRetry(browser, done) {
	const { context, page, errors } = await open(browser);
	try {
		await openList(page);
		await typeSearch(page, 'audit');
		for (const slug of PAIR) await slugBox(page, slug).check();

		await page.route(`**${DOWNLOAD}**`, (route) =>
			route.fulfill({ status: 503, contentType: 'text/plain; charset=utf-8', body: UNAVAILABLE }),
		);
		await page.getByRole('button', { name: 'Download ZIP' }).click();
		const alert = page.locator('#download [role="alert"]');
		await alert.waitFor();
		assert.equal((await alert.textContent()).trim(), UNAVAILABLE);
		for (const slug of PAIR) assert.equal(await slugBox(page, slug).isChecked(), true, `${slug} still ticked`);
		assert.equal(await page.getByRole('button', { name: /^Remove / }).count(), 2);
		done.push('503 text/plain shows its message in role=alert and keeps the selection');
		await page.unroute(`**${DOWNLOAD}**`);

		await page.route(`**${DOWNLOAD}**`, (route) => route.abort());
		await page.getByRole('button', { name: 'Download ZIP' }).click();
		await alert.filter({ hasText: FAILED }).waitFor();
		assert.equal((await alert.textContent()).trim(), FAILED);
		done.push('aborted request shows the general message');
		await page.unroute(`**${DOWNLOAD}**`);

		const [retry] = await Promise.all([
			page.waitForEvent('download'),
			page.getByRole('button', { name: 'Download ZIP' }).click(),
		]);
		assert.equal(retry.suggestedFilename(), 'agent-skills.zip');
		await page.waitForFunction(() =>
			document.querySelector('#download [role="status"]')?.textContent.includes('Downloaded agent-skills.zip.'),
		);
		assert.equal(await page.locator('#download [role="alert"]').count(), 0);
		done.push('normal retry after the errors downloads the ZIP');

		assert.deepEqual(errors, [], 'no uncaught page errors');
	} finally {
		await context.close();
	}
}

// 5. No JavaScript
async function noJavaScript(browser, done) {
	const { context, page, errors } = await open(browser, { javaScriptEnabled: false });
	try {
		await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
		const total = await rowCount(page);
		assert.equal(await page.locator('[data-skill-row]:visible').count(), total, 'every row visible');
		await slugBox(page, 'a11y-audit').check();
		await slugBox(page, 'seo-audit').check();
		await page.getByRole('radio', { name: 'Cursor', exact: true }).check();
		const [download] = await Promise.all([
			page.waitForEvent('download'),
			page.getByRole('button', { name: 'Download ZIP' }).click(),
		]);
		assert.equal(download.suggestedFilename(), 'agent-skills.zip');
		const paths = zipPaths(await download.path());
		assert.ok(paths.length > 0 && paths.every((p) => p.startsWith('.cursor/skills/')));
		done.push(`without JavaScript all ${total} rows are visible and the native form downloads a ZIP`);
		assert.deepEqual(errors, [], 'no uncaught page errors');
	} finally {
		await context.close();
	}
}

// 6. Route handler and redirects
async function routesAndRedirects(browser, done) {
	const { context } = await open(browser);
	try {
		const get = (path) => context.request.get(`${baseURL}${path}`, { maxRedirects: 0, failOnStatusCode: false });

		let res = await get(`${DOWNLOAD}?tool=codex`);
		assert.equal(res.status(), 400);
		assert.equal(await res.text(), 'Pick at least one skill.');

		res = await get(`${DOWNLOAD}?skill=a11y-audit&tool=vim`);
		assert.equal(res.status(), 400);
		assert.equal(await res.text(), 'Pick one of the listed tools.');
		done.push('download route: 400 with no skills, 400 with a bad tool');

		res = await get(`${DOWNLOAD}?skill=no-such-skill-xyz&tool=codex`);
		assert.equal(res.status(), 404);
		assert.match(await res.text(), /no longer in the repository/);

		res = await get('/agents-skill/no-such-skill-xyz');
		assert.equal(res.status(), 404);
		done.push('download route: 404 for an unknown skill; 404 page for an unknown slug');

		const redirects = [
			['/lab', `${baseURL}/agents-skill`],
			['/lab/codex', `${baseURL}/agents-skill`],
			['/agent-skills', `${baseURL}/agents-skill`],
			['/lab/skills/a11y-audit/skills.md', 'https://raw.githubusercontent.com/darkweb19/skills/main/a11y-audit/SKILL.md'],
		];
		for (const [from, to] of redirects) {
			res = await get(from);
			assert.equal(res.status(), 308, `${from} status`);
			assert.equal(new URL(res.headers().location, baseURL).href, to, `${from} target`);
		}
		done.push('redirects /lab, /lab/codex, /agent-skills (308) and copied skills.md links (308 to GitHub)');
	} finally {
		await context.close();
	}
}

// 7. Phone and old controls
async function phone(browser, done) {
	const desktop = await open(browser);
	try {
		for (const path of ['/agents-skill', '/agents-skill/a11y-audit']) {
			await desktop.page.goto(baseURL + path, { waitUntil: 'domcontentloaded' });
			assert.equal(await desktop.page.locator('input[type="file"], input[type="password"]').count(), 0, `${path} has no upload or sign-in`);
		}
		done.push('no input[type=file] or input[type=password] on list or detail');
	} finally {
		await desktop.context.close();
	}

	for (const width of [375, 320]) {
		const { context, page, errors } = await open(browser, { viewport: { width, height: 800 } });
		try {
			await openList(page);
			assert.equal(await overflows(page), false, `list fits ${width}px`);
			await typeSearch(page, 'audit');
			await slugBox(page, 'a11y-audit').check();
			const bar = page.locator('[data-agent-skills-bar]');
			await bar.waitFor({ state: 'visible' });
			assert.equal(await overflows(page), false, `list with bar fits ${width}px`);
			await bar.getByRole('link', { name: 'Go to download' }).click();
			assert.equal((await active(page)).id, 'download', 'bar link moves focus to the panel');

			await page.goto(`${PAGE}/a11y-audit`, { waitUntil: 'domcontentloaded' });
			assert.equal(await overflows(page), false, `detail fits ${width}px`);
			assert.deepEqual(errors, [], 'no uncaught page errors');
			done.push(`${width}px: no horizontal overflow on list and detail; bar appears after ticking and its link moves focus to the panel`);
		} finally {
			await context.close();
		}
	}
}

async function run(name, fn, browser) {
	const done = [];
	try {
		await fn(browser, done);
	} catch (error) {
		return { name, done, failure: `${name}: ${error.message}` };
	}
	return { name, done, failure: null };
}

(async () => {
	const started = Date.now();
	const browser = await chromium.launch({
		executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
		headless: true,
		args: ['--no-sandbox'],
	});
	let results;
	try {
		results = await Promise.all([
			run('Search and topics', searchAndTopics, browser),
			run('Selection', selection, browser),
			run('Download', downloadFlow, browser),
			run('Errors', errorsAndRetry, browser),
			run('No JavaScript', noJavaScript, browser),
			run('Routes and redirects', routesAndRedirects, browser),
			run('Phone', phone, browser),
		]);
	} finally {
		await browser.close();
	}
	const checks = results.flatMap(({ name, done }) => done.map((label) => `${name}: ${label}`));
	const failures = results.filter((r) => r.failure).map((r) => r.failure);
	console.log(JSON.stringify({ checks, failures, seconds: (Date.now() - started) / 1000 }, null, 2));
	if (failures.length) {
		console.error(failures.join('\n'));
		process.exitCode = 1;
	}
})().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
