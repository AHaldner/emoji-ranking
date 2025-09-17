import chalk from 'chalk';

interface Channel {
	name?: string;
	is_im?: boolean;
	is_mpim?: boolean;
}

export const EmojiRe = /:([a-z0-9_+\-]+):/gi;

export const sanitizeText = (text: string): string => {
	return text
		.replace(/```[\s\S]*?```/g, '')
		.replace(/`[^`]*`/g, '')
		.replace(/<[^>]*>/g, '');
};

export const formatChannelLabel = (ch: Channel): string => {
	switch (true) {
		case !!ch.name:
			return chalk.cyan(`#${ch.name}`);
		case ch.is_im:
			return chalk.magenta('(direct message)');
		case ch.is_mpim:
			return chalk.yellow('(group DM)');
		default:
			return chalk.gray('(unknown)');
	}
};

export const formatTimestamp = (timestamp: number): string => {
	const date = new Date(timestamp * 1000);
	const day = date.getDate().toString().padStart(2, '0');
	const month = (date.getMonth() + 1).toString().padStart(2, '0');
	const year = date.getFullYear();
	const hours = date.getHours().toString().padStart(2, '0');
	const minutes = date.getMinutes().toString().padStart(2, '0');
	const seconds = date.getSeconds().toString().padStart(2, '0');

	return `${day}.${month}.${year} / ${hours}:${minutes}:${seconds}`;
};
