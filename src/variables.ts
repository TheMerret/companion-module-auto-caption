import { CompanionVariableDefinition, InstanceBase } from '@companion-module/base'
import type { AutoCaptionConfig } from './types'

export interface SessionState {
	obsStatus: string
	obsConnected: boolean
	currentScene: string | null
	awaitingDecision: boolean
	awaitingMore: boolean
	candidatesCount: number
	candidatesNames: string
}

export function UpdateVariableDefinitions(
	instance: InstanceBase<AutoCaptionConfig>,
	connectionStatus: string,
	sessionStatus: string = 'Not Available',
	sessionState: SessionState = {
		obsStatus: 'Not Available',
		obsConnected: false,
		currentScene: null,
		awaitingDecision: false,
		awaitingMore: false,
		candidatesCount: 0,
		candidatesNames: '',
	}
): void {
	const variables: CompanionVariableDefinition[] = [
		{
			variableId: 'connection_status',
			name: 'Connection Status',
		},
		{
			variableId: 'backend_url',
			name: 'Backend URL',
		},
		{
			variableId: 'session_status',
			name: 'Session Status',
		},
		{
			variableId: 'obs_status',
			name: 'OBS Status',
		},
		{
			variableId: 'obs_connected',
			name: 'OBS Connected',
		},
		{
			variableId: 'current_scene',
			name: 'Current Scene',
		},
		{
			variableId: 'awaiting_decision',
			name: 'Awaiting Decision',
		},
		{
			variableId: 'awaiting_more',
			name: 'Awaiting More',
		},
		{
			variableId: 'candidates_count',
			name: 'Candidates Count',
		},
		{
			variableId: 'candidates_names',
			name: 'Candidates Names',
		},
	]

	instance.setVariableDefinitions(variables)

	// Update variable values
	const config = instance.config
	if (config) {
		instance.setVariableValues({
			connection_status: connectionStatus,
			backend_url: `http://${config.host}:${config.port}`,
			session_status: sessionStatus,
			obs_status: sessionState.obsStatus,
			obs_connected: sessionState.obsConnected ? 'Yes' : 'No',
			current_scene: sessionState.currentScene || '—',
			awaiting_decision: sessionState.awaitingDecision ? 'Yes' : 'No',
			awaiting_more: sessionState.awaitingMore ? 'Yes' : 'No',
			candidates_count: sessionState.candidatesCount.toString(),
			candidates_names: sessionState.candidatesNames,
		})
	} else {
		instance.setVariableValues({
			connection_status: connectionStatus,
			backend_url: '',
			session_status: sessionStatus,
			obs_status: 'Not Available',
			obs_connected: 'No',
			current_scene: '—',
			awaiting_decision: 'No',
			awaiting_more: 'No',
			candidates_count: '0',
			candidates_names: '',
		})
	}
}
