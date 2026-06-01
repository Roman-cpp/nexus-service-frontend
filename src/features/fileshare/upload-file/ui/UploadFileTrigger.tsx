import { forwardRef } from "react";
import { useFileshareStore } from "@/entities/fileshares/file";

export const UploadFileTrigger = forwardRef<HTMLInputElement>((_, ref) => {
	const { uploadFileshare, isUploading } = useFileshareStore();

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		uploadFileshare({ file }, { onSettled: () => (e.target.value = "") });
	};

	return (
		<input
			ref={ref}
			type="file"
			hidden
			disabled={isUploading}
			onChange={handleChange}
		/>
	);
});

UploadFileTrigger.displayName = "UploadFileTrigger";
