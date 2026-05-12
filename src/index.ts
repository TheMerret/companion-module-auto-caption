import { InstanceBase, InstanceStatus, runEntrypoint, SomeCompanionConfigField } from '@companion-module/base'
import { UpdateVariableDefinitions } from './variables'
import { AutoCaptionAPI } from './api'
import { getActions } from './actions'
import { getFeedbacks } from './feedbacks'
import { SessionManager } from './sessionManager'
import type { AutoCaptionConfig, TemplateListItem, ActerResponse } from './types'

export class AutoCaptionInstance extends InstanceBase<AutoCaptionConfig> {
	private api: AutoCaptionAPI | null = null
	private config: AutoCaptionConfig | null = null
	private connectionStatus: string = 'Not Configured'
	private templates: TemplateListItem[] = []
	private acters: ActerResponse[] = []

	constructor(internal: unknown) {
		super(internal)
		process.title = this.label
	}

	/**
	 * Main initialization function called once the module
	 * is OK to start doing things.
	 */
	public async init(config: AutoCaptionConfig): Promise<void> {
		process.title = this.label
		this.config = config

		// Initialize all components
		this.setActionDefinitions(
			getActions(
				this.api,
				this.config,
				this.templates,
				async () => await this.refreshTemplates(),
				this.acters,
				async () => await this.refreshActers(),
			),
		)
		this.setFeedbackDefinitions(getFeedbacks())
		this.updateVariableDefinitions()

		// Set up session manager event listeners
		this.setupSessionListeners()

		await this.configUpdated(config)
	}

	/**
	 * Process an updated configuration array.
	 */
	async configUpdated(config: AutoCaptionConfig): Promise<void> {
		this.config = config

		// Validate config
		if (!config.host || !config.port) {
			this.updateStatus(InstanceStatus.BadConfig, 'Host and port are required')
			this.api = null
			this.connectionStatus = 'Bad Configuration'
			this.updateActions()
			this.updateVariableDefinitions()
			return
		}

		// Create API client
		try {
			this.api = new AutoCaptionAPI(config.host, config.port)
			this.updateStatus(InstanceStatus.Ok)
			this.connectionStatus = 'Connected'
			this.log('info', `Connected to ${config.host}:${config.port}`)

			// Fetch templates and acters on initialization
			await Promise.all([this.refreshTemplates(), this.refreshActers()])
		} catch (error) {
			this.updateStatus(InstanceStatus.ConnectionFailure, `Failed to initialize API: ${error}`)
			this.api = null
			this.connectionStatus = 'Connection Failed'
			this.log('error', `Failed to initialize API: ${error}`)
		}

		this.updateActions()
		this.updateVariableDefinitions()
	}

	/**
	 * Fetch templates from the server and update the internal store
	 */
	async refreshTemplates(): Promise<void> {
		if (!this.api) {
			this.templates = []
			return
		}

		try {
			this.templates = await this.api.listTemplates()
			this.log('debug', `Loaded ${this.templates.length} templates`)
			// Refresh actions to update dropdown choices
			this.updateActions()
		} catch (error) {
			this.log('error', `Failed to fetch templates: ${error}`)
			this.templates = []
		}
	}

	/**
	 * Fetch acters from the server and update the internal store
	 */
	async refreshActers(): Promise<void> {
		if (!this.api) {
			this.acters = []
			return
		}

		try {
			this.acters = await this.api.getAllActers()
			this.log('debug', `Loaded ${this.acters.length} acters`)
			// Refresh actions to update dropdown choices
			this.updateActions()
		} catch (error) {
			this.log('error', `Failed to fetch acters: ${error}`)
			this.acters = []
		}
	}

	/**
	 * Creates the configuration fields for web config.
	 */
	public getConfigFields(): SomeCompanionConfigField[] {
		return [
			{
				type: 'textinput',
				id: 'host',
				label: 'Backend Host',
				width: 8,
				default: 'localhost',
				required: true,
				tooltip: 'Hostname or IP address of the Auto Titles API server',
			},
			{
				type: 'number',
				id: 'port',
				label: 'Backend Port',
				width: 4,
				default: 8000,
				required: true,
				min: 1,
				max: 65535,
				tooltip: 'Port number of the Auto Titles API server',
			},
		]
	}

	/**
	 * Clean up the instance before it is destroyed.
	 */
	public async destroy(): Promise<void> {
		this.log('debug', `destroy ${this.id}`)
		this.api = null
		// Close session if connected
		const sessionManager = SessionManager.getInstance()
		if (sessionManager.connected) {
			sessionManager.close()
		}
		return Promise.resolve()
	}

	updateActions(): void {
		this.setActionDefinitions(
			getActions(
				this.api,
				this.config,
				this.templates,
				async () => await this.refreshTemplates(),
				this.acters,
				async () => await this.refreshActers(),
			),
		)
	}

	updateVariableDefinitions(): void {
		const sessionManager = SessionManager.getInstance()
		const sessionStatus = sessionManager.connected ? 'Connected' : 'Disconnected'
		const candidates = sessionManager.currentCandidates
		const sessionState = {
			obsStatus: sessionManager.obsStatusMessage,
			obsConnected: sessionManager.obsConnectionStatus,
			currentScene: sessionManager.scene,
			awaitingDecision: sessionManager.isAwaitingDecision,
			awaitingMore: sessionManager.isAwaitingMore,
			candidatesCount: candidates.length,
			candidatesNames: candidates.map((c) => c.name).join(', ') || '—',
		}
		UpdateVariableDefinitions(this, this.connectionStatus, sessionStatus, sessionState)
	}

	/**
	 * Set up event listeners for session manager
	 */
	private setupSessionListeners(): void {
		const sessionManager = SessionManager.getInstance()

		// Create a helper to update both variables and feedbacks
		const updateState = () => {
			this.updateVariableDefinitions()
			this.checkFeedbacks()
		}

		sessionManager.on('connected', () => {
			this.log('info', 'WebSocket session connected')
			updateState()
		})

		sessionManager.on('disconnected', (data: unknown) => {
			this.log('info', `WebSocket session disconnected: ${JSON.stringify(data)}`)
			updateState()
		})

		sessionManager.on('error', (error: unknown) => {
			this.log('error', `WebSocket session error: ${JSON.stringify(error)}`)
			updateState()
		})

		sessionManager.on('log', (message: unknown) => {
			this.log('debug', String(message))
		})

		sessionManager.on('status', updateState)
		sessionManager.on('scene_changed', updateState)
		sessionManager.on('scene_autoselected', updateState)
		sessionManager.on('request_more', updateState)
		sessionManager.on('result', updateState)
		sessionManager.on('accepted', updateState)
		sessionManager.on('stopped', updateState)

		sessionManager.on('message', (data: unknown) => {
			this.log('debug', `WebSocket message received: ${JSON.stringify(data)}`)
		})
	}
}

runEntrypoint(AutoCaptionInstance, [])
