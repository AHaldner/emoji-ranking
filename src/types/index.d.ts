type SlackResp<T> = T & {
	ok: boolean;
	error?: string;
	response_metadata?: { next_cursor?: string };
};

interface Channel {
	id: string;
	name?: string;
	is_im?: boolean;
	is_mpim?: boolean;
	latest?: number;
	priority: number;
}

interface EmojiStats {
	counts: Map<string, number>;
	total: number;
	lastMessageTs?: number;
}
