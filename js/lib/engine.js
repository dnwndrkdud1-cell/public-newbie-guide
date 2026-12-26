// 엔진 연결부. 화면은 이 파일을 통해서만 엔진을 부른다.
// 엔진 파일은 01_ENGINE의 읽기 전용 사본이며 여기서 고치지 않는다.
import { ENGINE_SOURCE } from '../engine-source.js';

const STUB = { kind: 'stub', path: 'engine-stub/index.js', version: 'stub', syncedAt: null, digest: null };
const REQUIRED = [
  'createGame', 'listCandidates', 'assignTeam', 'getChoices', 'step', 'summary', 'serialize', 'deserialize', 'replay',
  'getCandidate', 'interview', 'previewPlacement', 'describeTeam', 'activeRules', 'stateAt', 'suggestAssignments', 'inspectArtifact', 'safeCall'
];

/** 실제 엔진을 못 읽으면 오류를 낸다. 몰래 임시 엔진으로 바꾸면 데모 결과를 실제 결과로 오해하게 된다. */
export async function loadEngine() {
  const source = ENGINE_SOURCE;
  const module = await import(new URL('../../' + source.path, import.meta.url).href);
  // 지표 설명은 엔진이 목록으로 준다. 화면은 이름으로 찾으므로 여기서 한 번만 바꾼다.
  const api = { ...module, METRICS: Object.fromEntries((module.METRICS ?? []).map((m) => [m.id, m])) };
  const missing = REQUIRED.filter((name) => typeof api[name] !== 'function');
  if (missing.length) throw new Error(`엔진에 필요한 기능이 없습니다: ${missing.join(', ')}`);
  if (api.SCHEMA_VERSION !== 1) throw new Error(`지원하지 않는 엔진 버전입니다(schema ${api.SCHEMA_VERSION}).`);
  if (source.kind === 'real' && api.IS_STUB) throw new Error('실제 엔진 자리에 임시 엔진이 들어 있습니다.');
  return { api, kind: source.kind, source };
}
