import type {
	Wiki,
	WikiAttachment,
	WikiNode,
	WikiPage,
} from "../../model/wiki.type";
import type {
	WikiAttachmentPayload,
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

export function toWikiAttachment(p: WikiAttachmentPayload): WikiAttachment {
	return {
		id: p.id,
		wikiId: p.wiki_id,
		name: p.name,
		contentType: p.content_type,
		size: p.size,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}
