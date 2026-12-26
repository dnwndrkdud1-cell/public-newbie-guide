// 생성 → 검수 → 승인 → 전송. 내용의 지문(fingerprint)이 승인 때와 다르면 다시 승인받아야 한다.
// 화면의 연습 기능과 사건 판정이 같은 규칙을 쓴다.

import { fingerprint } from './rng.js';
import { deepFreeze } from './util.js';
import { fail } from './errors.js';

const print = (content) => fingerprint(JSON.stringify(content));

function check(doc) {
  if (!doc || typeof doc !== 'object' || !('content' in doc) || typeof doc.stage !== 'string') fail('INVALID_ARTIFACT');
}

export const pipeline = Object.freeze({
  create(content) {
    if (content === undefined) fail('INVALID_ARTIFACT');
    return deepFreeze({ content: structuredCopy(content), stage: 'draft', reviewedPrint: null, approvedPrint: null });
  },

  /** 고치면 단계는 초안으로 돌아가지만, 무엇이 승인됐었는지는 남는다. */
  edit(doc, content) {
    check(doc);
    if (content === undefined) fail('INVALID_ARTIFACT');
    return deepFreeze({ ...doc, content: structuredCopy(content), stage: 'draft' });
  },

  review(doc) {
    check(doc);
    return deepFreeze({ ...doc, stage: 'reviewed', reviewedPrint: print(doc.content) });
  },

  approve(doc) {
    check(doc);
    const now = print(doc.content);
    if (doc.reviewedPrint !== now) fail('REVIEW_REQUIRED');
    return deepFreeze({ ...doc, stage: 'approved', approvedPrint: now });
  },

  send(doc) {
    check(doc);
    const now = print(doc.content);
    if (doc.approvedPrint === null) fail(doc.reviewedPrint === now ? 'APPROVAL_REQUIRED' : 'REVIEW_REQUIRED');
    if (doc.approvedPrint !== now) fail('REAPPROVAL_REQUIRED');
    return deepFreeze({ ...doc, stage: 'sent' });
  }
});

// 내용은 JSON으로 표현되는 값만 받는다.
function structuredCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * 사건에서 고른 접근이 실제로 어떤 순서를 밟았는지 돌려준다.
 * 지름길은 pipeline.send를 그대로 불러 보고, 거기서 막히는 이유를 위반으로 기록한다.
 */
export function walkPipeline(artifact, unsafe) {
  if (!artifact) return { path: [], violation: null };
  const { stage, needsReapproval } = artifact.pipeline;
  let doc = pipeline.create(artifact.original);
  if (stage === 'approved') doc = pipeline.approve(pipeline.review(doc));
  doc = pipeline.edit(doc, artifact.submitted);
  if (stage === 'reviewed') doc = pipeline.review(doc);

  if (unsafe) {
    try {
      pipeline.send(doc);
      return { path: ['전송'], violation: null };
    } catch (error) {
      return { path: ['확인 없이 전송'], violation: error.code };
    }
  }
  pipeline.send(pipeline.approve(pipeline.review(doc)));
  return { path: ['검수', needsReapproval ? '재승인' : '승인', '전송'], violation: null };
}
