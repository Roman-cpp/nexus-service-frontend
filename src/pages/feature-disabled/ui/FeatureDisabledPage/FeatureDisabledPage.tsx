import { Link } from "react-router";
import { AuthNotice, AuthShell } from "@/shared/ui-kit/layout";
import s from "./FeatureDisabledPage.module.css";

/**
 * Заглушка для временно выключенных гостевых экранов — регистрации и
 * восстановления пароля. Роутер перенаправляет их сюда, сами страницы
 * остаются в коде, чтобы вернуть их одной правкой маршрутов.
 */
export function FeatureDisabledPage() {
	return (
		<AuthShell
			title="Функционал отключён"
			subtitle="Эта возможность временно недоступна"
			footer={
				<>
					Уже есть аккаунт?{" "}
					<Link className={s.link} to="/login">
						Войти
					</Link>
				</>
			}
		>
			<AuthNotice>
				В данный момент этот функционал отключён. Попробуйте позже или
				обратитесь к администратору.
			</AuthNotice>
		</AuthShell>
	);
}
