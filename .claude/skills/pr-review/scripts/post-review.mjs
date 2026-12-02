#!/usr/bin/env node
// 코드리뷰 등록: 인라인 코멘트 머리말과 요약 템플릿을 검사한 뒤 한 번에 리뷰로 올린다.
// 사용법: node post-review.mjs <PR번호> <review.json>
// review.json: { "event": "COMMENT" | "REQUEST_CHANGES" | "APPROVE", "body": "요약", "comments": [{ "path", "line", "body", "start_line"? }] }
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [prNumber, reviewFile] = process.argv.slice(2);
if (!prNumber || !reviewFile) {
  console.error('사용법: node post-review.mjs <PR번호> <review.json>');
  process.exit(2);
}

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim();
const fail = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(2);
};

const review = JSON.parse(readFileSync(reviewFile, 'utf8'));
const PREFIX = /^\[(필수|제안|질문|칭찬)\] /;
const SUMMARY_SECTIONS = [
  '## 📝 리뷰 요약',
  '## 🔧 필수 반영',
  '## 💡 제안',
  '## ❓ 질문',
  '## 👍 좋았던 점',
];

if (!['COMMENT', 'REQUEST_CHANGES', 'APPROVE'].includes(review.event))
  fail('event는 COMMENT / REQUEST_CHANGES / APPROVE 중 하나');
for (const s of SUMMARY_SECTIONS)
  if (!review.body?.includes(s)) fail(`리뷰 요약 템플릿 섹션이 빠졌습니다: ${s}`);

const comments = review.comments ?? [];
comments.forEach((c, i) => {
  if (!c.path || !Number.isInteger(c.line)) fail(`comments[${i}]에 path와 line(정수)이 필요합니다`);
  if (!PREFIX.test(c.body ?? ''))
    fail(`comments[${i}] 본문은 [필수]/[제안]/[질문]/[칭찬] 머리말로 시작해야 합니다`);
});

const hasRequired = comments.some((c) => c.body.startsWith('[필수]'));
if (review.event === 'APPROVE' && hasRequired)
  fail('[필수] 코멘트가 있으면 APPROVE 할 수 없습니다 (REQUEST_CHANGES 사용)');

const repo = gh('repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner');
const me = gh('api', 'user', '--jq', '.login');
const author = gh('pr', 'view', prNumber, '--json', 'author', '--jq', '.author.login');

let event = review.event;
if (author === me && event !== 'COMMENT') {
  // GitHub는 자기 PR에 승인·변경 요청을 막는다 → 코멘트로 등록
  console.warn(`! 본인 PR이라 ${event} 대신 COMMENT로 등록합니다`);
  event = 'COMMENT';
}

const payload = {
  event,
  body: review.body,
  comments: comments.map(({ path, line, start_line, body }) => ({
    path,
    line,
    side: 'RIGHT',
    ...(start_line ? { start_line, start_side: 'RIGHT' } : {}),
    body,
  })),
};

const dir = mkdtempSync(join(tmpdir(), 'review-'));
const payloadFile = join(dir, 'payload.json');
writeFileSync(payloadFile, JSON.stringify(payload));
const url = gh(
  'api',
  '--method',
  'POST',
  `repos/${repo}/pulls/${prNumber}/reviews`,
  '--input',
  payloadFile,
  '--jq',
  '.html_url',
);
console.log(url);
