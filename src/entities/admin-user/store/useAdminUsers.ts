import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAdminUserApi } from "../api/create-admin-user-api";
import { listAdminUsersApi } from "../api/list-admin-users-api";
import type { CreateAdminUserDTO } from "../model/admin-user.dto";

// Таблица фильтрует, сортирует и листает на клиенте, поэтому список берётся
// целиком — одним запросом с максимальным лимитом бэкенда. Когда
// пользователей станет больше, таблицу надо перевести на серверную
// пагинацию: ?q, limit и offset бэкенд уже принимает.
const LIST_LIMIT = 200;

export const adminUserKeys = {
	all: ["admin-users"] as const,
	lists: () => [...adminUserKeys.all, "list"] as const,
	list: () => [...adminUserKeys.lists()] as const,
};

export const useAdminUsers = () => {
	const queryClient = useQueryClient();

	const list = useQuery({
		queryKey: adminUserKeys.list(),
		queryFn: async () => (await listAdminUsersApi({ limit: LIST_LIMIT })).data,
	});

	// Без тостов: ошибку и временный пароль показывает сам диалог создания —
	// пароль нельзя спрятать во всплывашку, которая исчезнет сама.
	const createUser = useMutation({
		mutationFn: async (dto: CreateAdminUserDTO) =>
			(await createAdminUserApi(dto)).data,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: adminUserKeys.lists() });
		},
	});

	return {
		users: list.data?.users ?? [],
		total: list.data?.total ?? 0,

		isUsersLoading: list.isLoading,
		isUsersError: list.isError,

		createUser: createUser.mutateAsync,
		isCreating: createUser.isPending,
	};
};
