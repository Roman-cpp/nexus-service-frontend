import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useState } from "react";
import {
	authErrorCode,
	codeErrorMessage,
	completeQrLoginApi,
	openQrLoginEvents,
	type QrLoginStatus,
	type QrLoginTicket,
	startQrLoginApi,
	type User,
} from "@/core/auth";
import { AuthError, AuthNotice, AuthTextButton } from "@/shared/ui-kit/layout";
import s from "./QrLoginPanel.module.css";

/**
 * Сколько раз подряд QR обновляется сам, когда истекает. Без предела
 * забытая вкладка со страницей входа заводила бы заявки бесконечно;
 * при сроке QR в 2 минуты это около 10 минут ожидания.
 */
const MAX_RENEWALS = 5;

interface Props {
	onSuccess: (user: User) => void;
}

/**
 * Вход по QR-коду с компьютера: показывает QR, ждёт, пока его отсканируют и
 * подтвердят на телефоне с открытой сессией, и забирает сессию.
 *
 * Каждый QR — отдельная заявка и отдельный QrTicket (key): при обновлении
 * старый поток закрывается вместе с компонентом, и поздние ответы от него
 * уже ни на что не влияют.
 */
export function QrLoginPanel({ onSuccess }: Props) {
	const [ticketKey, setTicketKey] = useState(0);
	const [renewals, setRenewals] = useState(0);
	const [stopped, setStopped] = useState<"rejected" | "stale" | null>(null);

	const renew = () => {
		if (renewals >= MAX_RENEWALS) {
			setStopped("stale");
			return;
		}
		setRenewals((n) => n + 1);
		setTicketKey((k) => k + 1);
	};

	const restart = () => {
		setStopped(null);
		setRenewals(0);
		setTicketKey((k) => k + 1);
	};

	if (stopped) {
		return (
			<div className={s.panel}>
				<AuthNotice>
					{stopped === "rejected"
						? "Вход отклонён на телефоне."
						: "QR-код устарел."}
				</AuthNotice>
				<AuthTextButton onClick={restart}>Показать новый QR-код</AuthTextButton>
			</div>
		);
	}

	return (
		<QrTicket
			key={ticketKey}
			onExpired={renew}
			onRejected={() => setStopped("rejected")}
			onSuccess={onSuccess}
		/>
	);
}

interface TicketProps {
	onExpired: () => void;
	onRejected: () => void;
	onSuccess: (user: User) => void;
}

function QrTicket({ onExpired, onRejected, onSuccess }: TicketProps) {
	const [ticket, setTicket] = useState<QrLoginTicket | null>(null);
	const [status, setStatus] = useState<QrLoginStatus>("pending");
	const [error, setError] = useState<string | null>(null);

	const complete = useEffectEvent(async () => {
		try {
			const result = await completeQrLoginApi();
			onSuccess(result.data);
		} catch (err) {
			// Подтверждение успело протухнуть — просто показываем новый QR.
			if (authErrorCode(err) === "qr_expired") {
				onExpired();
				return;
			}
			setError(codeErrorMessage(err));
		}
	});

	const handleStatus = useEffectEvent((next: QrLoginStatus) => {
		setStatus(next);
		if (next === "approved") void complete();
		if (next === "rejected") onRejected();
		if (next === "expired") onExpired();
	});

	const handleLost = useEffectEvent(() => onExpired());

	useEffect(() => {
		let cancelled = false;
		let source: EventSource | null = null;

		startQrLoginApi()
			.then(({ data }) => {
				if (cancelled) return;
				setTicket(data);

				source = openQrLoginEvents(
					data.id,
					(next) => {
						// На окончательном статусе сервер сам закрывает поток —
						// а EventSource по умолчанию переподключился бы к нему.
						if (next !== "pending" && next !== "scanned") source?.close();
						handleStatus(next);
					},
					() => {
						// CONNECTING — браузер сам переподключается после обрыва
						// сети. CLOSED — сервер ответил не 200 (например, 410:
						// заявка протухла), переподключения не будет.
						if (source?.readyState === EventSource.CLOSED) handleLost();
					},
				);
			})
			.catch((err) => {
				if (!cancelled) setError(codeErrorMessage(err));
			});

		return () => {
			cancelled = true;
			source?.close();
		};
	}, []);

	if (error) {
		return (
			<div className={s.panel}>
				<AuthError>{error}</AuthError>
			</div>
		);
	}

	if (!ticket) {
		return (
			<div className={s.panel}>
				<div className={s.placeholder} aria-busy="true" />
				<p className={s.hint}>Готовим QR-код…</p>
			</div>
		);
	}

	const scanned = status === "scanned" || status === "approved";

	return (
		<div className={s.panel}>
			<div className={`${s.code} ${scanned ? s.codeScanned : ""}`}>
				<QRCodeSVG
					value={`${window.location.origin}/qr/${ticket.id}`}
					size={200}
					marginSize={2}
					level="M"
					title="QR-код для входа"
				/>
			</div>

			<p className={s.hint} aria-live="polite">
				{status === "approved"
					? "Вход подтверждён — входим…"
					: scanned
						? "Код отсканирован. Подтвердите вход на телефоне."
						: "Наведите камеру телефона, на котором вы уже вошли в Nexus, и откройте ссылку."}
			</p>
		</div>
	);
}
