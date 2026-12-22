// Local-only community state. Posts, helpful clicks and replies stay in memory
// for this page session. Nothing is saved and nothing is sent.

/** Posts added by the composer in this session (newest first). */
let localPosts = [];

/** id -> { active: boolean, delta: number } for Helpful buttons. */
const helpfulState = new Map();

/** postId -> extra replies added in this session. */
const extraReplies = new Map();

/** @returns {import('./types.js').Post[]} */
export function getLocalPosts() {
  return localPosts;
}

/** Find a post created in this session by id. */
export function getLocalPost(id) {
  return localPosts.find((p) => p.id === id) || null;
}

/**
 * Add a post created by the composer.
 * @param {import('./types.js').Post} post
 */
export function addLocalPost(post) {
  localPosts = [post, ...localPosts];
  return post;
}

/** @param {string} id */
export function getHelpfulState(id) {
  return helpfulState.get(id) || { active: false, delta: 0 };
}

/**
 * Toggle the Helpful button for a post. Returns the next state.
 * @param {string} id
 */
export function toggleHelpful(id) {
  const current = getHelpfulState(id);
  const next = current.active
    ? { active: false, delta: current.delta - 1 }
    : { active: true, delta: current.delta + 1 };
  helpfulState.set(id, next);
  return next;
}

/** Extra replies added in this session for a post. */
export function getExtraReplies(postId) {
  return extraReplies.get(postId) || [];
}

/**
 * Add a reply to a post (local state only). Returns the stored reply.
 * @param {string} postId
 * @param {import('./types.js').Reply} reply
 */
export function addLocalReply(postId, reply) {
  const list = extraReplies.get(postId) || [];
  list.push(reply);
  extraReplies.set(postId, list);
  return reply;
}

/** Simple unique id for local items. */
export function newLocalId(prefix = 'local') {
  return `${prefix}-local-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
}
