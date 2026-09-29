import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router";
import {
	approveQrLoginApi,
	codeErrorMessage,
	type QrLoginRequester,
	rejectQrLoginApi,
	scanQrLoginApi,
} from "@/core/auth";
import {
	AuthError,
	AuthForm,
	AuthNotice,
	AuthSubmit,
	AuthTextButton,
} from "@/shared/ui-kit/layout";
import { describeUserAgent } from "../../lib/describeUserAgent";
import s from "./QrLoginConfirm.module.css";

type Step =
	| { kind: "scanning" }
	| { kind: "ready"; requester: QrLoginRequester }
	| { kind: "approved" }
	| { kind: "rejected" }
	| { kind: "failed"; message: string };

const timeFormat = new Intl.DateTimeFormat("ru-RU", {
	hour: "2-digit",
	minute: "2-digit",
});

interface Props {
	/** Id заявки из QR-кода. */
	id: string;
}

/**
 * Подтверждение входа по QR на телефоне. Сканирование срабатывает сразу при
 * открытии страницы — оно лишь закрепляет заявку за этим аккаунтом, — а вход
 * разрешает только явная кнопка: сначала пользователь видит, чей компьютер
 * просит доступ. Иначе подсунутый чужой QR пускал бы постороннего в аккаунт
 * одним наведением камеры.
 */
export function QrLoginConfirm({ id }: Props) {
	const [step, setStep] = useState<Step>({ kind: "scanning" });
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		let cancelled = false;

		scanQrLoginApi(id)
			.then(({ data }) => {
				if (!cancelled) setStep({ kind: "ready", requester: data });
			})
			.catch((err) => {
				if (!cancelled)
					setStep({ kind: "failed", message: codeErrorMessage(err) });
			});

		return () => {
			cancelled = true;
		};
	}, [id]);

	const act = async (action: () => Promise<void>, done: Step) => {
		setBusy(true);
		setError(null);
		try {
			await action();
			setStep(done);
		} catch (err) {
			setError(codeErrorMessage(err));
		} finally {
			setBusy(false);
		}
	};

	const handleApprove = (event: FormEvent) => {
		event.preventDefault();
		void act(() => approveQrLoginApi(id), { kind: "approved" });
	};

	const handleReject = () => {
		void act(() => rejectQrLoginApi(id), { kind: "rejected" });
	};

	switch (step.kind) {
		case "scanning":
			return <AuthNotice>Проверяем QR-код…</AuthNotice>;

		case "failed":
			return (
				<div className={s.result}>
					<AuthError>{step.message}</AuthError>
					<HomeLink />
				</div>
			);

		case "approved":
			return (
				<div className={s.result}>
					<AuthNotice>Готово — вход на компьютере выполнен.</AuthNotice>
					<HomeLink />
				</div>
			);

		case "rejected":
			return (
				<div className={s.result}>
					<AuthNotice>
						Вход отклонён. Если вы не пытались войти — смените пароль в профиле.
					</AuthNotice>
					<HomeLink />
				</div>
			);

		case "ready": {
			const { requester } = step;
			return (
				<AuthForm onSubmit={handleApprove}>
					<dl className={s.details}>
						<dt>Устройство</dt>
						<dd>{describeUserAgent(requester.userAgent)}</dd>
						<dt>IP-адрес</dt>
						<dd className={s.mono}>{requester.ip || "—"}</dd>
						<dt>Запрошено</dt>
						<dd>{timeFormat.format(requester.createdAt)}</dd>
					</dl>

					<AuthNotice>
						Подтверждайте, только если сами открыли вход на этом компьютере.
						Если QR-код вам прислали или показали — отклоните.
					</AuthNotice>

					<AuthError>{error}</AuthError>

					<AuthSubmit loading={busy}>Подтвердить вход</AuthSubmit>

					<div className={s.secondary}>
						<AuthTextButton onClick={handleReject} disabled={busy}>
							Это не я — отклонить
						</AuthTextButton>
					</div>
				</AuthForm>
			);
		}
	}
}

function HomeLink() {
	return (
		<Link className={s.link} to="/">
			Перейти в Nexus
		</Link>
	);
}
