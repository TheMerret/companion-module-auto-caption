import type {
	ActerResponse,
	ActerCreate,
	ActerUpdate,
	TitleTemplateResponse,
	TitleTemplateCreate,
	TitleTemplateUpdate,
	TemplateListItem,
	PipelineSettingsCreate,
	PipelineSettingsResponse,
	PipelineSettingsMaybe,
	ErrorResponse,
} from './types'

export class AutoCaptionAPI {
	private baseUrl: string

	constructor(host: string, port: number) {
		this.baseUrl = `http://${host}:${port}`
	}

	private async request<T>(
		endpoint: string,
		options: RequestInit = {}
	): Promise<T> {
		const url = `${this.baseUrl}${endpoint}`
		const response = await fetch(url, {
			...options,
			headers: {
				...options.headers,
			},
		})

		if (!response.ok) {
			const error: ErrorResponse = await response.json().catch(() => ({
				detail: `HTTP ${response.status}: ${response.statusText}`,
			}))
			throw new Error(error.detail || `HTTP ${response.status}: ${response.statusText}`)
		}

		if (response.status === 204) {
			return undefined as T
		}

		return response.json()
	}

	private async requestMultipart<T>(
		endpoint: string,
		formData: FormData,
		method: 'POST' | 'PUT' = 'POST'
	): Promise<T> {
		const url = `${this.baseUrl}${endpoint}`
		const response = await fetch(url, {
			method,
			body: formData,
		})

		if (!response.ok) {
			const error: ErrorResponse = await response.json().catch(() => ({
				detail: `HTTP ${response.status}: ${response.statusText}`,
			}))
			throw new Error(error.detail || `HTTP ${response.status}: ${response.statusText}`)
		}

		return response.json()
	}

	// Acters endpoints
	async createActer(
		file: Buffer | string,
		name: string,
		description?: string
	): Promise<ActerResponse> {
		const formData = new FormData()
		if (typeof file === 'string') {
			// If file is a path, we'd need to read it, but for now assume it's a base64 data URL or we handle it differently
			// For Companion, we might need to handle file paths differently
			throw new Error('File path handling not implemented. Use Buffer.')
		}
		// In Node.js, FormData can accept Buffer, Blob, or File objects
		// Using Blob which is available in Node.js 18+
		const blob = new Blob([file], { type: 'image/jpeg' })
		formData.append('file', blob, 'image.jpg')
		formData.append('name', name)
		if (description) {
			formData.append('description', description)
		}
		return this.requestMultipart<ActerResponse>('/acter', formData)
	}

	async getAllActers(): Promise<ActerResponse[]> {
		return this.request<ActerResponse[]>('/acter')
	}

	async getActer(acterId: string): Promise<ActerResponse> {
		return this.request<ActerResponse>(`/acter/${acterId}`)
	}

	async updateActer(
		acterId: string,
		update: ActerUpdate,
		file?: Buffer
	): Promise<ActerResponse> {
		if (file) {
			const formData = new FormData()
			if (update.name) formData.append('name', update.name)
			if (update.description) formData.append('description', update.description)
			// In Node.js, FormData can accept Buffer, Blob, or File objects
			// Using Blob which is available in Node.js 18+
			const blob = new Blob([file], { type: 'image/jpeg' })
			formData.append('file', blob, 'image.jpg')
			return this.requestMultipart<ActerResponse>(`/acter/${acterId}`, formData, 'PUT')
		} else {
			return this.request<ActerResponse>(`/acter/${acterId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(update),
			})
		}
	}

	async deleteActer(acterId: string): Promise<void> {
		return this.request<void>(`/acter/${acterId}`, {
			method: 'DELETE',
		})
	}

	// Templates endpoints
	async listTemplates(): Promise<TemplateListItem[]> {
		return this.request<TemplateListItem[]>('/templates')
	}

	async createTemplate(template: TitleTemplateCreate): Promise<TitleTemplateResponse> {
		return this.request<TitleTemplateResponse>('/templates', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(template),
		})
	}

	async getTemplate(templateId: string): Promise<TitleTemplateResponse> {
		return this.request<TitleTemplateResponse>(`/templates/${templateId}`)
	}

	async updateTemplate(
		templateId: string,
		update: TitleTemplateUpdate
	): Promise<TitleTemplateResponse> {
		return this.request<TitleTemplateResponse>(`/templates/${templateId}`, {
			method: 'PUT',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(update),
		})
	}

	async deleteTemplate(templateId: string): Promise<void> {
		return this.request<void>(`/templates/${templateId}`, {
			method: 'DELETE',
		})
	}

	// Configuration endpoints
	async getPipelineConfig(): Promise<PipelineSettingsMaybe> {
		return this.request<PipelineSettingsMaybe>('/config')
	}

	async savePipelineConfig(
		config: PipelineSettingsCreate
	): Promise<PipelineSettingsResponse> {
		return this.request<PipelineSettingsResponse>('/config', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(config),
		})
	}
}

