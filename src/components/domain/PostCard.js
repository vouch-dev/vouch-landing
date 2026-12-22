// PostCard. Usage: PostCard({ post }) or PostCard({ post, compact: true })
// Feed card: avatar, author, role and type chips, seller tag, clamped body with Read more,
// Helpful button with a small pop animation, reply count and a "..." menu with Report.
// Shows the "Under review" banner and a highlighted seller reply when present.

import { h, uid } from '../ui/dom.js';
import { Avatar } from '../ui/Avatar.js';
import { Badge } from '../ui/Badge.js';
import { showToast } from '../ui/Toast.js';
import { timeAgo, TIER_LABELS } from '../../lib/format.js';
import { getHelpfulState, toggleHelpful, getExtraReplies } from '../../lib/communityStore.js';
import { reportPost } from '../../lib/api.js';
import { getCurrentUser } from '../../lib/auth.js';

const TYPE_LABELS = { question: 'Question', experience: 'Experience', warning: 'Warning' };

/**
 * @param {{ post: import('../../lib/types.js').Post, compact?: boolean, expandedDefault?: boolean }} props
 * @returns {HTMLElement}
 */
export function PostCard({ post, compact = false, expandedDefault = false }) {
  const author = post.author;
  const authorName = author ? author.displayName : 'Sample User';
  const roleLabel = author && author.role === 'seller' ? 'Seller' : 'Buyer';
  const verified = post.lane === 'verified';
  const threadHref = `/community/${post.id}`;
  const menuId = uid('postmenu');

  const bodyId = uid('postbody');
  const bodyEl = h(
    'p',
    { class: `post-card__body${expandedDefault ? '' : ' is-clamped'}`, id: bodyId },
    post.body
  );
  const readMoreBtn = compact
    ? null
    : h(
        'button',
        {
          class: 'post-card__more',
          type: 'button',
          'aria-expanded': expandedDefault ? 'true' : 'false',
          'aria-controls': bodyId,
          hidden: true,
        },
        expandedDefault ? 'Show less' : 'Read more'
      );
  let expanded = expandedDefault;
  const syncReadMore = () => {
    if (!readMoreBtn || expanded) return;
    readMoreBtn.hidden = bodyEl.scrollHeight <= bodyEl.clientHeight + 2;
  };
  if (readMoreBtn) {
    readMoreBtn.addEventListener('click', () => {
      expanded = !expanded;
      bodyEl.classList.toggle('is-clamped', !expanded);
      readMoreBtn.textContent = expanded ? 'Show less' : 'Read more';
      readMoreBtn.setAttribute('aria-expanded', String(expanded));
      if (!expanded) syncReadMore();
    });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(syncReadMore);
      ro.observe(bodyEl);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncReadMore);
  }

  /* ---------- Seller tag ---------- */
  const seller = post.seller;
  const sellerTag = seller
    ? h(
        'a',
        {
          class: `seller-tag seller-tag--${seller.tier}`,
          href: `/seller/${encodeURIComponent(seller.handle)}`,
          'data-link': '',
          title: `${TIER_LABELS[seller.tier]} tier seller (sample)`,
        },
        h('span', { class: 'seller-tag__dot', 'aria-hidden': 'true' }),
        `@${seller.handle}`
      )
    : null;

  /* ---------- Under review banner ---------- */
  const underReview = post.underReview
    ? h(
        'div',
        { class: 'under-review', role: 'note' },
        h('span', { class: 'under-review__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'under-review__label' }, 'Under review'),
        h('span', { class: 'under-review__text' }, 'Linked to an open dispute. The record stays limited until review ends.')
      )
    : null;

  /* ---------- Seller reply preview (feed only) ---------- */
  const sellerReply = !compact && !expandedDefault ? (post.replies || []).find((r) => r.isSeller) : null;
  const sellerReplyEl = sellerReply
    ? h(
        'div',
        { class: 'seller-reply' },
        h(
          'div',
          { class: 'seller-reply__head' },
          h('span', { class: 'seller-reply__chip' }, 'Seller reply'),
          h('span', { class: 'seller-reply__author' }, sellerReply.author ? sellerReply.author.displayName : 'Sample Seller'),
          h('span', { class: 'seller-reply__time' }, timeAgo(sellerReply.createdAt))
        ),
        h('p', { class: 'seller-reply__body' }, sellerReply.body)
      )
    : null;

  /* ---------- Footer actions ---------- */
  const extraCount = getExtraReplies(post.id).length;
  const replyCount = (post.replies ? post.replies.length : 0) + extraCount;
  const countEl = h('span', { class: 'post-card__action-count' });
  const helpfulState = getHelpfulState(post.id);
  const helpfulBtn = h(
    'button',
    {
      class: `post-card__action post-card__helpful${helpfulState.active ? ' is-active' : ''}`,
      type: 'button',
      'aria-pressed': String(helpfulState.active),
      onClick: () => {
        const next = toggleHelpful(post.id);
        const count = post.helpful + next.delta;
        countEl.textContent = String(count);
        helpfulBtn.classList.toggle('is-active', next.active);
        helpfulBtn.setAttribute('aria-pressed', String(next.active));
        countEl.classList.remove('is-pop');
        // Restart the pop animation on the count.
        void countEl.offsetWidth;
        countEl.classList.add('is-pop');
        setTimeout(() => countEl.classList.remove('is-pop'), 360);
      },
    },
    h('span', { class: 'post-card__action-icon', 'aria-hidden': 'true' }, '▲'),
    h('span', {}, 'Helpful'),
    countEl
  );
  countEl.textContent = String(post.helpful + helpfulState.delta);

  const repliesLink = h(
    'a',
    { class: 'post-card__action', href: threadHref, 'data-link': '' },
    h('span', { 'aria-hidden': 'true' }, '💬'),
    h('span', {}, replyCount === 1 ? '1 reply' : `${replyCount} replies`)
  );

  const menuPanel = h(
    'div',
    { class: 'post-menu__panel', id: menuId, role: 'menu', hidden: true },
    h(
      'button',
      {
        class: 'post-menu__item',
        type: 'button',
        role: 'menuitem',
        onClick: async () => {
          closeMenu();
          const user = getCurrentUser();
          if (!user) {
            showToast('Sign in to report a post.', { tone: 'neutral' });
            return;
          }
          const reason = window.prompt('Reason for reporting this post:');
          if (!reason) return;
          try {
            await reportPost(post.id, user.id, reason);
            showToast('Post reported. It will be reviewed.', { tone: 'ok' });
          } catch (err) {
            showToast(err?.message || 'Could not report post.', { tone: 'danger' });
          }
        },
      },
      'Report post'
    ),
    h(
      'a',
      { class: 'post-menu__item', role: 'menuitem', href: threadHref, 'data-link': '', onClick: () => closeMenu() },
      'Open thread'
    )
  );
  let menuOpen = false;
  const menuBtn = h(
    'button',
    {
      class: 'post-card__action post-card__menu-btn',
      type: 'button',
      'aria-label': 'More actions',
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      'aria-controls': menuId,
      onClick: (event) => {
        event.stopPropagation();
        if (menuOpen) closeMenu(false);
        else openMenu();
      },
    },
    '⋯'
  );
  function menuItems() {
    return [...menuPanel.querySelectorAll('.post-menu__item')];
  }
  function openMenu() {
    menuOpen = true;
    menuPanel.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onMenuKey);
    const items = menuItems();
    if (items[0]) items[0].focus();
  }
  function closeMenu(returnFocus = true) {
    if (!menuOpen) return;
    menuOpen = false;
    menuPanel.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onMenuKey);
    if (returnFocus) menuBtn.focus();
  }
  function onDocClick(event) {
    if (!menuPanel.contains(event.target) && event.target !== menuBtn) closeMenu(false);
  }
  function onMenuKey(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      closeMenu();
      return;
    }
    if (event.key === 'Tab') {
      closeMenu(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = menuItems();
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    event.preventDefault();
    let next = idx;
    if (event.key === 'ArrowDown') next = (idx + 1) % items.length;
    if (event.key === 'ArrowUp') next = (idx - 1 + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    items[next].focus();
  }
  const menu = h('div', { class: 'post-menu' }, menuBtn, menuPanel);

  /* ---------- Card ---------- */
  const card = h(
    'article',
    { class: `post-card${compact ? ' post-card--compact' : ''}`, 'data-post-id': post.id },
    h(
      'div',
      { class: 'post-card__head' },
      Avatar({ name: authorName, size: compact ? 'sm' : 'md' }),
      h(
        'div',
        { class: 'post-card__who' },
        h(
          'div',
          { class: 'post-card__who-top' },
          h('span', { class: 'post-card__author' }, authorName),
          h('span', { class: `role-chip role-chip--${roleLabel.toLowerCase()}` }, roleLabel),
          h('span', { class: 'post-card__time' }, timeAgo(post.createdAt))
        ),
        h(
          'div',
          { class: 'post-card__who-meta' },
          sellerTag,
          h('span', { class: `type-chip type-chip--${post.type}` }, TYPE_LABELS[post.type] || 'Post'),
          h('span', { class: 'post-card__category' }, post.category),
          post.proof ? h('span', { class: 'post-card__proof' }, 'Proof attached') : null,
          h('span', { class: 'sample-chip' }, 'Sample')
        )
      ),
      compact ? null : h('div', { class: 'post-card__head-right' }, Badge({ label: verified ? 'Verified purchase' : 'Unverified', tone: verified ? 'ok' : 'neutral', dot: true, title: verified ? 'Backed by a confirmed delivery' : "Doesn't change the seller's score." }))
    ),
    underReview,
    bodyEl,
    readMoreBtn,
    sellerReplyEl,
    compact
      ? h('p', { class: 'post-card__note' }, verified ? 'Verified purchase. Backed by a confirmed delivery.' : "Unverified. Doesn't change the seller's score.")
      : h(
          'div',
          { class: 'post-card__foot' },
          h('div', { class: 'post-card__actions-group' }, helpfulBtn, repliesLink),
          menu,
          verified
            ? h('span', { class: 'post-card__note post-card__note--verified' }, 'Verified purchase. Backed by a confirmed delivery.')
            : h('span', { class: 'post-card__note' }, "Unverified. Doesn't change the seller's score.")
        )
  );

  // Show "Read more" only when the clamped body is actually cut off.
  if (readMoreBtn) {
    requestAnimationFrame(syncReadMore);
    setTimeout(syncReadMore, 60);
  }

  return card;
}

export default PostCard;
