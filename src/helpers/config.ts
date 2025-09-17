import chalk from 'chalk';

export const loadConfig = (): Config => {
	const token = process.env.SLACK_TOKEN;
	if (!token) {
		console.error(
			chalk.red('Missing SLACK_TOKEN (User OAuth token, xoxp-...).')
		);
		process.exit(1);
	}

	const channelLimit = parseInt(process.env.CHANNEL_LIMIT || '100', 10);
	const messagesPerChannel = parseInt(
		process.env.MESSAGES_PER_CHANNEL || '400',
		10
	);
	const days = parseInt(process.env.DAYS || '180', 10);
	const oldest = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
	const skipInactiveBeforeOldest =
		(process.env.SKIP_INACTIVE_BEFORE_OLDEST || 'true').toLowerCase() ===
		'true';

	return {
		token,
		channelLimit,
		messagesPerChannel,
		days,
		oldest,
		skipInactiveBeforeOldest,
	};
};
