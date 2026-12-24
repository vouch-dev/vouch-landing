import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocalPosts, addLocalPost, getLocalPost, getHelpfulState, toggleHelpful, getExtraReplies, addLocalReply, newLocalId } from '../src/lib/communityStore.js';

test('newLocalId creates prefixed id', () => {
  const id = newLocalId('post');
  assert.ok(id.startsWith('post-local-'));
});

test('addLocalPost stores post newest first', () => {
  const post = { id: 'p-test-1', body: 'hello' };
  addLocalPost(post);
  assert.equal(getLocalPost('p-test-1').id, 'p-test-1');
  assert.equal(getLocalPosts()[0].id, 'p-test-1');
});

test('toggleHelpful flips state and delta', () => {
  const first = toggleHelpful('post-x');
  assert.equal(first.active, true);
  assert.equal(first.delta, 1);
  const second = toggleHelpful('post-x');
  assert.equal(second.active, false);
  assert.equal(second.delta, 0);
});

test('addLocalReply stores replies per post', () => {
  const reply = { id: 'r-1', body: 'thanks' };
  addLocalReply('post-y', reply);
  assert.equal(getExtraReplies('post-y').length, 1);
  assert.equal(getHelpfulState('unknown').active, false);
});