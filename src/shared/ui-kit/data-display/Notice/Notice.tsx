import s from "./Notice.module.css";

interface Props {
	children: React.ReactNode;
}

/**
 * Неблокирующее сообщение внутри содержимого — например, о том, что показана
 * только часть файла. В отличие от тоста остаётся на экране: это свойство
 * показанных данных, а не событие.
 */
export function Notice({ children }: Props) {
	return (
		<div className={s.notice} role="status">
			{children}
		</div>
	);
}
