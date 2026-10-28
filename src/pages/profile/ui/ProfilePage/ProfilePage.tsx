import { useState } from "react";
import { useNavigate } from "react-router";
import { logoutApi } from "@/core/auth/api/logout-api";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import {
	actionClearSession,
	actionSetUser,
} from "@/core/auth/store/useSessionStore.actions";
import { selectUser } from "@/core/auth/store/useSessionStore.selectors";
import { TwoFactorSettings } from "@/features/auth/two-factor";
import { PushSettings } from "@/features/push-notifications";
import { QrScanButton } from "@/widgets/qr-scanner";
import {
	SettingRow,
	SettingsCard,
	settingsStyles as st,
} from "../settings/Settings";
import s from "./ProfilePage.module.css";

export function ProfilePage() {
	const user = useSessionStore(selectUser);

	const clearSession = useSessionStore(actionClearSession);
	const setUser = useSessionStore(actionSetUser);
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
			<div className={st.sectionLabel}>Профиль</div>

			<div className={s.avatarCard}>
				<div className={s.avatar}>{user.firstName}</div>
				<div className={s.avatarInfo}>
					<div className={s.avatarName}>{user.firstName}</div>
					<div className={s.avatarEmail}>{user.email}</div>
				</div>
			</div>

			<SettingsCard label="Данные аккаунта">
				<Field label="Имя" value={user.firstName} />
				<Field label="Электронная почта" value={user.email} />
			</SettingsCard>

			<SettingsCard label="Безопасность">
				<SettingRow
					title="Подтверждение входа по коду"
					sub={
						user.twoFactorEnabled
							? "Включено: при входе запрашивается код из письма"
							: "Выключено: вход защищён только паролем"
					}
				>
					<TwoFactorSettings
						user={user}
						onUserChange={setUser}
						buttonClassName={st.actionBtn}
					/>
				</SettingRow>
			</SettingsCard>

			<SettingsCard label="QR-код">
				<SettingRow
					title="Сканер QR-кодов"
					sub="Подтвердить вход на компьютере или открыть ссылку из QR"
				>
					<QrScanButton className={st.actionBtn} />
				</SettingRow>
			</SettingsCard>

			{/* устройство, а не раздел: напоминания мероприятий и дней рождения
			    приходят сюда, разделы на это только ссылаются */}
			<SettingsCard label="Уведомления">
				<PushSettings
					rowClassName={st.row}
					textClassName={st.rowText}
					titleClassName={st.rowTitle}
					subClassName={st.rowSub}
					buttonClassName={st.actionBtn}
				/>
			</SettingsCard>

			<SettingsCard label="Действия">
				<div className={s.dangerRow}>
					<div className={s.dangerText}>
						<div className={s.dangerTitle}>Выйти из аккаунта</div>
						<div className={s.dangerSub}>Завершить текущую сессию</div>
					</div>
					<button
						type="button"
						className={s.logoutBtn}
						onClick={handleLogout}
						disabled={loggingOut}
					>
						{loggingOut ? "Выход…" : "Выйти"}
					</button>
				</div>
			</SettingsCard>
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
