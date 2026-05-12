import type {
	CompanionActionDefinitions,
} from '@companion-module/base'
import type { AutoCaptionAPI } from './api'
import type { TemplateListItem, ActerResponse, AutoCaptionConfig } from './types'
import { SessionManager } from './sessionManager'

export function getActions(
	api: AutoCaptionAPI | null,
	config: AutoCaptionConfig | null,
	templates: TemplateListItem[] = [],
	refreshTemplates: () => Promise<void> = async () => {},
	acters: ActerResponse[] = [],
	refreshActers: () => Promise<void> = async () => {}
): CompanionActionDefinitions {
	const actions: CompanionActionDefinitions = {}

	// Helper function to create template dropdown choices
	const getTemplateChoices = (): { id: string; label: string }[] => {
		return templates.map((template) => ({
			id: template.id,
			label: template.name + (template.description ? ` - ${template.description}` : ''),
		}))
	}

	// Helper function to create acter dropdown choices
	const getActerChoices = (): { id: string; label: string }[] => {
		return acters.map((acter) => ({
			id: acter.id,
			label: acter.name + (acter.description ? ` - ${acter.description}` : ''),
		}))
	}

	// Acter Actions
	actions['acter_create'] = {
		name: 'Create Acter',
		options: [
			{
				type: 'textinput',
				id: 'name',
				label: 'Name',
				default: '',
				required: true,
				tooltip: 'Acter name (max 200 characters)',
			},
			{
				type: 'textinput',
				id: 'description',
				label: 'Description',
				default: '',
				required: false,
				tooltip: 'Acter description (max 200 characters)',
			},
			{
				type: 'textinput',
				id: 'file_path',
				label: 'Image File Path',
				default: '',
				required: true,
				tooltip: 'Path to image file for vectorization',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const name = String(event.options.name || '')
				const description = String(event.options.description || '')
				const filePath = String(event.options.file_path || '')

				if (!filePath) {
					throw new Error('File path is required')
				}

				// Read file from path
				const fs = await import('fs/promises')
				const fileBuffer = await fs.readFile(filePath)

				const result = await api.createActer(fileBuffer, name, description || undefined)
				console.log('Acter created:', result)
				// Refresh acters list after create
				await refreshActers()
			} catch (error) {
				console.error('Error creating acter:', error)
				throw error
			}
		},
	}

	actions['acter_get_all'] = {
		name: 'Get All Acters',
		options: [],
		callback: async () => {
			if (!api) {
				return
			}
			try {
				const result = await api.getAllActers()
				console.log('Acters:', result)
			} catch (error) {
				console.error('Error getting acters:', error)
				throw error
			}
		},
	}

	actions['acter_get'] = {
		name: 'Get Acter by ID',
		options: [
			{
				type: 'dropdown',
				id: 'acter_id',
				label: 'Acter',
				default: acters.length > 0 ? acters[0].id : '',
				choices: getActerChoices(),
				tooltip: 'Select an acter',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const acterId = String(event.options.acter_id || '')
				const result = await api.getActer(acterId)
				console.log('Acter:', result)
			} catch (error) {
				console.error('Error getting acter:', error)
				throw error
			}
		},
	}

	actions['acter_update'] = {
		name: 'Update Acter',
		options: [
			{
				type: 'dropdown',
				id: 'acter_id',
				label: 'Acter',
				default: acters.length > 0 ? acters[0].id : '',
				choices: getActerChoices(),
				tooltip: 'Select an acter to update',
			},
			{
				type: 'textinput',
				id: 'name',
				label: 'Name',
				default: '',
				required: false,
				tooltip: 'Updated acter name (max 200 characters)',
			},
			{
				type: 'textinput',
				id: 'description',
				label: 'Description',
				default: '',
				required: false,
				tooltip: 'Updated acter description (max 200 characters)',
			},
			{
				type: 'textinput',
				id: 'file_path',
				label: 'New Image File Path (optional)',
				default: '',
				required: false,
				tooltip: 'Path to new image file for vectorization',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const acterId = String(event.options.acter_id || '')
				const name = String(event.options.name || '')
				const description = String(event.options.description || '')
				const filePath = String(event.options.file_path || '')

				const update: { name?: string; description?: string } = {}
				if (name) update.name = name
				if (description) update.description = description

				let fileBuffer: Buffer | undefined
				if (filePath) {
					const fs = await import('fs/promises')
					fileBuffer = await fs.readFile(filePath)
				}

				const result = await api.updateActer(acterId, update, fileBuffer)
				console.log('Acter updated:', result)
				// Refresh acters list after update
				await refreshActers()
			} catch (error) {
				console.error('Error updating acter:', error)
				throw error
			}
		},
	}

	actions['acter_delete'] = {
		name: 'Delete Acter',
		options: [
			{
				type: 'dropdown',
				id: 'acter_id',
				label: 'Acter',
				default: acters.length > 0 ? acters[0].id : '',
				choices: getActerChoices(),
				tooltip: 'Select an acter to delete',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const acterId = String(event.options.acter_id || '')
				await api.deleteActer(acterId)
				console.log('Acter deleted')
				// Refresh acters list after delete
				await refreshActers()
			} catch (error) {
				console.error('Error deleting acter:', error)
				throw error
			}
		},
	}

	// Template Actions
	actions['template_list'] = {
		name: 'List Templates',
		options: [],
		callback: async () => {
			if (!api) {
				return
			}
			try {
				const result = await api.listTemplates()
				console.log('Templates:', result)
			} catch (error) {
				console.error('Error listing templates:', error)
				throw error
			}
		},
	}

	actions['template_create'] = {
		name: 'Create Template',
		options: [
			{
				type: 'textinput',
				id: 'name',
				label: 'Name',
				default: '',
				required: true,
				tooltip: 'Template name (max 120 characters)',
			},
			{
				type: 'textinput',
				id: 'body',
				label: 'Body (HTML)',
				default: '',
				required: true,
				tooltip: 'HTML text of the title template',
			},
			{
				type: 'textinput',
				id: 'description',
				label: 'Description',
				default: '',
				required: false,
				tooltip: 'Template description (max 200 characters)',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const name = String(event.options.name || '')
				const body = String(event.options.body || '')
				const description = String(event.options.description || '')

				const result = await api.createTemplate({
					name,
					body,
					description: description || undefined,
				})
				console.log('Template created:', result)
				// Refresh templates list after create
				await refreshTemplates()
			} catch (error) {
				console.error('Error creating template:', error)
				throw error
			}
		},
	}

	actions['template_get'] = {
		name: 'Get Template by ID',
		options: [
			{
				type: 'dropdown',
				id: 'template_id',
				label: 'Template',
				default: templates.length > 0 ? templates[0].id : '',
				choices: getTemplateChoices(),
				tooltip: 'Select a template',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const templateId = String(event.options.template_id || '')
				const result = await api.getTemplate(templateId)
				console.log('Template:', result)
			} catch (error) {
				console.error('Error getting template:', error)
				throw error
			}
		},
	}

	actions['template_update'] = {
		name: 'Update Template',
		options: [
			{
				type: 'dropdown',
				id: 'template_id',
				label: 'Template',
				default: templates.length > 0 ? templates[0].id : '',
				choices: getTemplateChoices(),
				tooltip: 'Select a template to update',
			},
			{
				type: 'textinput',
				id: 'name',
				label: 'Name',
				default: '',
				required: false,
				tooltip: 'Updated template name (max 120 characters)',
			},
			{
				type: 'textinput',
				id: 'body',
				label: 'Body (HTML)',
				default: '',
				required: false,
				tooltip: 'Updated HTML text of the title template',
			},
			{
				type: 'textinput',
				id: 'description',
				label: 'Description',
				default: '',
				required: false,
				tooltip: 'Updated template description (max 200 characters)',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const templateId = String(event.options.template_id || '')
				const name = String(event.options.name || '')
				const body = String(event.options.body || '')
				const description = String(event.options.description || '')

				const update: { name?: string; body?: string; description?: string } = {}
				if (name) update.name = name
				if (body) update.body = body
				if (description) update.description = description

				const result = await api.updateTemplate(templateId, update)
				console.log('Template updated:', result)
				// Refresh templates list after update
				await refreshTemplates()
			} catch (error) {
				console.error('Error updating template:', error)
				throw error
			}
		},
	}

	actions['template_delete'] = {
		name: 'Delete Template',
		options: [
			{
				type: 'dropdown',
				id: 'template_id',
				label: 'Template',
				default: templates.length > 0 ? templates[0].id : '',
				choices: getTemplateChoices(),
				tooltip: 'Select a template to delete',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const templateId = String(event.options.template_id || '')
				await api.deleteTemplate(templateId)
				console.log('Template deleted')
				// Refresh templates list after delete
				await refreshTemplates()
			} catch (error) {
				console.error('Error deleting template:', error)
				throw error
			}
		},
	}

	// Configuration Actions
	actions['config_get'] = {
		name: 'Get Pipeline Configuration',
		options: [],
		callback: async () => {
			if (!api) {
				return
			}
			try {
				const result = await api.getPipelineConfig()
				console.log('Pipeline config:', result)
			} catch (error) {
				console.error('Error getting pipeline config:', error)
				throw error
			}
		},
	}

	actions['config_save'] = {
		name: 'Save Pipeline Configuration',
		options: [
			{
				type: 'textinput',
				id: 'obs_host',
				label: 'OBS Host',
				default: '',
				required: true,
				tooltip: 'OBS host address (max 120 characters)',
			},
			{
				type: 'number',
				id: 'obs_port',
				label: 'OBS Port',
				default: 4455,
				required: true,
				tooltip: 'OBS WebSocket port',
                max: 65535,
                min: 1,
			},
			{
				type: 'textinput',
				id: 'obs_password',
				label: 'OBS Password',
				default: '',
				required: true,
				tooltip: 'OBS WebSocket password (max 200 characters)',
			},
			{
				type: 'dropdown',
				id: 'template_id',
				label: 'Template',
				default: templates.length > 0 ? templates[0].id : '',
				choices: getTemplateChoices(),
				tooltip: 'Select a template to use',
			},
		],
		callback: async (event) => {
			if (!api) {
				return
			}
			try {
				const obsHost = String(event.options.obs_host || '')
				const obsPort = Number(event.options.obs_port || 4455)
				const obsPassword = String(event.options.obs_password || '')
				const templateId = String(event.options.template_id || '')

				const result = await api.savePipelineConfig({
					obs_host: obsHost,
					obs_port: obsPort,
					obs_password: obsPassword,
					template_id: templateId,
				})
				console.log('Pipeline config saved:', result)
			} catch (error) {
				console.error('Error saving pipeline config:', error)
				throw error
			}
		},
	}

	// Session Actions
	actions['session_create'] = {
		name: 'Create Session',
		options: [],
		callback: async () => {
			if (!config || !api) {
				throw new Error('Configuration or API not available')
			}

			try {
				// Get pipeline configuration
				const pipelineConfig = await api.getPipelineConfig()
				if (!pipelineConfig.exists || !pipelineConfig.config) {
					throw new Error('Pipeline configuration not found. Please save pipeline configuration first.')
				}

				const sessionManager = SessionManager.getInstance()
				await sessionManager.createSession({
					host: config.host,
					port: config.port,
					obsConfig: {
						obs_host: pipelineConfig.config.obs_host,
						obs_port: pipelineConfig.config.obs_port,
						obs_password: '', // Password is not returned from getPipelineConfig, need to get from user or store separately
						template_id: pipelineConfig.config.template_id,
					},
				})
				console.log('Session created successfully')
			} catch (error) {
				console.error('Error creating session:', error)
				throw error
			}
		},
	}

	actions['session_create_with_config'] = {
		name: 'Create Session with OBS Config',
		options: [
			{
				type: 'textinput',
				id: 'obs_host',
				label: 'OBS Host',
				default: '',
				required: true,
				tooltip: 'OBS host address',
			},
			{
				type: 'number',
				id: 'obs_port',
				label: 'OBS Port',
				default: 4455,
				required: true,
				tooltip: 'OBS WebSocket port',
				min: 1,
				max: 65535,
			},
			{
				type: 'textinput',
				id: 'obs_password',
				label: 'OBS Password',
				default: '',
				required: true,
				tooltip: 'OBS WebSocket password',
			},
			{
				type: 'dropdown',
				id: 'template_id',
				label: 'Template',
				default: templates.length > 0 ? templates[0].id : '',
				choices: getTemplateChoices(),
				tooltip: 'Select a template to use',
			},
		],
		callback: async (event) => {
			if (!config) {
				throw new Error('Configuration not available')
			}

			try {
				const obsHost = String(event.options.obs_host || '')
				const obsPort = Number(event.options.obs_port || 4455)
				const obsPassword = String(event.options.obs_password || '')
				const templateId = String(event.options.template_id || '')

				if (!templateId) {
					throw new Error('Template ID is required')
				}

				const sessionManager = SessionManager.getInstance()
				await sessionManager.createSession({
					host: config.host,
					port: config.port,
					obsConfig: {
						obs_host: obsHost,
						obs_port: obsPort,
						obs_password: obsPassword,
						template_id: templateId,
					},
				})
				console.log('Session created successfully')
			} catch (error) {
				console.error('Error creating session:', error)
				throw error
			}
		},
	}

	actions['session_close'] = {
		name: 'Close Session',
		options: [],
		callback: async () => {
			try {
				const sessionManager = SessionManager.getInstance()
				sessionManager.close()
				console.log('Session closed')
			} catch (error) {
				console.error('Error closing session:', error)
				throw error
			}
		},
	}

	actions['session_send_decision'] = {
		name: 'Send Decision',
		options: [
			{
				type: 'dropdown',
				id: 'decision',
				label: 'Decision',
				default: 'continue',
				choices: [
					{ id: 'continue', label: 'Continue' },
					{ id: 'good', label: 'Good' },
					{ id: 'retry', label: 'Retry' },
					{ id: 'stop', label: 'Stop' },
				],
				tooltip: 'Decision to send to the pipeline',
			},
		],
		callback: async (event) => {
			try {
				const sessionManager = SessionManager.getInstance()
				const decision = String(event.options.decision || 'continue') as 'continue' | 'good' | 'retry' | 'stop'
				
				if (!sessionManager.connected) {
					throw new Error('Session is not connected')
				}

				sessionManager.sendDecision(decision)
				console.log(`Decision sent: ${decision}`)
			} catch (error) {
				console.error('Error sending decision:', error)
				throw error
			}
		},
	}

	return actions
}

