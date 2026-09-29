import { createColumnHelper } from "@tanstack/react-table";
import {
	type AdminUser,
	type AdminUserStatus,
	USER_ROLE_LABEL,
} from "@/entities/admin-user";
import s from "../UsersTable/UsersTable.module.css";

const DATE_FORMAT = new Intl.DateTimeFormat("ru-RU", {
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
});

const formatDate = (iso: string | null) =>
	iso ? DATE_FORMAT.format(new Date(iso)) : "—";

export function fullName(user: AdminUser): string {
	return [user.lastName, user.firstName, user.patronymic]
		.filter(Boolean)
		.join(" ");
}

/**
 * Статус выводится из флагов, а не хранится: «ждёт смены пароля» —
 * аккаунт заведён модератором, а владелец ещё ни разу не вошёл.
 */
function userStatus(user: AdminUser): { label: string; className: string } {
	if (user.deletedAt) return { label: "Удалён", className: s.badgeDanger };
	if (user.mustChangePassword)
		return { label: "Ждёт смены пароля", className: s.badgeNeutral };
	if (!user.emailVerified)
		return { label: "Почта не подтверждена", className: s.badgeNeutral };
	return { label: "Активен", className: s.badgeOk };
}

/** Действия над строкой. Что из них доступно, решает таблица. */
export interface UserActions {
	onDelete: (user: AdminUser) => void;
	onRestore: (user: AdminUser) => void;
	onPurge: (user: AdminUser) => void;
}

interface ColumnsOptions extends UserActions {
	status: AdminUserStatus;
	/** id вошедшего модератора: свой аккаунт из админки не удаляется. */
	currentUserId: string | null;
}

const column = createColumnHelper<AdminUser>();

export function usersColumns({
	status,
	currentUserId,
	onDelete,
	onRestore,
	onPurge,
}: ColumnsOptions) {
	// Те же правила, что на бэкенде (403 protected_account): модератор
	// не удаляет ни себя, ни других модераторов. Кнопки просто не рисуются.
	const deletable = (user: AdminUser) =>
		user.id !== currentUserId && user.role !== "moderator";

	const dates =
		status === "deleted"
			? [
					column.accessor("deletedAt", {
						header: "Удалён",
						sortingFn: "text",
						cell: ({ getValue }) => formatDate(getValue()),
					}),
					column.accessor("restoreAvailableUntil", {
						header: "Можно вернуть до",
						sortingFn: "text",
						cell: ({ getValue }) => formatDate(getValue()),
					}),
				]
			: [
					column.accessor("createdAt", {
						header: "Регистрация",
						// ISO-строки сравниваются лексикографически так же, как даты.
						sortingFn: "text",
						cell: ({ getValue }) => formatDate(getValue()),
					}),
				];

	return [
		// Одна колонка на ФИО и почту: сортируется по фамилии, а поиск
		// ищет по обоим полям через globalFilterFn в UsersTable.
		column.accessor(fullName, {
			id: "name",
			header: "Пользователь",
			cell: ({ row, getValue }) => (
				<div className={s.userCell}>
					<span className={s.userName}>{getValue()}</span>
					<span className={s.userEmail}>{row.original.email}</span>
				</div>
			),
		}),
		column.accessor("role", {
			header: "Роль",
			cell: ({ getValue }) => {
				const role = getValue();
				return (
					<span className={role === "moderator" ? s.on : s.muted}>
						{USER_ROLE_LABEL[role]}
					</span>
				);
			},
		}),
		column.accessor((user) => userStatus(user).label, {
			id: "status",
			header: "Статус",
			cell: ({ row }) => {
				const badge = userStatus(row.original);
				return (
					<span className={`${s.badge} ${badge.className}`}>{badge.label}</span>
				);
			},
		}),
		column.accessor("twoFactorEnabled", {
			header: "2FA",
			cell: ({ getValue }) => (
				<span className={getValue() ? s.on : s.off}>
					{getValue() ? "Вкл." : "Выкл."}
				</span>
			),
		}),
		...dates,
		column.display({
			id: "actions",
			header: "",
			cell: ({ row }) => {
				const user = row.original;
				if (status === "active") {
					return deletable(user) ? (
						<div className={s.actions}>
							<button
								type="button"
								className={`${s.actionBtn} ${s.actionDanger}`}
								onClick={() => onDelete(user)}
							>
								Удалить
							</button>
						</div>
					) : null;
				}
				return (
					<div className={s.actions}>
						<button
							type="button"
							className={s.actionBtn}
							onClick={() => onRestore(user)}
						>
							Восстановить
						</button>
						{deletable(user) && (
							<button
								type="button"
								className={`${s.actionBtn} ${s.actionDanger}`}
								onClick={() => onPurge(user)}
							>
								Удалить навсегда
							</button>
						)}
					</div>
				);
			},
		}),
	];
}
