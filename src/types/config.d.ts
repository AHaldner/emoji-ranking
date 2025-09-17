interface Config {
	token: string;
	channelLimit: number;
	messagesPerChannel: number;
	days: number;
	oldest: number;
	skipInactiveBeforeOldest: boolean;
}
