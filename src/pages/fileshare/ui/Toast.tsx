import s from "./Toast.module.css";

interface Props {
	message: string;
	visible: boolean;
}

export function Toast({ message, visible }: Props) {
	return (
		<div className={`${s.toast} ${visible ? s.toastVisible : ""}`}>
			{message}
		</div>
	);
}
