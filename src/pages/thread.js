// /community/[id] thread page: original post on top, replies below with a thin
// connecting line, collapsible branches, seller replies highlighted, sticky reply box.
// Posting a reply goes to local state only.

import { h, uid } from '../components/ui/dom.js';
import { Skeleton } from '../components/ui/Skeleton.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Avatar } from '../components/ui/Avatar.js';
import { Button } from '../components/ui/Button.js';
import { Textarea } from '../components/ui/Textarea.js';
import { PostCard } from '../components/domain/PostCard.js';
import { showToast } from '../components/ui/Toast.js';
import { getPost, addPostReply } from '../lib/api.js';
import { useSession } from '../lib/auth.js';
import { timeAgo } from '../lib/format.js';
import {
  getLocalPost,
  getExtraReplies,
  addLocalReply,
  newLocalId,
} from '../lib/communityStore.js';
import { getForcedState, errorState } from './stub.js';

function backLink() {
  return h('a', { class: 'btn btn--ghost btn--sm thread-back', href: '/community', 'data-link': '' }, '← Community');
}

function skeletonThread() {
  return h(
    'div',
    { class: 'thread-wrap', 'aria-busy': 'true', 'aria-label': 'Loading sample thread' },
    h('div', { class: 'card' }, Skeleton({ width: 180, height: 20 }), Skeleton({ lines: 4 })),
    h('div', { class: 'card' }, Skeleton({ lines: 2 })),
    h('div', { class: 'card' }, Skeleton({ lines: 2 }))
  );
}

function notFoundPage(id) {
  return h(
    'div',
    { class: 'thread-wrap' },
    backLink(),
    EmptyState({
      icon: '?',
      title: 'Post not found',
      description: `No sample post matches “${id}”. Check the link, or go back to the community feed.`,
      actionLabel: 'Back to community',
      onAction: () => {
        window.history.pushState(null, '', '/community');
        window.dispatchEvent(new PopStateEvent('popstate'));
      },
    })
  );
}

function replyCard(reply) {
  const author = reply.author;
  const name = author ? author.displayName : 'Sample User';
  const isSeller = Boolean(reply.isSeller);
  const role = author && author.role === 'seller' ? 'Seller' : 'Buyer';
  return h(
    'article',
    { class: `thread-reply${isSeller ? ' thread-reply--seller' : ''}` },
    h(
      'div',
      { class: 'thread-reply__head' },
      Avatar({ name, size: 'sm' }),
      h('span', { class: 'thread-reply__author' }, name),
      h('span', { class: `role-chip role-chip--${role.toLowerCase()}` }, role),
      isSeller ? h('span', { class: 'seller-reply__chip' }, 'Seller reply') : null,
      h('span', { class: 'thread-reply__time' }, timeAgo(reply.createdAt))
    ),
    h('p', { class: 'thread-reply__body' }, reply.body)
  );
}

export function renderThreadPage(params = {}) {
  const id = params.id || '';
  const forced = getForcedState();
  const page = h('div', { class: 'page thread-page' });
  const session = useSession();

  async function load() {
    page.replaceChildren(skeletonThread());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await new Promise((resolve) => setTimeout(resolve, 320));
        throw new Error('Sample error');
      }
      let post = null;
      if (forced !== 'empty') {
        const local = getLocalPost(id);
        post = local ? local : await getPost(id);
      }
      if (!post) {
        page.replaceChildren(notFoundPage(id));
        return;
      }
      renderThread(post);
    } catch {
      page.replaceChildren(h('div', { class: 'thread-wrap' }, backLink(), errorState(() => load())));
    }
  }

  function renderThread(post) {
    const wrap = h('div', { class: 'thread-wrap' });

    function allReplies() {
      return [...(post.replies || []), ...getExtraReplies(post.id)];
    }

    function buildReplyTree() {
      const replies = allReplies();
      const list = h('ol', { class: 'thread-list' });
      const ids = new Set(replies.map((r) => r.id));
      const top = replies.filter((r) => !r.parentId || !ids.has(r.parentId));

      for (const reply of top) {
        const kids = replies.filter((r) => r.parentId === reply.id);
        const item = h('li', { class: 'thread-item' }, replyCard(reply));
        if (kids.length) {
          const branchId = uid('branch');
          const branch = h(
            'ul',
            { class: 'thread-branch', id: branchId },
            ...kids.map((kid) => h('li', { class: 'thread-item thread-item--child' }, replyCard(kid)))
          );
          let open = true;
          const toggle = Button({
            label: `Hide ${kids.length === 1 ? 'reply' : `${kids.length} replies`}`,
            variant: 'ghost',
            size: 'sm',
            onClick: () => {
              open = !open;
              branch.hidden = !open;
              toggle.setAttribute('aria-expanded', String(open));
              toggle.querySelector('.btn__label').textContent = open
                ? `Hide ${kids.length === 1 ? 'reply' : `${kids.length} replies`}`
                : `Show ${kids.length === 1 ? 'reply' : `${kids.length} replies`}`;
            },
          });
          toggle.classList.add('thread-branch__toggle');
          toggle.setAttribute('aria-expanded', 'true');
          toggle.setAttribute('aria-controls', branchId);
          item.append(h('div', { class: 'thread-branch__wrap' }, toggle, branch));
        }
        list.append(item);
      }
      return list;
    }

    const heading = h('h2', { class: 'thread-replies-title' });
    const repliesHost = h('div', { class: 'thread-replies-body' });

    function refreshReplies() {
      const replies = allReplies();
      const count = replies.length;
      heading.textContent = count === 0 ? 'Replies' : count === 1 ? '1 reply' : `${count} replies`;
      if (!count) {
        repliesHost.replaceChildren(
          EmptyState({
            icon: '💬',
            title: 'No replies yet',
            description: 'Sample replies appear here. Be the first to reply below.',
          })
        );
        return;
      }
      repliesHost.replaceChildren(buildReplyTree());
    }

    /* Sticky reply box */
    function replyBox() {
      if (!session.signedIn || !session.user) {
        return h(
          'div',
          { class: 'thread-replybox thread-replybox--locked' },
          h('span', { class: 'thread-replybox__text' }, 'Sign in to post a reply'),
          h('a', { class: 'btn btn--secondary btn--sm', href: '/signin', 'data-link': '' }, 'Sign in')
        );
      }
      const input = Textarea({
        id: uid('thread-reply'),
        rows: 2,
        placeholder: 'Write a sample reply…',
        label: 'Write a reply',
      });
      input.classList.add('thread-replybox__input');
      const sendBtn = Button({ label: 'Reply', onClick: () => send() });
      sendBtn.disabled = true;
      input.addEventListener('input', () => {
        sendBtn.disabled = input.value.trim().length === 0;
      });
      async function send() {
        const text = input.value.trim();
        if (!text) return;
        sendBtn.disabled = true;
        try {
          await addPostReply(post.id, { authorId: session.user.id, body: text, isSellerReply: session.user.role === 'seller' });
          input.value = '';
          showToast('Reply added.', { tone: 'ok' });
          await load();
        } catch (err) {
          showToast(err?.message || 'Could not add reply.', { tone: 'danger' });
        } finally {
          sendBtn.disabled = input.value.trim().length === 0;
        }
      }
      return h('div', { class: 'thread-replybox' }, input, sendBtn);
    }

    refreshReplies();

    wrap.append(
      backLink(),
      h('header', { class: 'page-head thread-head' }, h('div', { class: 'page-head__top' }, h('h1', { class: 'page-title' }, 'Thread'), h('span', { class: 'sample-chip' }, 'Sample'))),
      PostCard({ post: { ...post, replies: allReplies() }, expandedDefault: true }),
      h('section', { class: 'thread-replies', 'aria-label': 'Replies' }, heading, repliesHost),
      replyBox()
    );
    page.replaceChildren(wrap);
  }

  load();
  return page;
}

export default renderThreadPage;
