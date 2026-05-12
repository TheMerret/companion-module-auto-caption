import WebSocket from 'ws'
import type { WsConnectMessage } from './types'

export interface SessionConfig {
	host: string
	port: number
	obsConfig?: {
		obs_host: string
		obs_port: number
		obs_password: string
		template_id: string
	}
}

export class SessionManager {
	private static instance: SessionManager | null = null
	private ws: WebSocket | null = null
	private config: SessionConfig | null = null
	private isConnected: boolean = false
	private reconnectAttempts: number = 0
	private maxReconnectAttempts: number = 5
	private reconnectDelay: number = 1000
	private listeners: Map<string, Set<(data: unknown) => void>> = new Map()

	// State tracking
	private obsConnected: boolean = false
	private obsStatus: string = 'Not Connected'
	private currentScene: string | null = null
	private awaitingDecision: boolean = false
	private awaitingMore: boolean = false
	private candidates: Array<{ name: string; [key: string]: unknown }> = []

	private constructor() {
		// Private constructor for singleton pattern
	}

	static getInstance(): SessionManager {
		if (!SessionManager.instance) {
			SessionManager.instance = new SessionManager()
		}
		return SessionManager.instance
	}

	/**
	 * Create a new session by connecting to the WebSocket endpoint
	 */
	async createSession(config: SessionConfig): Promise<void> {
		// Close existing connection if any
		if (this.ws) {
			this.close()
		}

		this.config = config
		await this.connect()
	}

	/**
	 * Connect to the WebSocket server
	 */
	private async connect(): Promise<void> {
		if (!this.config) {
			throw new Error('Session configuration not set')
		}

		return new Promise((resolve, reject) => {
			if (!this.config) {
				reject(new Error('Session configuration not set'))
				return
			}
			const wsUrl = `ws://${this.config.host}:${this.config.port}/ws`

			try {
				this.ws = new WebSocket(wsUrl)

				this.ws.on('open', () => {
					this.isConnected = true
					this.reconnectAttempts = 0
					this.obsConnected = false
					this.obsStatus = 'Connecting to OBS...'
					this.emit('connected', {})

					// Send connect message with OBS config if provided
					if (this.config?.obsConfig && this.ws) {
						const connectMessage: WsConnectMessage = {
							type: 'connect',
							obs_host: this.config.obsConfig.obs_host,
							obs_port: this.config.obsConfig.obs_port,
							obs_password: this.config.obsConfig.obs_password,
							template_id: this.config.obsConfig.template_id,
						}
						this.ws.send(JSON.stringify(connectMessage))
						this.emit('log', 'WS connected, sending OBS config')
					}

					resolve()
				})

				this.ws.on('message', (data: WebSocket.Data) => {
					try {
						const message = JSON.parse(data.toString())
						this.handleMessage(message)
						this.emit('message', message)
					} catch (error) {
						// If not JSON, emit as raw data
						this.emit('message', data)
						this.emit('log', `WS raw: ${data.toString()}`)
					}
				})

				this.ws.on('error', (error: Error) => {
					this.isConnected = false
					this.emit('error', error)
					this.emit('log', `WS connection error: ${error.message}`)
					reject(error)
				})

				this.ws.on('close', (code: number, reason: Buffer) => {
					this.isConnected = false
					this.obsConnected = false
					this.obsStatus = 'Not Connected'
					this.awaitingDecision = false
					this.awaitingMore = false
					this.candidates = []
					this.currentScene = null
					this.emit('disconnected', { code, reason: reason.toString() })
					this.emit('log', 'WS closed')

					// Attempt to reconnect if not intentionally closed
					if (code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts && this.config) {
						this.reconnectAttempts++
						setTimeout(() => {
							this.connect().catch(() => {
								// Reconnection failed, will be handled by error event
							})
						}, this.reconnectDelay * this.reconnectAttempts)
					}
				})
			} catch (error) {
				reject(error)
			}
		})
	}

	/**
	 * Send a message through the WebSocket connection
	 */
	send(data: unknown): void {
		if (!this.ws || !this.isConnected) {
			throw new Error('WebSocket is not connected')
		}

		if (typeof data === 'string') {
			this.ws.send(data)
		} else {
			this.ws.send(JSON.stringify(data))
		}
	}

	/**
	 * Handle WebSocket messages based on type
	 */
	private handleMessage(payload: { type: string; [key: string]: unknown }): void {
		console.log(payload)
		switch (payload.type) {
			case 'status':
				const statusMessage = (payload.message as string) || ''
				this.obsStatus = statusMessage
				if (statusMessage.toLowerCase().includes('obs connected')) {
					this.obsConnected = true
					this.obsStatus = 'Connected'
				}
				this.emit('log', statusMessage)
				this.emit('status', { message: statusMessage })
				break

			case 'scene_changed':
				this.currentScene = (payload.scene as string) || null
				this.emit('log', `Scene: ${this.currentScene}`)
				this.emit('scene_changed', { scene: this.currentScene })
				break

			case 'scene_autoselected':
				this.currentScene = (payload.scene as string) || null
				this.emit('log', `Auto-selected scene: ${this.currentScene}`)
				this.emit('scene_autoselected', { scene: this.currentScene })
				break

			case 'debug':
				this.emit('log', `DEBUG: ${payload.message || ''}`)
				this.emit('debug', payload)
				break

			case 'request_more':
				this.awaitingMore = true
				this.awaitingDecision = falseSup
				this.emit('log', 'OBS: no faces detected, continue searching or stop?')
				this.emit('request_more', {})
				break

			case 'result':
				this.candidates = (payload.candidates as Array<{ name: string; [key: string]: unknown }>) || []
				const names = (payload.names as string[]) || this.candidates.map((c) => c.name)
				this.awaitingDecision = true
				this.awaitingMore = false
				this.emit('log', `Found candidates: ${names.join(', ')}`)
				this.emit('result', {
					candidates: this.candidates,
					image: payload.image,
					names,
				})
				break

			case 'accepted':
				this.awaitingDecision = false
				this.awaitingMore = false
				const acterName = (payload.acter as { name?: string })?.name || '—'
				this.emit('log', `Accepted: ${acterName}`)
				this.emit('accepted', { acter: payload.acter })
				break

			case 'stopped':
				this.awaitingDecision = false
				this.awaitingMore = false
				this.candidates = []
				this.emit('log', 'Pipeline stopped')
				this.emit('stopped', {})
				break

			case 'error':
				this.awaitingDecision = false
				this.awaitingMore = false
				this.obsConnected = false
				this.obsStatus = (payload.message as string) || 'OBS Error'
				this.emit('log', `Error: ${payload.message || ''}`)
				this.emit('error', payload)
				break

			default:
				this.emit('log', `Event ${payload.type}`)
				this.emit('unknown', payload)
				break
		}
	}

	/**
	 * Send a decision message
	 */
	sendDecision(type: 'continue' | 'good' | 'retry' | 'stop'): void {
		if (!this.ws || !this.isConnected) {
			throw new Error('WebSocket is not connected')
		}

		const message = { type }
		this.ws.send(JSON.stringify(message))
		this.emit('log', `Sent: ${type}`)

		// Update state based on decision
		if (type === 'continue') {
			this.awaitingMore = false
		} else if (type === 'retry') {
			this.awaitingDecision = false
			this.candidates = []
		} else {
			this.awaitingDecision = false
			this.awaitingMore = false
			if (type === 'stop') {
				this.candidates = []
			}
		}
	}

	/**
	 * Close the WebSocket connection
	 */
	close(): void {
		if (this.ws) {
			this.ws.close(1000, 'Session closed')
			this.ws = null
			this.isConnected = false
			this.config = null
			this.obsConnected = false
			this.obsStatus = 'Not Connected'
			this.awaitingDecision = false
			this.awaitingMore = false
			this.candidates = []
			this.currentScene = null
		}
	}

	/**
	 * Check if the WebSocket is connected
	 */
	get connected(): boolean {
		return this.isConnected && this.ws?.readyState === WebSocket.OPEN
	}

	/**
	 * Get the current session configuration
	 */
	get currentConfig(): SessionConfig | null {
		return this.config
	}

	/**
	 * Get OBS connection status
	 */
	get obsConnectionStatus(): boolean {
		return this.obsConnected
	}

	/**
	 * Get OBS status message
	 */
	get obsStatusMessage(): string {
		return this.obsStatus
	}

	/**
	 * Get current scene
	 */
	get scene(): string | null {
		return this.currentScene
	}

	/**
	 * Check if awaiting decision
	 */
	get isAwaitingDecision(): boolean {
		return this.awaitingDecision
	}

	/**
	 * Check if awaiting more
	 */
	get isAwaitingMore(): boolean {
		return this.awaitingMore
	}

	/**
	 * Get current candidates
	 */
	get currentCandidates(): Array<{ name: string; [key: string]: unknown }> {
		return [...this.candidates]
	}

	/**
	 * Subscribe to an event
	 */
	on(event: string, callback: (data: unknown) => void): void {
		if (!this.listeners.has(event)) {
			this.listeners.set(event, new Set())
		}
		this.listeners.get(event)?.add(callback)
	}

	/**
	 * Unsubscribe from an event
	 */
	off(event: string, callback: (data: unknown) => void): void {
		this.listeners.get(event)?.delete(callback)
	}

	/**
	 * Emit an event to all listeners
	 */
	private emit(event: string, data: unknown): void {
		const callbacks = this.listeners.get(event)
		if (callbacks) {
			callbacks.forEach((callback) => {
				try {
					callback(data)
				} catch (error) {
					console.error(`Error in event listener for ${event}:`, error)
				}
			})
		}
	}
}
