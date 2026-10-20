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
import { ExportBookmarksButton } from "@/features/bookmark/export-bookmarks";
import { ImportBookmarksButton } from "@/features/bookmark/import-bookmarks";
import {
	ExportContactsButton,
	ImportContactsButton,
} from "@/features/contact/contact-exchange";
import { DownloadArchiveButton } from "@/features/fileshare";
import { PushSettings } from "@/features/push-notifications";
import { DownloadWikiButton } from "@/features/wiki/download-archive";
import { QrScanButton } from "@/widgets/qr-scanner";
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
			<div className={s.sectionLabel}>Профиль</div>

			<div className={s.avatarCard}>
				<div className={s.avatar}>{user.firstName}</div>
				<div className={s.avatarInfo}>
					<div className={s.avatarName}>{user.firstName}</div>
					<div className={s.avatarEmail}>{user.email}</div>
				</div>
			</div>

			<div className={s.sectionLabel}>Данные аккаунта</div>

			<div className={s.card}>
				<Field label="Имя" value={user.firstName} />
				<Field label="Электронная почта" value={user.email} />
			</div>

			<div className={s.sectionLabel}>Безопасность</div>

			<div className={s.card}>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Подтверждение входа по коду</div>
						<div className={s.rowSub}>
							{user.twoFactorEnabled
								? "Включено: при входе запрашивается код из письма"
								: "Выключено: вход защищён только паролем"}
						</div>
					</div>
					<TwoFactorSettings
						user={user}
						onUserChange={setUser}
						buttonClassName={s.actionBtn}
					/>
				</div>
			</div>

			<div className={s.sectionLabel}>QR-код</div>

			<div className={s.card}>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Сканер QR-кодов</div>
						<div className={s.rowSub}>
							Подтвердить вход на компьютере или открыть ссылку из QR
						</div>
					</div>
					<QrScanButton className={s.actionBtn} />
				</div>
			</div>

			<div className={s.sectionLabel}>Уведомления</div>

			<div className={s.card}>
				<PushSettings
					rowClassName={s.row}
					textClassName={s.rowText}
					titleClassName={s.rowTitle}
					subClassName={s.rowSub}
					buttonClassName={s.actionBtn}
				/>
			</div>

			<div className={s.sectionLabel}>Закладки</div>

			<div className={s.card}>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Импорт из JSON</div>
						<div className={s.rowSub}>
							Загрузить закладки из ранее экспортированного файла
						</div>
					</div>
					<ImportBookmarksButton className={s.actionBtn} />
				</div>
			</div>

			<div className={s.sectionLabel}>Контакты</div>

			<div className={s.card}>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Выгрузка в vCard</div>
						<div className={s.rowSub}>
							Вся книга одним файлом .vcf — с фото, метками и напоминаниями; его
							понимают и телефоны
						</div>
					</div>
					<ExportContactsButton className={s.actionBtn} />
				</div>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Загрузка из vCard</div>
						<div className={s.rowSub}>
							Заменяет книгу целиком: останутся ровно контакты из файла,
							остальные удалятся
						</div>
					</div>
					<ImportContactsButton className={s.actionBtn} />
				</div>
			</div>

			<div className={s.sectionLabel}>Выгрузка</div>

			<div className={s.card}>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Закладки</div>
						<div className={s.rowSub}>
							Все закладки и каталоги одним файлом JSON — его можно загрузить
							обратно в разделе «Закладки» выше
						</div>
					</div>
					<ExportBookmarksButton className={s.actionBtn} />
				</div>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Диск</div>
						<div className={s.rowSub}>
							Все файлы из всех каталогов одним ZIP-архивом, с папками
						</div>
					</div>
					<DownloadArchiveButton className={s.actionBtn} />
				</div>
				<div className={s.row}>
					<div className={s.rowText}>
						<div className={s.rowTitle}>Вики</div>
						<div className={s.rowSub}>
							Все вики одним ZIP, папка на каждую — любую папку можно открыть в
							Obsidian как хранилище
						</div>
					</div>
					<DownloadWikiButton className={s.actionBtn} />
				</div>
			</div>

			<div className={s.sectionLabel}>Действия</div>

			<div className={s.card}>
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
