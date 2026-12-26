// 노답 뉴비 키우기 엔진의 유일한 공개 진입점. 약속은 ENGINE_API.md에 있다.

import { APPROACHES as APPROACH_RULES, DIFFICULTIES as DIFFICULTY_RULES, GROUP_LABELS, MODES as MODE_RULES } from '../data/balance.js';
import { CONTEXTS as CONTEXT_RULES, PROFILES as PROFILE_RULES } from '../data/candidates.js';
import { METRICS as METRIC_TEXT } from '../data/glossary.js';
import { ENDINGS as ENDING_TEXT } from '../data/endings.js';
import { requireState } from './engine.js';
import { activeRules as rulesOf } from './rules.js';
import { describeTeam as viewOf } from './view.js';
import { deepFreeze } from './util.js';

export { createGame, assignTeam, step } from './engine.js';
export { listCandidates, getCandidate, listAllCandidates, enumerateTeams, previewPlacement, interview } from './candidates.js';
export { getChoices, listPolicies, chooseByPolicy, suggestAssignments, playOut, runPolicy } from './policies.js';
export { summary } from './summary.js';
export { replay, stateAt } from './replay.js';
export { counterfactuals } from './hindsight.js';
export { serialize, deserialize, validateState } from './save.js';
export { inspectArtifact } from './artifacts.js';
export { pipeline } from './pipeline.js';
export { safeCall, EngineError, ERROR_CODES } from './errors.js';
export { SCHEMA_VERSION, ENGINE_VERSION } from './version.js';
export { DISCLAIMER } from '../data/glossary.js';

export const describeTeam = (state) => viewOf(requireState(state));
export const activeRules = (state) => rulesOf(requireState(state));

// 화면에 필요한 이름과 설명만 내보낸다. 판정에 쓰는 숫자는 내부에 둔다.
export const DIFFICULTIES = deepFreeze(DIFFICULTY_RULES.map(({ id, label, description, ap, stamina, guide }) => ({ id, label, description, apPerWeek: ap, staminaStart: stamina, guide })));
export const MODES = deepFreeze(MODE_RULES.map(({ id, label, description, teamSize }) => ({ id, label, description, teamSize: [...teamSize] })));
export const CONTEXTS = deepFreeze(CONTEXT_RULES.map(({ id, label, desc, firstTask }) => ({ id, label, description: desc, firstTask })));
export const PROFILES = deepFreeze(PROFILE_RULES.map(({ id, label }) => ({ id, label })));
export const APPROACHES = deepFreeze(Object.entries(APPROACH_RULES).map(([id, { label, group }]) => ({ id, label, group, groupLabel: GROUP_LABELS[group] })));
export const METRICS = deepFreeze(Object.entries(METRIC_TEXT).map(([id, metric]) => ({ id, ...metric })));
export const ENDINGS = deepFreeze(ENDING_TEXT.map(({ id, type, title, line }) => ({ id, type, title, line })));
