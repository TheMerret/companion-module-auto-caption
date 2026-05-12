// Configuration interface
export interface AutoCaptionConfig {
	host: string
	port: number
}

// API Types based on OpenAPI spec
export interface ActerResponse {
	id: string
	name: string
	description?: string | null
}

export interface ActerCreate {
	name: string
	description?: string | null
}

export interface ActerUpdate {
	name?: string | null
	description?: string | null
}

export interface TitleTemplateResponse {
	id: string
	name: string
	body: string
	description?: string | null
}

export interface TitleTemplateCreate {
	name: string
	body: string
	description?: string | null
}

export interface TitleTemplateUpdate {
	name?: string | null
	body?: string | null
	description?: string | null
}

export interface TemplateListItem {
	id: string
	name: string
	description?: string | null
}

export interface PipelineSettingsCreate {
	obs_host: string
	obs_port: number
	obs_password: string
	template_id: string
}

export interface PipelineSettingsResponse {
	id: string
	obs_host: string
	obs_port: number
	template_id: string
}

export interface PipelineSettingsMaybe {
	exists: boolean
	config?: PipelineSettingsResponse | null
}

export interface ErrorResponse {
	detail: string
}

// WebSocket message types
export interface WsMessage {
	type: string
	message?: string
	scene?: string
	candidates?: Array<{ name: string; [key: string]: unknown }>
	names?: string[]
	image?: string
	acter?: ActerResponse
}

export interface WsConnectMessage {
	type: 'connect'
	obs_host: string
	obs_port: number
	obs_password: string
	template_id: string
}

export interface WsDecisionMessage {
	type: 'continue' | 'good' | 'retry' | 'stop'
}

