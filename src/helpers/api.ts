export class SlackAPI {
	constructor(private token: string) {}

	async get<T>(url: string): Promise<T> {
		const res = await fetch(url, {
			headers: { Authorization: `Bearer ${this.token}` },
		});
		const data = (await res.json()) as SlackResp<T>;
		if (!data.ok) throw new Error(data.error || 'Slack API error');
		return data as any;
	}

	async *paginate(urlBase: string) {
		let cursor = '';
		while (true) {
			const sep = urlBase.includes('?') ? '&' : '?';
			const url = cursor
				? `${urlBase}${sep}cursor=${encodeURIComponent(cursor)}`
				: urlBase;
			const page = await this.get<any>(url);
			yield page;
			const next = page.response_metadata?.next_cursor;
			if (!next) break;
			cursor = next;
		}
	}

	async authTest(): Promise<string> {
		const data = await this.get<{ user_id: string }>(
			'https://slack.com/api/auth.test'
		);
		return (data as any).user_id as string;
	}

	async listConversations(limit: number): Promise<Channel[]> {
		const types = ['public_channel', 'private_channel', 'im', 'mpim'].join(
			','
		);
		const out: Channel[] = [];
		for await (const page of this.paginate(
			`https://slack.com/api/conversations.list?limit=200&types=${types}`
		)) {
			for (const c of page.channels || []) {
				const priority = c.is_im ? 0 : c.is_mpim ? 2 : 1;
				out.push({
					id: c.id,
					name: c.name,
					is_im: c.is_im,
					is_mpim: c.is_mpim,
					latest: c.latest?.ts
						? Number(c.latest.ts)
						: c.updated
						? Number(c.updated)
						: 0,
					priority,
				});
			}
		}
		out.sort(
			(a, b) =>
				a.priority - b.priority || (b.latest || 0) - (a.latest || 0)
		);
		return out.slice(0, limit);
	}
}
