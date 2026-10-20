import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	createContactApi,
	deleteContactApi,
	deleteContactPhotoApi,
	exportContactsApi,
	getContactApi,
	importContactsApi,
	type ListContactsParams,
	listBirthdaysApi,
	listContactsApi,
	listContactTagsApi,
	replaceContactApi,
	setContactPhotoApi,
} from "../api/contact-api";
import type { Contact, ContactFields } from "../model/contact.type";

/** Книга личная, сотни записей: страница по 200 — обычно вся книга сразу. */
const PAGE_SIZE = 200;

export const contactKeys = {
	all: ["contacts"] as const,
	lists: () => [...contactKeys.all, "list"] as const,
	list: (params: Omit<ListContactsParams, "page" | "limit">) =>
		[...contactKeys.lists(), params] as const,
	tags: () => [...contactKeys.all, "tags"] as const,
	birthdays: (from: string, to: string) =>
		[...contactKeys.all, "birthdays", from, to] as const,
	detail: (id: string) => [...contactKeys.all, "detail", id] as const,
};

export function useContactList(
	params: Omit<ListContactsParams, "page" | "limit">,
) {
	return useInfiniteQuery({
		queryKey: contactKeys.list(params),
		queryFn: ({ pageParam }) =>
			listContactsApi({ ...params, page: pageParam, limit: PAGE_SIZE }),
		initialPageParam: 1,
		getNextPageParam: (last) =>
			last.pagination.page < last.pagination.totalPages
				? last.pagination.page + 1
				: undefined,
		// поиск по мере набора: старый результат остаётся на экране, пока
		// не пришёл новый, — список не мигает пустотой
		placeholderData: (previous) => previous,
	});
}

export function useContact(id: string) {
	return useQuery({
		queryKey: contactKeys.detail(id),
		queryFn: () => getContactApi(id),
	});
}

export function useContactTags() {
	return useQuery({
		queryKey: contactKeys.tags(),
		queryFn: listContactTagsApi,
	});
}

export function useBirthdays(from: string, to: string) {
	return useQuery({
		queryKey: contactKeys.birthdays(from, to),
		queryFn: () => listBirthdaysApi(from, to),
	});
}

export function useContactMutations() {
	const queryClient = useQueryClient();

	/** Ответ сервера — в карточку, а списки, теги и календарь перечитываются. */
	const saved = (contact: Contact) => {
		queryClient.setQueryData(contactKeys.detail(contact.id), contact);
		queryClient.invalidateQueries({ queryKey: contactKeys.lists() });
		queryClient.invalidateQueries({ queryKey: contactKeys.tags() });
		queryClient.invalidateQueries({
			queryKey: [...contactKeys.all, "birthdays"],
		});
	};

	const createContact = useMutation({
		mutationFn: (fields: ContactFields) => createContactApi(fields),
		onSuccess: saved,
	});

	const replaceContact = useMutation({
		mutationFn: ({ id, fields }: { id: string; fields: ContactFields }) =>
			replaceContactApi(id, fields),
		onSuccess: saved,
	});

	const deleteContact = useMutation({
		mutationFn: (id: string) => deleteContactApi(id),
		onSuccess: (_, id) => {
			queryClient.removeQueries({ queryKey: contactKeys.detail(id) });
			queryClient.invalidateQueries({ queryKey: contactKeys.all });
		},
	});

	const setPhoto = useMutation({
		mutationFn: ({ id, photo }: { id: string; photo: Blob }) =>
			setContactPhotoApi(id, photo),
		onSuccess: saved,
	});

	const deletePhoto = useMutation({
		mutationFn: (id: string) => deleteContactPhotoApi(id),
		onSuccess: (_, id) => {
			const current = queryClient.getQueryData<Contact>(contactKeys.detail(id));
			if (current) saved({ ...current, photoVersion: 0 });
		},
	});

	const exportContacts = useMutation({
		mutationFn: () => exportContactsApi(),
	});

	/** Книга заменена целиком — устарело всё, что о ней известно. */
	const importContacts = useMutation({
		mutationFn: (file: File) =>
			importContactsApi(file, Intl.DateTimeFormat().resolvedOptions().timeZone),
		onSuccess: () => {
			queryClient.removeQueries({ queryKey: [...contactKeys.all, "detail"] });
			queryClient.invalidateQueries({ queryKey: contactKeys.all });
		},
	});

	return {
		createContact,
		replaceContact,
		deleteContact,
		setPhoto,
		deletePhoto,
		exportContacts,
		importContacts,
	};
}
