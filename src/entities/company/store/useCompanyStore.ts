import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	addInteractionApi,
	createCompanyApi,
	deleteCompanyApi,
	deleteCompanyLogoApi,
	deleteInteractionApi,
	getCompanyApi,
	type ListCompaniesParams,
	listCompaniesApi,
	listCompanyTagsApi,
	listInteractionsApi,
	replaceCompanyApi,
	replaceInteractionApi,
	setCompanyLogoApi,
} from "../api/company-api";
import type { CompanyFields, InteractionFields } from "../model/company.type";

const PAGE_SIZE = 200;
const INTERACTIONS_PAGE = 50;

export const companyKeys = {
	all: ["companies"] as const,
	lists: () => [...companyKeys.all, "list"] as const,
	list: (params: Omit<ListCompaniesParams, "page" | "limit">) =>
		[...companyKeys.lists(), params] as const,
	tags: () => [...companyKeys.all, "tags"] as const,
	detail: (id: string) => [...companyKeys.all, "detail", id] as const,
	interactions: (id: string) =>
		[...companyKeys.all, "interactions", id] as const,
};

export function useCompanyList(
	params: Omit<ListCompaniesParams, "page" | "limit">,
) {
	return useInfiniteQuery({
		queryKey: companyKeys.list(params),
		queryFn: ({ pageParam }) =>
			listCompaniesApi({ ...params, page: pageParam, limit: PAGE_SIZE }),
		initialPageParam: 1,
		getNextPageParam: (last) =>
			last.pagination.page < last.pagination.totalPages
				? last.pagination.page + 1
				: undefined,
		placeholderData: (previous) => previous,
	});
}

/** Все названия компаний — подсказки поля «Компания» в форме контакта. */
export function useCompanyNames() {
	return useQuery({
		queryKey: companyKeys.list({}),
		queryFn: () => listCompaniesApi({ limit: PAGE_SIZE }),
		select: (page) => page.data.map((c) => c.name),
	});
}

export function useCompany(id: string) {
	return useQuery({
		queryKey: companyKeys.detail(id),
		queryFn: () => getCompanyApi(id),
	});
}

export function useCompanyTags() {
	return useQuery({
		queryKey: companyKeys.tags(),
		queryFn: listCompanyTagsApi,
	});
}

export function useInteractions(companyId: string) {
	return useInfiniteQuery({
		queryKey: companyKeys.interactions(companyId),
		queryFn: ({ pageParam }) =>
			listInteractionsApi(companyId, pageParam, INTERACTIONS_PAGE),
		initialPageParam: 1,
		getNextPageParam: (last) =>
			last.pagination.page < last.pagination.totalPages
				? last.pagination.page + 1
				: undefined,
	});
}

/**
 * Мутации компаний. Контакты, у которых меняется подпись компании, сбрасывает
 * вызывающий: сущность о контактах не знает.
 */
export function useCompanyMutations() {
	const queryClient = useQueryClient();
	const refresh = (id?: string) => {
		queryClient.invalidateQueries({ queryKey: companyKeys.lists() });
		queryClient.invalidateQueries({ queryKey: companyKeys.tags() });
		if (id) queryClient.invalidateQueries({ queryKey: companyKeys.detail(id) });
	};

	const createCompany = useMutation({
		mutationFn: (fields: CompanyFields) => createCompanyApi(fields),
		onSuccess: () => refresh(),
	});
	const replaceCompany = useMutation({
		mutationFn: ({ id, fields }: { id: string; fields: CompanyFields }) =>
			replaceCompanyApi(id, fields),
		onSuccess: (c) => refresh(c.id),
	});
	const deleteCompany = useMutation({
		mutationFn: (id: string) => deleteCompanyApi(id),
		onSuccess: (_, id) => {
			queryClient.removeQueries({ queryKey: companyKeys.detail(id) });
			refresh();
		},
	});
	const setLogo = useMutation({
		mutationFn: ({ id, logo }: { id: string; logo: Blob }) =>
			setCompanyLogoApi(id, logo),
		onSuccess: (c) => refresh(c.id),
	});
	const deleteLogo = useMutation({
		mutationFn: (id: string) => deleteCompanyLogoApi(id),
		onSuccess: (_, id) => refresh(id),
	});

	const refreshInteractions = (companyId: string) =>
		queryClient.invalidateQueries({
			queryKey: companyKeys.interactions(companyId),
		});
	const addInteraction = useMutation({
		mutationFn: ({
			companyId,
			fields,
		}: {
			companyId: string;
			fields: InteractionFields;
		}) => addInteractionApi(companyId, fields),
		onSuccess: (_, { companyId }) => refreshInteractions(companyId),
	});
	const replaceInteraction = useMutation({
		mutationFn: ({
			companyId,
			id,
			fields,
		}: {
			companyId: string;
			id: string;
			fields: InteractionFields;
		}) => replaceInteractionApi(companyId, id, fields),
		onSuccess: (_, { companyId }) => refreshInteractions(companyId),
	});
	const deleteInteraction = useMutation({
		mutationFn: ({ companyId, id }: { companyId: string; id: string }) =>
			deleteInteractionApi(companyId, id),
		onSuccess: (_, { companyId }) => refreshInteractions(companyId),
	});

	return {
		createCompany,
		replaceCompany,
		deleteCompany,
		setLogo,
		deleteLogo,
		addInteraction,
		replaceInteraction,
		deleteInteraction,
	};
}
