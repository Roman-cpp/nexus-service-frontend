import { useParams } from "react-router";
import { QrLoginConfirm } from "@/features/auth/qr-confirm";
import { AuthShell } from "@/shared/ui-kit/layout";

/**
 * Сюда ведёт QR-код со страницы входа на компьютере. Открывается на телефоне
 * с уже открытой сессией; без неё qrConfirmLoader отправит на вход и вернёт
 * обратно.
 */
export function QrConfirmPage() {
	const { id = "" } = useParams();

	return (
		<AuthShell
			title="Вход на другом устройстве"
			subtitle="Компьютер просит войти в ваш аккаунт по QR-коду"
		>
			{/* key: новый QR — новое сканирование, а не остатки прошлого. */}
			<QrLoginConfirm key={id} id={id} />
		</AuthShell>
	);
}
