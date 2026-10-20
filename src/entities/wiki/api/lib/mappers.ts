import type { Wiki, WikiNode, WikiPage } from "../../model/wiki.type";
import type {
	WikiNodePayload,
	WikiPagePayload,
	WikiPayload,
} from "../type/type";

export function toWiki(p: WikiPayload): Wiki {
	return {
		id: p.id,
		name: p.name,
		description: p.description,
		pagesCount: p.pages_count,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toWikiNode(p: WikiNodePayload): WikiNode {
	return {
		id: p.id,
		parentId: p.parent_id,
		title: p.title,
		position: p.position,
		updatedAt: p.updated_at,
	};
}

export function toWikiPage(p: WikiPagePayload): WikiPage {
	return {
		...toWikiNode(p),
		wikiId: p.wiki_id,
		content: p.content,
		version: p.version,
		createdAt: p.created_at,
	};
}
