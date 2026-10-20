import {
	type ChangeEvent,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { createQrVideoDecoder, decodeQrImage } from "../../lib/qrDecoder";
import s from "./QrScanDialog.module.css";

/** Пауза между попытками распознать кадр: чаще — только греть телефон. */
const SCAN_INTERVAL_MS = 150;

type Camera =
	| { kind: "starting" }
	| { kind: "live" }
	| { kind: "unavailable"; message: string };

interface Props {
	open: boolean;
	/** Текст найденного кода; дальше решает вызывающий. */
	onResult: (text: string) => void;
	onClose: () => void;
}

/**
 * Сканер QR-кодов: камера (по возможности задняя) плюс выбор картинки — для
 * скриншота или компьютера без камеры. Компонент монтируется только на время
 * показа: камера включается при открытии и гаснет при закрытии.
 */
export function QrScanDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return createPortal(<Scanner {...rest} />, document.body);
}

function Scanner({ onResult, onClose }: Omit<Props, "open">) {
	const videoRef = useRef<HTMLVideoElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [camera, setCamera] = useState<Camera>({ kind: "starting" });
	const [photoBusy, setPhotoBusy] = useState(false);
	const [photoError, setPhotoError] = useState<string | null>(null);

	const handleFound = useEffectEvent((text: string) => onResult(text));
	const handleClose = useEffectEvent(() => onClose());

	useEffect(() => {
		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") handleClose();
		}

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, []);

	useEffect(() => {
		let stopped = false;
		let stream: MediaStream | null = null;
		let timer: ReturnType<typeof setTimeout> | undefined;

		// Без secure context (голый http на IP машины) mediaDevices просто нет.
		if (!navigator.mediaDevices?.getUserMedia) {
			setCamera({
				kind: "unavailable",
				message: window.isSecureContext
					? "Браузер не даёт доступа к камере. Можно выбрать фото с QR-кодом."
					: "Камера работает только по HTTPS. Можно выбрать фото с QR-кодом.",
			});
			return;
		}

		// Камеру гасим при любом выходе: и при закрытии окна, и если поток
		// пришёл уже после него (StrictMode, быстрое закрытие), — иначе
		// индикатор камеры горел бы до перезагрузки страницы.
		const release = () => {
			for (const track of stream?.getTracks() ?? []) track.stop();
		};

		(async () => {
			try {
				stream = await navigator.mediaDevices.getUserMedia({
					video: { facingMode: { ideal: "environment" } },
					audio: false,
				});
				if (stopped) return release();

				// Без сети zxing-wasm может не догрузиться — это не беда камеры,
				// и сообщение должно говорить о другом.
				const decoder = await createQrVideoDecoder().catch(() => null);
				if (stopped) return release();
				if (!decoder) {
					release();
					setCamera({
						kind: "unavailable",
						message:
							"Не удалось загрузить распознавание QR-кода. Проверьте сеть.",
					});
					return;
				}

				const video = videoRef.current;
				if (!video) return release();
				video.srcObject = stream;
				await video.play();
				if (stopped) return release();
				setCamera({ kind: "live" });

				// Следующая попытка — только после предыдущей: распознавание
				// бывает дольше интервала, и очередь из кадров не копится.
				const tick = async () => {
					if (stopped) return;
					const text = await decoder.decode(video).catch(() => null);
					if (stopped) return;
					if (text) {
						stopped = true;
						release();
						handleFound(text);
						return;
					}
					timer = setTimeout(tick, SCAN_INTERVAL_MS);
				};
				void tick();
			} catch (err) {
				release();
				if (!stopped)
					setCamera({ kind: "unavailable", message: cameraErrorMessage(err) });
			}
		})();

		return () => {
			stopped = true;
			clearTimeout(timer);
			release();
		};
	}, []);

	async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		// Сброс значения: иначе повторный выбор того же файла не даст change.
		e.target.value = "";
		if (!file) return;

		setPhotoBusy(true);
		setPhotoError(null);
		try {
			const text = await decodeQrImage(file);
			if (text) {
				onResult(text);
				return;
			}
			setPhotoError("На картинке не нашлось QR-кода.");
		} catch {
			setPhotoError("Не удалось прочитать картинку.");
		} finally {
			setPhotoBusy(false);
		}
	}

	return (
		<div className={s.overlay}>
			<button
				type="button"
				className={s.backdrop}
				aria-label="Закрыть"
				onClick={onClose}
			/>
			<div
				className={s.panel}
				role="dialog"
				aria-modal="true"
				aria-label="Сканирование QR-кода"
			>
				<div className={s.header}>
					<span className={s.title}>Сканировать QR-код</span>
					<button
						type="button"
						className={s.close}
						onClick={onClose}
						aria-label="Закрыть"
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M4 4l8 8M12 4l-8 8" />
						</svg>
					</button>
				</div>

				<div className={s.viewport}>
					<video
						ref={videoRef}
						className={s.video}
						playsInline
						muted
						autoPlay
					/>
					{camera.kind === "live" && (
						<div className={s.frame} aria-hidden="true" />
					)}
					{camera.kind !== "live" && (
						<p className={s.status} aria-live="polite">
							{camera.kind === "starting" ? "Включаем камеру…" : camera.message}
						</p>
					)}
				</div>

				<div className={s.footer}>
					<p className={s.hint}>
						Наведите камеру на QR-код — например, на код входа с экрана
						компьютера.
					</p>
					{photoError && (
						<p className={s.error} role="alert">
							{photoError}
						</p>
					)}
					<button
						type="button"
						className={s.photoBtn}
						onClick={() => fileInputRef.current?.click()}
						disabled={photoBusy}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<rect x="2" y="3" width="12" height="10" rx="1.5" />
							<circle cx="6" cy="6.5" r="1.2" />
							<path d="M2.5 12l3.5-3.5 2.5 2.5 2-2 3 3" />
						</svg>
						{photoBusy ? "Ищем код…" : "Выбрать фото"}
					</button>
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						hidden
						onChange={handlePhoto}
					/>
				</div>
			</div>
		</div>
	);
}

function cameraErrorMessage(err: unknown): string {
	const name = err instanceof DOMException ? err.name : "";
	switch (name) {
		case "NotAllowedError":
		case "SecurityError":
			return "Нет доступа к камере. Разрешите его в настройках браузера или выберите фото.";
		case "NotFoundError":
		case "OverconstrainedError":
			return "Камера не найдена. Можно выбрать фото с QR-кодом.";
		case "NotReadableError":
			return "Камера занята другим приложением.";
		default:
			return "Не удалось включить камеру. Можно выбрать фото с QR-кодом.";
	}
}
