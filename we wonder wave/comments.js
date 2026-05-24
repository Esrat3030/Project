// Per-Post Comments System
const isBlogPage = window.location.pathname.includes('blog');

function getLoggedInUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || localStorage.getItem('auth_user') || '{}');
  } catch {
    return {};
  }
}

function buildCommentSection(postId) {
    // ADD: Hide comment forms on non-blog pages
    if (!isBlogPage) {
        return `
          <hr class="comment-divider">
          <div class="comment-section-wrapper">
            <h4 class="comment-heading">Go to the blog page to leave a comment</h4>
          </div>
        `;
    }
    return `
      <hr class="comment-divider">
      <div class="comment-section-wrapper">
        <h4 class="comment-heading" id="comment-count-${postId}">💬 Comments (0)</h4>
        
        <div id="comment-list-${postId}" class="comment-list"></div>

        <div id="comment-locked-${postId}" class="comment-locked">
          🔒 You must be logged in to leave a comment.
          <a href="login.html" class="open-auth-btn" style="text-decoration:none;display:inline-block;margin-left:8px;">Login / Sign Up</a>
        </div>

        <div id="comment-form-${postId}" class="comment-form" style="display: none;">
          <textarea 
            id="comment-input-${postId}" 
            class="comment-textarea" 
            placeholder="Share your thoughts..." 
            maxlength="500"></textarea>
          <button class="comment-submit" onclick="postComment('${postId}')">Post Comment</button>
          <div id="comment-error-${postId}" class="comment-error"></div>
        </div>
      </div>
    `;
}

function checkLoginState(postId) {
  const isLoggedIn = Boolean(localStorage.getItem('currentUser'));
    const lockedEl = document.getElementById('comment-locked-' + postId);
    const formEl   = document.getElementById('comment-form-'   + postId);

    if (lockedEl && formEl) {
        if (isLoggedIn) {
            lockedEl.style.display = 'none';
            formEl.style.display   = 'block';
        } else {
            lockedEl.style.display = 'block';
            formEl.style.display   = 'none';
        }
    }
}

function postComment(postId) {
  const user    = getLoggedInUser();
    const input   = document.getElementById('comment-input-'  + postId);
    const errorEl = document.getElementById('comment-error-'  + postId);
    
    if (!input || !errorEl) return;
    
    const text    = input.value.trim();

    // Validation
    if (!text) {
        errorEl.textContent = '⚠️ Comment cannot be empty.';
        return;
    }
    if (text.length > 500) {
        errorEl.textContent = '⚠️ Comment must be under 500 characters.';
        return;
    }
    errorEl.textContent = '';

    // Build comment object
    const comment = {
        id:             Date.now().toString(),
        postId:         postId,
        authorName:     user.name     || 'Anonymous',
        authorUsername: user.username || 'user',
        text:           text,
        date:           new Date().toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })
    };

    // Save to localStorage
    const key      = 'comments_' + postId;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    existing.unshift(comment);   // newest first
    localStorage.setItem(key, JSON.stringify(existing));

    // Reset & refresh
    input.value = '';
    renderComments(postId);
}

function renderComments(postId) {
    const key      = 'comments_' + postId;
    const comments = JSON.parse(localStorage.getItem(key) || '[]');
    const listEl   = document.getElementById('comment-list-'   + postId);
    const countEl  = document.getElementById('comment-count-'  + postId);
  const user     = getLoggedInUser();

    if (!listEl || !countEl) return;

    countEl.textContent = '💬 Comments (' + comments.length + ')';

    if (comments.length === 0) {
        listEl.innerHTML = '<p class="no-comments">No comments yet. Be the first to share your thoughts!</p>';
        return;
    }

    listEl.innerHTML = comments.map(c => {
        // Generate initials avatar colour from username
        const colours  = ['#6c63ff','#f6ad55','#68d391','#fc8181','#63b3ed','#f687b3'];
        const colour   = colours[c.authorUsername.charCodeAt(0) % colours.length];
        const initials = (c.authorName.split(' ').map(w => w[0]).join('').slice(0,2)).toUpperCase();
        const isOwner  = c.authorUsername === user.username;

        return `
          <div class="comment-item">
            <div class="comment-avatar" style="background-color: ${colour};">${initials}</div>
            <div class="comment-body">
              <div class="comment-meta">
                <strong>${c.authorName}</strong>
                <span class="comment-username">@${c.authorUsername}</span>
                <span class="comment-date">${c.date}</span>
                ${isOwner ? `<button class="comment-delete" onclick="deleteComment('${postId}', '${c.id}')">🗑</button>` : ''}
              </div>
              <p class="comment-text">${c.text}</p>
            </div>
          </div>
        `;
    }).join('');
}

function deleteComment(postId, commentId) {
    if (!confirm('Delete your comment?')) return;
    const key      = 'comments_' + postId;
    const comments = JSON.parse(localStorage.getItem(key) || '[]');
    localStorage.setItem(key, JSON.stringify(comments.filter(c => c.id !== commentId)));
    renderComments(postId);
}

function initializeCommentSections() {
    document.querySelectorAll('[data-post-id]').forEach(card => {
        const postId = card.dataset.postId;

        const section = document.createElement('div');
        section.className = 'comment-section';
        section.dataset.postId = postId;
        section.innerHTML = buildCommentSection(postId);
        card.appendChild(section);

        renderComments(postId);
        checkLoginState(postId);
    });
}

function updateAllCommentSections() {
    document.querySelectorAll('[data-post-id]').forEach(card => {
        const postId = card.dataset.postId;
        checkLoginState(postId);
        renderComments(postId);
    });
}

// Listen for auth state changes
document.addEventListener('authStateChanged', updateAllCommentSections);

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    // Give other scripts a moment to load, then initialize comments
    setTimeout(() => {
        initializeCommentSections();
    }, 100);
});
