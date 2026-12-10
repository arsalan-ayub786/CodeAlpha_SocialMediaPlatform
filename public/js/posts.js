function postHtml(p) {
  const me = Auth.user;
  const mine = me && me.id === p.user_id;
  const profile = '/profile.html?u=' + encodeURIComponent(p.username);

  return `
    <article class="post" data-id="${p.id}" data-owner="${p.user_id}">
      <div class="post-head">
        <a href="${profile}">${avatar(p, 44)}</a>
        <div class="post-meta">
          <a class="post-name" href="${profile}">${escapeHtml(p.name)}</a>
          <span class="post-sub">@${escapeHtml(p.username)} &middot; ${timeAgo(p.created_at)}</span>
        </div>
        ${mine ? '<button class="del-btn" data-act="delete" type="button">Delete</button>' : ''}
      </div>
      <p class="post-body">${escapeHtml(p.content)}</p>
      <div class="post-actions">
        <button class="act ${p.liked_by_me ? 'liked' : ''}" data-act="like" type="button">
          <span class="heart">${p.liked_by_me ? '&#9829;' : '&#9825;'}</span>
          <span class="like-count">${p.like_count}</span>
        </button>
        <button class="act" data-act="comments" type="button">
          Comments <span class="comment-count">${p.comment_count}</span>
        </button>
      </div>
      <div class="comments" hidden></div>
    </article>`;
}

function commentHtml(c, postOwnerId) {
  const me = Auth.user;
  const canDelete = me && (me.id === c.user_id || me.id === Number(postOwnerId));
  const profile = '/profile.html?u=' + encodeURIComponent(c.username);

  return `
    <div class="comment" data-cid="${c.id}">
      <a href="${profile}">${avatar(c, 32)}</a>
      <div class="c-body">
        <div>
          <a class="c-name" href="${profile}">${escapeHtml(c.name)}</a>
          <span class="c-time">${timeAgo(c.created_at)}</span>
        </div>
        <p>${escapeHtml(c.content)}</p>
      </div>
      ${canDelete ? `<button class="c-del" data-act="del-comment" data-cid="${c.id}" title="Delete comment" type="button">&times;</button>` : ''}
    </div>`;
}

function bumpCount(el, delta) {
  el.textContent = Math.max(0, Number(el.textContent) + delta);
}

// Container ke andar saari posts ke buttons (like, comments, delete) handle karta hai
function bindPosts(container) {
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;

    const postEl = btn.closest('.post');
    if (!postEl) return;
    const id = postEl.dataset.id;
    const owner = postEl.dataset.owner;
    const act = btn.dataset.act;

    try {
      if (act === 'like') {
        const r = await api(`/posts/${id}/like`, { method: 'POST' });
        btn.classList.toggle('liked', r.liked);
        btn.querySelector('.heart').innerHTML = r.liked ? '&#9829;' : '&#9825;';
        btn.querySelector('.like-count').textContent = r.like_count;
      }

      if (act === 'comments') {
        const box = postEl.querySelector('.comments');
        if (!box.hidden) { box.hidden = true; return; }
        box.hidden = false;

        if (!box.dataset.loaded) {
          box.innerHTML = '<p class="feed-empty">Loading...</p>';
          const list = await api(`/posts/${id}/comments`);
          box.innerHTML = `
            <div class="c-list">${list.map((c) => commentHtml(c, owner)).join('')}</div>
            <form class="comment-form">
              <input type="text" maxlength="300" placeholder="Write a comment..." />
              <button class="btn btn-small" type="submit">Send</button>
            </form>`;
          box.dataset.loaded = '1';
        }
      }

      if (act === 'delete') {
        if (!confirm('Delete this post?')) return;
        await api(`/posts/${id}`, { method: 'DELETE' });
        postEl.remove();
        toast('Post deleted');
      }

      if (act === 'del-comment') {
        await api(`/comments/${btn.dataset.cid}`, { method: 'DELETE' });
        btn.closest('.comment').remove();
        bumpCount(postEl.querySelector('.comment-count'), -1);
      }
    } catch (err) {
      toast(err.message, true);
    }
  });

  container.addEventListener('submit', async (e) => {
    const form = e.target.closest('.comment-form');
    if (!form) return;
    e.preventDefault();

    const input = form.querySelector('input');
    const content = input.value.trim();
    if (!content) return;

    const postEl = form.closest('.post');
    try {
      const c = await api(`/posts/${postEl.dataset.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      postEl.querySelector('.c-list').insertAdjacentHTML('beforeend', commentHtml(c, postEl.dataset.owner));
      bumpCount(postEl.querySelector('.comment-count'), 1);
      input.value = '';
    } catch (err) {
      toast(err.message, true);
    }
  });
}

// ---------- People (suggestions, search, followers) ----------
function personHtml(u) {
  const following = !!u.is_following;
  const profile = '/profile.html?u=' + encodeURIComponent(u.username);

  return `
    <div class="person">
      <a href="${profile}">${avatar(u, 40)}</a>
      <div class="person-info">
        <a class="person-name" href="${profile}">${escapeHtml(u.name)}</a>
        <span class="person-user">@${escapeHtml(u.username)}</span>
      </div>
      <button class="btn btn-small ${following ? 'btn-outline' : ''}" data-follow="${escapeHtml(u.username)}" type="button">
        ${following ? 'Following' : 'Follow'}
      </button>
    </div>`;
}

function bindFollow(container) {
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-follow]');
    if (!btn) return;

    btn.disabled = true;
    try {
      const r = await api(`/users/${encodeURIComponent(btn.dataset.follow)}/follow`, { method: 'POST' });
      btn.textContent = r.following ? 'Following' : 'Follow';
      btn.classList.toggle('btn-outline', r.following);
    } catch (err) {
      toast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  });
}