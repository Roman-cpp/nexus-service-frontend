import type {
	Project,
	ProjectSummary,
	ProjectTask,
	ProjectTaskItem,
	ProjectTopic,
} from "../../model/project.type";
import type {
	ProjectPayload,
	ProjectSummaryPayload,
	ProjectTaskItemPayload,
	ProjectTaskPayload,
	ProjectTopicPayload,
} from "../type/type";

export function toProject(p: ProjectPayload): Project {
	return {
		id: p.id,
		name: p.name,
		description: p.description,
		status: p.status,
		color: p.color,
		tasks: p.tasks,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toProjectSummary(p: ProjectSummaryPayload): ProjectSummary {
	return {
		id: p.id,
		name: p.name,
		summary: p.summary,
		status: p.status,
		color: p.color,
		tasks: p.tasks,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toProjectTopic(p: ProjectTopicPayload): ProjectTopic {
	return {
		id: p.id,
		projectId: p.project_id,
		name: p.name,
		position: p.position,
	};
}

export function toProjectTask(p: ProjectTaskPayload): ProjectTask {
	return {
		id: p.id,
		projectId: p.project_id,
		topicId: p.topic_id,
		title: p.title,
		description: p.description,
		status: p.status,
		priority: p.priority,
		dueOn: p.due_on,
		position: p.position,
		completedAt: p.completed_at,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

export function toProjectTaskItem(p: ProjectTaskItemPayload): ProjectTaskItem {
	return {
		id: p.id,
		topicId: p.topic_id,
		title: p.title,
		hasDescription: p.has_description,
		status: p.status,
		priority: p.priority,
		dueOn: p.due_on,
		position: p.position,
		completedAt: p.completed_at,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}
