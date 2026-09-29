import { useCallback, useState } from "react";
import { codeErrorMessage, selectUser, useSessionStore } from "@/core/auth";
import { toast } from "@/core/toast";
import {
	type AdminUser,
	type AdminUserStatus,
	useAdminUsers,
} from "@/entities/admin-user";
import { CreateUserModal } from "@/features/admin-user/create-user";
import { DeleteUserDialog } from "@/features/admin-user/delete-user";
import { UsersTable } from "@/widgets/users-table";
import s from "./AdminUsersPage.module.css";

const TABS: { status: AdminUserStatus; label: string }[] = [
	{ status: "active", label: "Активные" },
	{ status: "deleted", label: "Удалённые" },
];

const DATE_FORMAT = new Intl.DateTimeFormat("ru-RU", {
	day: "numeric",
	month: "long",
	year: "numeric",
});

type PendingDelete = { user: AdminUser; mode: "soft" | "permanent" } | null;

/**
 * Админка: все пользователи платформы, заведение новых и удаление.
 * Доступна только модератору — маршрут закрыт moderatorLoader'ом, ручки —
 * ролью на бэкенде.
 *
 * Удаление в два шага: «Удалить» во вкладке «Активные» отключает аккаунт,
 * а во вкладке «Удалённые» его можно вернуть или удалить навсегда.
 */
export function AdminUsersPage() {
	const [status, setStatus] = useState<AdminUserStatus>("active");
	const currentUserId = useSessionStore(selectUser)?.id ?? null;
	const {
		users,
		isUsersLoading,
		isUsersError,
		createUser,
		isCreating,
		deleteUser,
		isDeleting,
		restoreUser,
		purgeUser,
		isPurging,
	} = useAdminUsers(status);

	const [createOpen, setCreateOpen] = useState(false);
	const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);

	const onDelete = useCallback(
		(user: AdminUser) => setPendingDelete({ user, mode: "soft" }),
		[],
	);
	const onPurge = useCallback(
		(user: AdminUser) => setPendingDelete({ user, mode: "permanent" }),
		[],
	);
	const onRestore = useCallback(
		async (user: AdminUser) => {
			try {
				await restoreUser(user.id);
				toast({ title: `${user.email} восстановлен`, variant: "success" });
			} catch (err) {
				toast({
					title: "Не удалось восстановить",
					description: codeErrorMessage(err),
					variant: "error",
				});
			}
		},
		[restoreUser],
	);

	const confirmDelete = async (user: AdminUser) => {
		if (pendingDelete?.mode === "permanent") {
			await purgeUser(user.id);
			toast({ title: `${user.email} удалён навсегда`, variant: "success" });
			return;
		}
		const deleted = await deleteUser(user.id);
		toast({
			title: `${user.email} удалён`,
			description: deleted.restoreAvailableUntil
				? `Восстановить можно до ${DATE_FORMAT.format(new Date(deleted.restoreAvailableUntil))}.`
				: undefined,
			variant: "success",
		});
	};

	return (
		<div className={s.root}>
			<header className={s.header}>
				<div className={s.heading}>
					<h1 className={s.title}>Пользователи</h1>
					<p className={s.sub}>Все зарегистрированные аккаунты платформы</p>
				</div>
				<button
					type="button"
					className={s.createBtn}
					onClick={() => setCreateOpen(true)}
				>
					Создать пользователя
				</button>
			</header>

			<div className={s.tabs} role="tablist" aria-label="Список пользователей">
				{TABS.map((tab) => (
					<button
						key={tab.status}
						type="button"
						role="tab"
						aria-selected={tab.status === status}
						className={`${s.tab} ${tab.status === status ? s.tabActive : ""}`}
						onClick={() => setStatus(tab.status)}
					>
						{tab.label}
					</button>
				))}
			</div>

			{isUsersError ? (
				<p className={s.state}>Не удалось загрузить пользователей.</p>
			) : isUsersLoading ? (
				<p className={s.state}>Загрузка…</p>
			) : (
				<UsersTable
					// Сортировка и поиск у списков свои — таблица начинается заново.
					key={status}
					users={users}
					status={status}
					currentUserId={currentUserId}
					onDelete={onDelete}
					onRestore={onRestore}
					onPurge={onPurge}
				/>
			)}

			<CreateUserModal
				open={createOpen}
				isPending={isCreating}
				onSubmit={createUser}
				onClose={() => setCreateOpen(false)}
			/>

			<DeleteUserDialog
				user={pendingDelete?.user ?? null}
				mode={pendingDelete?.mode ?? "soft"}
				isPending={isDeleting || isPurging}
				onConfirm={confirmDelete}
				onClose={() => setPendingDelete(null)}
			/>
		</div>
	);
}
