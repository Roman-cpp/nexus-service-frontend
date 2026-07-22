import { forwardRef } from "react";
import { useSearchParams } from "react-router";
import { useFileshareStore } from "@/entities/fileshares/file";

export const UploadFileTrigger = forwardRef<HTMLInputElement>((_, ref) => {
	const { uploadFileshare, isUploading } = useFileshareStore();
	const [searchParams] = useSearchParams();
	const catalogId = searchParams.get("catalogId");

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files ?? []);
		e.target.value = "";
		if (files.length === 0) return;

		for (const file of files) {
			uploadFileshare({ file, catalogId });
		}
	};

	return (
		<input
			ref={ref}
			type="file"
			multiple
			hidden
			disabled={isUploading}
			onChange={handleChange}
		/>
	);
});

UploadFileTrigger.displayName = "UploadFileTrigger";
