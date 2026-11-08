import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import {
	deleteWikiAttachmentApi,
	getWikiAttachmentsQuotaApi,
	listWikiAttachmentsApi,
	renameWikiAttachmentApi,
	uploadWikiAttachmentApi,
} from "../api/attachments-api";
import { createWikiPageApi } from "../api/create-wiki-page-api";
import { deleteWikiPageApi } from "../api/delete-wiki-page-api";
import { getWikiPageApi } from "../api/get-wiki-page-api";
import { getWikiTreeApi } from "../api/get-wiki-tree-api";
import { importWikiArchiveApi } from "../api/import-wiki-archive-api";
import { moveWikiPageApi } from "../api/move-wiki-page-api";
import { updateWikiPageApi } from "../api/update-wiki-page-api";
import {
	createWikiApi,
	deleteWikiApi,
	getWikiApi,
	listWikisApi,
	updateWikiApi,
} from "../api/wikis-api";
import type {
	CreateWikiDTO,
	CreateWikiPageDTO,
	MoveWikiPageDTO,
	UpdateWikiDTO,
	UpdateWikiPageDTO,
} from "../model/wiki.dto";
import type {
	Wiki,
	WikiAttachment,
	WikiNode,
	WikiPage,
} from "../model/wiki.type";

// Query Keys — иерархия: сущность → тип → параметры. Дерево и страницы —
// внутри своей вики: удаление вики сбрасывает их одним ключом.
export const wikiKeys = {
	all: ["wiki"] as const,
	lists: () => [...wikiKeys.all, "list"] as const,
	wikis: () => [...wikiKeys.all, "wiki"] as const,
	wiki: (wikiId: string) => [...wikiKeys.wikis(), wikiId] as const,
	info: (wikiId: string) => [...wikiKeys.wiki(wikiId), "info"] as const,
	tree: (wikiId: string) => [...wikiKeys.wiki(wikiId), "tree"] as const,
	pages: (wikiId: string) => [...wikiKeys.wiki(wikiId), "page"] as const,
	page: (wikiId: string, id: string) =>
		[...wikiKeys.pages(wikiId), id] as const,
	attachments: (wikiId: string) =>
		[...wikiKeys.wiki(wikiId), "attachments"] as const,
	quota: () => [...wikiKeys.all, "quota"] as const,
};

/** Все вики пользователя — для списка и переключателя. */
export function useWikis() {
	return useQuery({
		queryKey: wikiKeys.lists(),
		queryFn: listWikisApi,
	});
}

export function useWiki(wikiId: string) {
	return useQuery({
		queryKey: wikiKeys.info(wikiId),
		queryFn: () => getWikiApi(wikiId),
	});
}

/** Дерево целиком: оно же — навигация, крошки и соседние страницы. */
export function useWikiTree(wikiId: string) {
	return useQuery({
		queryKey: wikiKeys.tree(wikiId),
		queryFn: () => getWikiTreeApi(wikiId),
	});
}

export function useWikiPage(wikiId: string, id: string | undefined) {
	return useQuery({
		queryKey: wikiKeys.page(wikiId, id ?? ""),
		queryFn: () => getWikiPageApi(wikiId, id ?? ""),
		enabled: Boolean(id),
	});
}

/** Создание, правка и удаление самих вики. Ошибки полей разбирает форма. */
export function useWikiListMutations() {
	const queryClient = useQueryClient();

	const createWiki = useMutation({
		mutationFn: (dto: CreateWikiDTO) => createWikiApi(dto),
		onSuccess: (wiki) => {
			queryClient.setQueryData(wikiKeys.info(wiki.id), wiki);
			queryClient.invalidateQueries({ queryKey: wikiKeys.lists() });
		},
	});

	const updateWiki = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateWikiDTO }) =>
			updateWikiApi(id, dto),
		onSuccess: (wiki) => {
			queryClient.setQueryData<Wiki[]>(wikiKeys.lists(), (list) =>
				list?.map((w) => (w.id === wiki.id ? wiki : w)),
			);
			queryClient.setQueryData(wikiKeys.info(wiki.id), wiki);
			// порядок списка — по названию, и переименование мог его сменить
			queryClient.invalidateQueries({ queryKey: wikiKeys.lists() });
		},
	});

	const deleteWiki = useMutation({
		mutationFn: (id: string) => deleteWikiApi(id),
		onSuccess: (_, id) => {
			queryClient.removeQueries({ queryKey: wikiKeys.wiki(id) });
			queryClient.setQueryData<Wiki[]>(wikiKeys.lists(), (list) =>
				list?.filter((w) => w.id !== id),
			);
			// картинки удалённой вики освободили место
			queryClient.invalidateQueries({ queryKey: wikiKeys.quota() });
		},
		onError: () =>
			toast({ title: "Не удалось удалить вики", variant: "error" }),
	});

	/** Ошибки (не ZIP, нет страниц, слишком большой) разбирает диалог. */
	const importWiki = useMutation({
		mutationFn: ({ file, name }: { file: File; name?: string }) =>
			importWikiArchiveApi(file, name),
		onSuccess: (result) => {
			for (const wiki of result.wikis) {
				queryClient.setQueryData(wikiKeys.info(wiki.id), wiki);
			}
			queryClient.invalidateQueries({ queryKey: wikiKeys.lists() });
			queryClient.invalidateQueries({ queryKey: wikiKeys.quota() });
		},
	});

	return { createWiki, updateWiki, deleteWiki, importWiki };
}

function toNode(page: WikiPage): WikiNode {
	return {
		id: page.id,
		parentId: page.parentId,
		title: page.title,
		position: page.position,
		updatedAt: page.updatedAt,
	};
}

/**
 * Мутации страниц одной вики. Ошибки создания, правки и переименования
 * разбирает вызывающий: ему показывать их у поля (занятое название) или
 * плашкой (VERSION_CONFLICT). Перенос и удаление ошибок полей не дают —
 * тост здесь.
 */
export function useWikiMutations(wikiId: string) {
	const queryClient = useQueryClient();

	/** Узел в кеше дерева — сразу, без перезапроса: дерево не мигает. */
	const upsertNode = (page: WikiPage) => {
		queryClient.setQueryData<WikiNode[]>(wikiKeys.tree(wikiId), (nodes) => {
			if (!nodes) return nodes;
			const node = toNode(page);
			return nodes.some((n) => n.id === node.id)
				? nodes.map((n) => (n.id === node.id ? node : n))
				: [...nodes, node];
		});
	};

	// счётчик страниц в списке вики меняется от создания и удаления
	const invalidateCounts = () =>
		queryClient.invalidateQueries({ queryKey: wikiKeys.lists() });

	const createPage = useMutation({
		mutationFn: (dto: CreateWikiPageDTO) => createWikiPageApi(wikiId, dto),
		onSuccess: (page) => {
			queryClient.setQueryData(wikiKeys.page(wikiId, page.id), page);
			upsertNode(page);
			invalidateCounts();
		},
	});

	const updatePage = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateWikiPageDTO }) =>
			updateWikiPageApi(wikiId, id, dto),
		onSuccess: (page) => {
			queryClient.setQueryData(wikiKeys.page(wikiId, page.id), page);
			upsertNode(page);
		},
	});

	/**
	 * Переименование из дерева: версии в дереве нет, поэтому страница
	 * перечитывается — и правка уходит с её текущей версией. Открытый на
	 * правку текст это не затрагивает: сохранение страницы сверяет текст, а не
	 * название (см. widgets/wiki, WikiPageView).
	 */
	const renamePage = useMutation({
		mutationFn: async ({ id, title }: { id: string; title: string }) => {
			const page = await queryClient.fetchQuery({
				queryKey: wikiKeys.page(wikiId, id),
				queryFn: () => getWikiPageApi(wikiId, id),
				staleTime: 0,
			});
			return updateWikiPageApi(wikiId, id, { version: page.version, title });
		},
		onSuccess: (page) => {
			queryClient.setQueryData(wikiKeys.page(wikiId, page.id), page);
			upsertNode(page);
		},
	});

	/** Перенос меняет позиции соседей — их проще перечитать с сервера. */
	const movePage = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: MoveWikiPageDTO }) =>
			moveWikiPageApi(wikiId, id, dto),
		onSuccess: (page) => {
			queryClient.setQueryData(wikiKeys.page(wikiId, page.id), page);
			queryClient.invalidateQueries({ queryKey: wikiKeys.tree(wikiId) });
		},
		onError: () =>
			toast({ title: "Не удалось перенести страницу", variant: "error" }),
	});

	const deletePage = useMutation({
		mutationFn: ({ id, recursive }: { id: string; recursive: boolean }) =>
			deleteWikiPageApi(wikiId, id, recursive),
		onSuccess: (_, { id }) => {
			// вместе со страницей ушли вложенные — какие, знает дерево в кеше.
			// Чужие страницы не трогаем: открытая рядом перезапросилась бы.
			const nodes =
				queryClient.getQueryData<WikiNode[]>(wikiKeys.tree(wikiId)) ?? [];
			const gone = new Set([id]);
			for (let grew = true; grew; ) {
				grew = false;
				for (const n of nodes) {
					if (n.parentId && gone.has(n.parentId) && !gone.has(n.id)) {
						gone.add(n.id);
						grew = true;
					}
				}
			}
			for (const pageId of gone) {
				queryClient.removeQueries({ queryKey: wikiKeys.page(wikiId, pageId) });
			}
			queryClient.setQueryData<WikiNode[]>(wikiKeys.tree(wikiId), (list) =>
				list?.filter((n) => !gone.has(n.id)),
			);
			queryClient.invalidateQueries({ queryKey: wikiKeys.tree(wikiId) });
			invalidateCounts();
		},
		onError: () =>
			toast({ title: "Не удалось удалить страницу", variant: "error" }),
	});

	return { createPage, updatePage, renamePage, movePage, deletePage };
}

/** Картинки вики — для статьи, редактора и окна «Картинки». */
export function useWikiAttachments(wikiId: string) {
	return useQuery({
		queryKey: wikiKeys.attachments(wikiId),
		queryFn: () => listWikiAttachmentsApi(wikiId),
	});
}

/** Место под картинки — одно на все вики. */
export function useWikiAttachmentsQuota(enabled = true) {
	return useQuery({
		queryKey: wikiKeys.quota(),
		queryFn: getWikiAttachmentsQuotaApi,
		enabled,
	});
}

/**
 * Загрузка, переименование и удаление картинок. Ошибки разбирает
 * вызывающий: занятое имя — у поля, квоту и размер — тостом с причиной.
 */
export function useWikiAttachmentMutations(wikiId: string) {
	const queryClient = useQueryClient();

	const put = (attachment: WikiAttachment) =>
		queryClient.setQueryData<WikiAttachment[]>(
			wikiKeys.attachments(wikiId),
			(list) => {
				if (!list) return list;
				const rest = list.filter((a) => a.id !== attachment.id);
				return [...rest, attachment].sort((a, b) =>
					a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1,
				);
			},
		);

	const uploadAttachment = useMutation({
		mutationFn: (file: File) => uploadWikiAttachmentApi(wikiId, file),
		onSuccess: (attachment) => {
			put(attachment);
			queryClient.invalidateQueries({ queryKey: wikiKeys.attachments(wikiId) });
			queryClient.invalidateQueries({ queryKey: wikiKeys.quota() });
		},
	});

	const renameAttachment = useMutation({
		mutationFn: ({ id, name }: { id: string; name: string }) =>
			renameWikiAttachmentApi(wikiId, id, name),
		onSuccess: put,
	});

	const deleteAttachment = useMutation({
		mutationFn: (id: string) => deleteWikiAttachmentApi(wikiId, id),
		onSuccess: (_, id) => {
			queryClient.setQueryData<WikiAttachment[]>(
				wikiKeys.attachments(wikiId),
				(list) => list?.filter((a) => a.id !== id),
			);
			queryClient.invalidateQueries({ queryKey: wikiKeys.quota() });
		},
		onError: () =>
			toast({ title: "Не удалось удалить картинку", variant: "error" }),
	});

	return { uploadAttachment, renameAttachment, deleteAttachment };
}
