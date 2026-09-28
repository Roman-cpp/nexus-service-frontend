import { useState } from "react";
import { useAdminUsers } from "@/entities/admin-user";
import { CreateUserModal } from "@/features/admin-user/create-user";
import { UsersTable } from "@/widgets/users-table";
import s from "./AdminUsersPage.module.css";

/**
 * Админка: все пользователи платформы и заведение новых. Доступна только
 * модератору — маршрут закрыт moderatorLoader'ом, ручки — ролью на бэкенде.
 */
export function AdminUsersPage() {
	const { users, isUsersLoading, isUsersError, createUser, isCreating } =
		useAdminUsers();
	const [createOpen, setCreateOpen] = useState(false);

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

			{isUsersError ? (
				<p className={s.state}>Не удалось загрузить пользователей.</p>
			) : isUsersLoading ? (
				<p className={s.state}>Загрузка…</p>
			) : (
				<UsersTable users={users} />
			)}

			<CreateUserModal
				open={createOpen}
				isPending={isCreating}
				onSubmit={createUser}
				onClose={() => setCreateOpen(false)}
			/>
		</div>
	);
}
