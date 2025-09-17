import chalk from 'chalk';
import {
	EmojiRe,
	formatChannelLabel,
	formatTimestamp,
	sanitizeText,
} from './src/helpers/helpers';
import { loadConfig } from './src/helpers/config';
import { SlackAPI } from './src/helpers/api';

const countInlineEmojiFromMyMessages = async (
	slack: SlackAPI,
	me: string,
	config: Config
): Promise<EmojiStats> => {
	const counts = new Map<string, number>();
	let total = 0;
	let lastMessageTs: number | undefined = undefined;

	let channels = await slack.listConversations(config.channelLimit);
	channels = channels.filter((ch) => ch.latest && ch.latest !== 0);
	const initialCount = channels.length;

	if (config.skipInactiveBeforeOldest) {
		channels = channels.filter(
			(ch) => (ch.latest as number) >= config.oldest
		);
	}

	const skippedCount = initialCount - channels.length;
	if (skippedCount > 0) {
		console.log(
			chalk.yellow(
				`Skipping ${skippedCount} inactive channel(s) with last activity before lookback (${config.days}d).`
			)
		);
	}

	for (let i = 0; i < channels.length; i++) {
		const ch = channels[i];
		if (!ch) continue;

		const label = formatChannelLabel(ch);

		if (!ch.latest || ch.latest === 0) {
			console.log(
				chalk.gray(
					`[${i + 1}/${
						channels.length
					}] Skipping empty channel ${label} (${ch.id})`
				)
			);
			continue;
		}

		if (config.skipInactiveBeforeOldest && ch.latest < config.oldest) {
			console.log(
				chalk.gray(
					`[${i + 1}/${
						channels.length
					}] Skipping inactive channel ${label} (${
						ch.id
					}) — last activity ${formatTimestamp(
						ch.latest
					)} is before lookback (${config.days}d).`
				)
			);
			continue;
		}

		console.log(
			chalk.blue(
				`[${i + 1}/${channels.length}] Scanning channel ${label} (${
					ch.id
				})...`
			)
		);

		let read = 0;
		let channelEmojiCount = 0;
		let channelLastTs: number | undefined = undefined;

		for await (const page of slack.paginate(
			`https://slack.com/api/conversations.history?channel=${ch.id}&limit=200&oldest=${config.oldest}`
		)) {
			const msgs = (page.messages || []) as any[];
			for (const m of msgs) {
				if (typeof m.ts === 'string') {
					const tsNum = Number(m.ts);
					if (!isNaN(tsNum)) {
						if (
							channelLastTs === undefined ||
							tsNum > channelLastTs
						) {
							channelLastTs = tsNum;
						}
						if (
							lastMessageTs === undefined ||
							tsNum > lastMessageTs
						) {
							lastMessageTs = tsNum;
						}
					}
				}

				if (m.user === me && typeof m.text === 'string') {
					const text = sanitizeText(m.text);
					let match: RegExpExecArray | null;
					while ((match = EmojiRe.exec(text)) !== null) {
						const name = match[1]?.toLowerCase();
						if (name) {
							counts.set(name, (counts.get(name) || 0) + 1);
							total++;
							channelEmojiCount++;
						}
					}
				}

				read++;
				if (read >= config.messagesPerChannel) break;
			}
			if (read >= config.messagesPerChannel) break;
		}

		if (channelLastTs === undefined) {
			console.log(
				chalk.gray('→ Skipped: no messages in lookback window.')
			);
		} else {
			console.log(
				chalk.green(
					`→ Found ${channelEmojiCount} emoji. Last message: ${formatTimestamp(
						channelLastTs
					)}`
				)
			);
		}
	}

	return { counts, total, lastMessageTs };
};

const displayResults = (stats: EmojiStats): void => {
	const { counts, total, lastMessageTs } = stats;
	const top10 = [...counts.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, 10);

	console.log(chalk.bold.green('\n=== Top 10 Emoji used ==='));
	if (!top10.length) {
		console.log(
			chalk.yellow('No emoji found. Try increasing DAYS or limits.')
		);
		return;
	}

	for (const [name, count] of top10) {
		console.log(
			`${chalk.cyan(name.padEnd(20))} ${chalk.bold.white(count)}`
		);
	}

	console.log(chalk.bold(`\nTotal emoji found: ${chalk.green(total)}`));
	if (lastMessageTs !== undefined) {
		console.log(
			chalk.dim(`Last message: ${formatTimestamp(lastMessageTs)}`)
		);
	}
};

// Main execution
const main = async (): Promise<void> => {
	try {
		const config = loadConfig();
		const slack = new SlackAPI(config.token);

		const me = await slack.authTest();
		console.log(chalk.bold('Scanning inline emoji in your messages…'));
		console.log(
			chalk.dim(
				`Limits → channels=${config.channelLimit}, messages/channel=${config.messagesPerChannel}, lookback=${config.days} days`
			)
		);

		const stats = await countInlineEmojiFromMyMessages(slack, me, config);
		displayResults(stats);
	} catch (e: any) {
		console.error(chalk.red('Error:'), e.message);
		process.exit(1);
	}
};

main();
