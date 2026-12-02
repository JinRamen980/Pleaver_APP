#!/usr/bin/env node
// 리뷰 스레드 조회·답글·resolve.
// 사용법:
//   node threads.mjs list <PR번호>                         미해결 스레드 목록 (JSON)
//   node threads.mjs applied <PR번호> <threadId> <커밋해시> <요약파일>
//        → 커밋이 PR 브랜치에 push됐는지 확인 → "✅ 반영했습니다" 답글 → resolve
//   node threads.mjs declined <PR번호> <threadId> <이유파일>
//        → "💬 반영하지 않았습니다" 답글 (resolve 하지 않음 — 리뷰어가 판단)
//   node threads.mjs answer <PR번호> <threadId> <답변파일>
//        → [질문]에 대한 답글 (resolve 하지 않음)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [cmd, pr, ...rest] = process.argv.slice(2);
const run = (bin, args) => execFileSync(bin, args, { encoding: 'utf8' }).trim();
const gh = (...args) => run('gh', args);
const fail = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(2);
};
if (!cmd || !pr) fail('사용법: node threads.mjs <list|applied|declined|answer> <PR번호> ...');

const [owner, name] = gh('repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner').split(
  '/',
);

function graphql(query, vars) {
  const args = ['api', 'graphql', '-f', `query=${query}`];
  for (const [k, v] of Object.entries(vars))
    args.push(typeof v === 'number' ? '-F' : '-f', `${k}=${v}`);
  return JSON.parse(gh(...args));
}

function fetchThreads() {
  const q = `query($owner:String!,$name:String!,$pr:Int!){repository(owner:$owner,name:$name){pullRequest(number:$pr){
    headRefName
    reviewThreads(first:100){nodes{id isResolved path line
      comments(first:50){nodes{databaseId author{login} body url}}}}}}}`;
  const data = graphql(q, { owner, name, pr: Number(pr) });
  return data.data.repository.pullRequest;
}

function findThread(threadId) {
  const { headRefName, reviewThreads } = fetchThreads();
  const thread = reviewThreads.nodes.find((t) => t.id === threadId);
  if (!thread) fail(`스레드를 찾을 수 없습니다: ${threadId}`);
  return { headRefName, thread };
}

function reply(thread, body) {
  const firstCommentId = thread.comments.nodes[0].databaseId;
  return gh(
    'api',
    '--method',
    'POST',
    `repos/${owner}/${name}/pulls/${pr}/comments/${firstCommentId}/replies`,
    '-f',
    `body=${body}`,
    '--jq',
    '.html_url',
  );
}

function resolve(threadId) {
  graphql('mutation($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}', {
    id: threadId,
  });
}

const readText = (file) => {
  const text = readFileSync(file, 'utf8').trim();
  if (!text) fail(`내용이 비어 있습니다: ${file}`);
  return text;
};

switch (cmd) {
  case 'list': {
    const { reviewThreads } = fetchThreads();
    const open = reviewThreads.nodes
      .filter((t) => !t.isResolved)
      .map((t) => ({
        threadId: t.id,
        path: t.path,
        line: t.line,
        comments: t.comments.nodes.map((c) => ({
          author: c.author?.login,
          body: c.body,
          url: c.url,
        })),
      }));
    console.log(JSON.stringify(open, null, 2));
    break;
  }
  case 'applied': {
    const [threadId, sha, summaryFile] = rest;
    if (!threadId || !sha || !summaryFile)
      fail('applied <PR번호> <threadId> <커밋해시> <요약파일>');
    const { headRefName, thread } = findThread(threadId);
    run('git', ['fetch', '-q', 'origin', headRefName]);
    let fullSha;
    try {
      fullSha = run('git', ['rev-parse', '--verify', `${sha}^{commit}`]);
      run('git', ['merge-base', '--is-ancestor', fullSha, `origin/${headRefName}`]);
    } catch {
      fail(`커밋 ${sha}가 origin/${headRefName}에 없습니다. 먼저 push 하세요`);
    }
    const short = fullSha.slice(0, 7);
    const body = `✅ 반영했습니다. → ${short}\n\n${readText(summaryFile)}`;
    console.log(reply(thread, body));
    resolve(threadId);
    console.log(`resolved: ${threadId}`);
    break;
  }
  case 'declined': {
    const [threadId, reasonFile] = rest;
    if (!threadId || !reasonFile) fail('declined <PR번호> <threadId> <이유파일>');
    const { thread } = findThread(threadId);
    console.log(reply(thread, `💬 반영하지 않았습니다.\n\n**이유**: ${readText(reasonFile)}`));
    break;
  }
  case 'answer': {
    const [threadId, answerFile] = rest;
    if (!threadId || !answerFile) fail('answer <PR번호> <threadId> <답변파일>');
    const { thread } = findThread(threadId);
    console.log(reply(thread, `💡 답변드립니다.\n\n${readText(answerFile)}`));
    break;
  }
  default:
    fail(`알 수 없는 명령: ${cmd}`);
}
