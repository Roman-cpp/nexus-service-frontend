import { createColumnHelper } from "@tanstack/react-table";
import { type AdminUser, USER_ROLE_LABEL } from "@/entities/admin-user";
import s from "../UsersTable/UsersTable.module.css";

const DATE_FORMAT = new Intl.DateTimeFormat("ru-RU", {
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
});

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
	if (user.mustChangePassword)
		return { label: "Ждёт смены пароля", className: s.badgeNeutral };
	if (!user.emailVerified)
		return { label: "Почта не подтверждена", className: s.badgeNeutral };
	return { label: "Активен", className: s.badgeOk };
}

const column = createColumnHelper<AdminUser>();

export const USERS_COLUMNS = [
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
			const status = userStatus(row.original);
			return (
				<span className={`${s.badge} ${status.className}`}>{status.label}</span>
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
	column.accessor("createdAt", {
		header: "Регистрация",
		// ISO-строки сравниваются лексикографически так же, как даты.
		sortingFn: "text",
		cell: ({ getValue }) => DATE_FORMAT.format(new Date(getValue())),
	}),
];
