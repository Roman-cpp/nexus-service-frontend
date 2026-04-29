import { useState } from "react";
import { useNavigate } from "react-router";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import { selectUser } from "@/core/auth/store/useSessionStore.selectors";
import { actionClearSession } from "@/core/auth/store/useSessionStore.actions";
import { logoutApi } from "@/core/auth/api/logout-api";
import s from "./ProfilePage.module.css";
import type { User } from "@/core/auth/model/user.type";

const ROLE_LABEL: Record<string, string> = {
	admin: "Администратор",
	trader: "Трейдер",
};

function getInitials(name: string): string {
	return name
		.split(" ")
		.slice(0, 2)
		.map((w) => w[0])
		.join("")
		.toUpperCase();
}

export function ProfilePage() {
	//const user = useSessionStore(selectUser);

  const user: User = {
    id: "dff",
    email: "dfdf",
    name: 'dfdf',
    role: "admin",
  }
	const clearSession = useSessionStore(actionClearSession);
	const navigate = useNavigate();
	const [loggingOut, setLoggingOut] = useState(false);

	const handleLogout = async () => {
		setLoggingOut(true);
		try {
			await logoutApi();
		} finally {
			clearSession();
			navigate("/login", { replace: true });
		}
	};

	if (!user) return null;

	return (
		<>
			<div className={s.sectionLabel}>Профиль</div>

			<div className={s.avatarCard}>
				<div className={s.avatar}>{getInitials(user.name)}</div>
				<div className={s.avatarInfo}>
					<div className={s.avatarName}>{user.name}</div>
					<div className={s.avatarEmail}>{user.email}</div>
				</div>
				<span className={s.roleBadge}>{ROLE_LABEL[user.role] ?? user.role}</span>
			</div>

			<div className={s.sectionLabel}>Данные аккаунта</div>

			<div className={s.card}>
				<Field label="Имя" value={user.name} />
				<Field label="Электронная почта" value={user.email} />
				<Field label="Роль" value={ROLE_LABEL[user.role] ?? user.role} />
				<Field label="ID пользователя" value={user.id} mono />
			</div>

			<div className={s.sectionLabel}>Действия</div>

			<div className={s.card}>
				<div className={s.dangerRow}>
					<div className={s.dangerText}>
						<div className={s.dangerTitle}>Выйти из аккаунта</div>
						<div className={s.dangerSub}>Завершить текущую сессию</div>
					</div>
					<button
						className={s.logoutBtn}
						onClick={handleLogout}
						disabled={loggingOut}
					>
						{loggingOut ? "Выход…" : "Выйти"}
					</button>
				</div>
			</div>
		</>
	);
}

interface FieldProps {
	label: string;
	value: string;
	mono?: boolean;
}

function Field({ label, value, mono }: FieldProps) {
	return (
		<div className={s.field}>
			<span className={s.fieldLabel}>{label}</span>
			<span className={`${s.fieldValue} ${mono ? s.fieldValueMono : ""}`}>
				{value}
			</span>
		</div>
	);
}
