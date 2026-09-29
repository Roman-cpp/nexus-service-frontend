import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAdminUserApi } from "../api/create-admin-user-api";
import {
	deleteAdminUserApi,
	purgeAdminUserApi,
	restoreAdminUserApi,
} from "../api/delete-admin-user-api";
import { listAdminUsersApi } from "../api/list-admin-users-api";
import type { CreateAdminUserDTO } from "../model/admin-user.dto";
import type { AdminUserStatus } from "../model/admin-user.type";

// Таблица фильтрует, сортирует и листает на клиенте, поэтому список берётся
// целиком — одним запросом с максимальным лимитом бэкенда. Когда
// пользователей станет больше, таблицу надо перевести на серверную
// пагинацию: ?q, limit и offset бэкенд уже принимает.
const LIST_LIMIT = 200;

export const adminUserKeys = {
	all: ["admin-users"] as const,
	lists: () => [...adminUserKeys.all, "list"] as const,
	list: (status: AdminUserStatus) =>
		[...adminUserKeys.lists(), status] as const,
};

export const useAdminUsers = (status: AdminUserStatus = "active") => {
	const queryClient = useQueryClient();

	const list = useQuery({
		queryKey: adminUserKeys.list(status),
		queryFn: async () =>
			(await listAdminUsersApi({ status, limit: LIST_LIMIT })).data,
	});

	// Удаление и восстановление перекладывают аккаунт между списками —
	// сбрасываются оба.
	const invalidateLists = () =>
		queryClient.invalidateQueries({ queryKey: adminUserKeys.lists() });

	// Без тостов: ошибку и временный пароль показывает сам диалог создания —
	// пароль нельзя спрятать во всплывашку, которая исчезнет сама.
	const createUser = useMutation({
		mutationFn: async (dto: CreateAdminUserDTO) =>
			(await createAdminUserApi(dto)).data,
		onSuccess: invalidateLists,
	});

	const deleteUser = useMutation({
		mutationFn: async (id: string) => (await deleteAdminUserApi(id)).data,
		onSuccess: invalidateLists,
	});

	const restoreUser = useMutation({
		mutationFn: async (id: string) => (await restoreAdminUserApi(id)).data,
		onSuccess: invalidateLists,
	});

	const purgeUser = useMutation({
		mutationFn: purgeAdminUserApi,
		onSuccess: invalidateLists,
	});

	return {
		users: list.data?.users ?? [],
		total: list.data?.total ?? 0,

		isUsersLoading: list.isLoading,
		isUsersError: list.isError,

		createUser: createUser.mutateAsync,
		isCreating: createUser.isPending,

		deleteUser: deleteUser.mutateAsync,
		isDeleting: deleteUser.isPending,

		restoreUser: restoreUser.mutateAsync,
		isRestoring: restoreUser.isPending,

		purgeUser: purgeUser.mutateAsync,
		isPurging: purgeUser.isPending,
	};
};
