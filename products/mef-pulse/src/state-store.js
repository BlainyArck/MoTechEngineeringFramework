/**
 * State Store for MEF Office Daemon
 * Manages states of the 8 MEF agents and global workflow stage in memory.
 */

const AGENT_IDS = [
  'mef-orchestrator',
  'product-analyst',
  'software-architect',
  'engineering-planner',
  'developer',
  'qa-engineer',
  'security-auditor',
  'technical-reviewer'
];

export class StateStore {
  constructor() {
    this.globalStage = 'BACKLOG';
    this.agents = {};
    
    for (const id of AGENT_IDS) {
      this.agents[id] = {
        agentId: id,
        state: 'idle',
        workflowStage: 'BACKLOG',
        currentTask: null,
        metadata: {},
        lastUpdated: new Date().toISOString()
      };
    }
  }

  getSnapshot() {
    return {
      globalStage: this.globalStage,
      agents: { ...this.agents },
      timestamp: new Date().toISOString()
    };
  }

  updateEvent(event) {
    const { agentId, state, workflowStage, currentTask, metadata } = event;
    
    if (!agentId || !this.agents[agentId]) {
      throw new Error(`Invalid or unknown agentId: ${agentId}`);
    }

    if (!['idle', 'processing', 'waiting', 'error', 'success'].includes(state)) {
      throw new Error(`Invalid state: ${state}`);
    }

    if (metadata !== undefined && (metadata === null || typeof metadata !== 'object' || Array.isArray(metadata))) {
      throw new Error('Invalid metadata: expected an object');
    }

    const agent = this.agents[agentId];
    agent.state = state;
    if (workflowStage) {
      agent.workflowStage = workflowStage;
      this.globalStage = workflowStage; // update global stage to latest agent stage or custom logic
    }
    if (currentTask !== undefined) {
      agent.currentTask = currentTask;
    }
    if (metadata !== undefined) {
      agent.metadata = { ...agent.metadata, ...metadata };
    }
    agent.lastUpdated = new Date().toISOString();

    return {
      eventId: `ev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      agentId,
      state: agent.state,
      workflowStage: agent.workflowStage,
      currentTask: agent.currentTask,
      metadata: agent.metadata,
      timestamp: agent.lastUpdated
    };
  }
}
