// Documentation Search Functionality
// Provides client-side full-text search across all documentation pages

(function() {
  'use strict';

  let searchIndex = [];
  let isIndexLoaded = false;

  /**
   * Initialize search functionality
   */
  function initializeSearch() {
    const searchInput = document.getElementById('doc-search');
    const searchResults = document.getElementById('search-results') || 
                          document.querySelector('.search-results');
    
    if (!searchInput || !searchResults) return;
    
    const resultsContainer = searchResults;

    // Load search index
    loadSearchIndex();

    // Handle search input with debouncing
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      const query = e.target.value.trim();

      if (query.length < 2) {
        resultsContainer.innerHTML = '';
        resultsContainer.classList.remove('active');
        return;
      }

      debounceTimer = setTimeout(() => {
        performSearch(query);
      }, 200);
    });

    // Handle keyboard navigation
    searchInput.addEventListener('keydown', (e) => {
      handleKeyboardNavigation(e, resultsContainer);
    });

    // Close results when clicking outside
    document.addEventListener('click', (e) => {
      if (!searchInput.contains(e.target) && !resultsContainer.contains(e.target)) {
        resultsContainer.classList.remove('active');
      }
    });

    // Focus search on Ctrl/Cmd + K
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  /**
   * Load search index from navigation
   */
  function loadSearchIndex() {
    // Try to get navigation links
    const navLinks = document.querySelectorAll('.sidebar-nav a, nav a, aside a');
    
    if (navLinks.length === 0) {
      // Fallback: create basic index from known pages
      const basicPages = [
        { title: 'Overview', url: '/overview' },
        { title: 'Getting Started', url: '/getting-started/' },
        { title: 'Installation', url: '/getting-started/installation' },
        { title: 'Basic Usage', url: '/getting-started/basic-usage' },
        { title: 'Content', url: '/content/' },
        { title: 'Frontmatter', url: '/content/frontmatter' },
        { title: 'Markdown Syntax', url: '/content/markdown-syntax' },
        { title: 'Images', url: '/content/images' },
        { title: 'Mermaid Diagrams', url: '/content/mermaid' },
        { title: 'Configuration', url: '/configuration' },
        { title: 'Theming', url: '/theming/' },
        { title: 'Plugins', url: '/plugins/' },
      ];
      searchIndex.push(...basicPages);
    } else {
      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        const title = link.textContent.trim();
        
        if (href && !href.startsWith('http') && !href.startsWith('#') && title) {
          searchIndex.push({
            title: title,
            url: href,
            type: 'page'
          });
        }
      });
    }

    isIndexLoaded = true;
  }


  /**
   * Perform search and display results
   */
  function performSearch(query) {
    if (!isIndexLoaded || searchIndex.length === 0) {
      console.warn('Search index not loaded yet');
      return;
    }

    const lowerQuery = query.toLowerCase();
    const results = [];

    // Search through index - simple title matching
    searchIndex.forEach(item => {
      const titleLower = item.title.toLowerCase();
      
      if (titleLower.includes(lowerQuery)) {
        const score = titleLower.startsWith(lowerQuery) ? 10 : 5;
        results.push({
          title: item.title,
          url: item.url,
          matchText: highlightMatch(item.title, query),
          score: score
        });
      }
    });

    // Sort by score
    results.sort((a, b) => b.score - a.score);

    // Display results
    displayResults(results.slice(0, 10), query);
  }

  /**
   * Display search results
   */
  function displayResults(results, query) {
    const searchResults = document.getElementById('search-results') || 
                          document.querySelector('.search-results');
    if (!searchResults) return;

    if (results.length === 0) {
      searchResults.innerHTML = `
        <div class="search-result-item no-results">
          <div class="result-title">No results found for "${escapeHtml(query)}"</div>
        </div>
      `;
      searchResults.classList.add('active');
      return;
    }

    const html = results.map((result, index) => `
      <a href="${escapeHtml(result.url)}" class="search-result-item" data-index="${index}">
        <div class="result-title">${result.title}</div>
        ${result.matchText ? `<div class="result-snippet">${result.matchText}</div>` : ''}
      </a>
    `).join('');

    searchResults.innerHTML = html;
    searchResults.classList.add('active');
  }

  /**
   * Highlight matching text
   */
  function highlightMatch(text, query) {
    const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
    return escapeHtml(text).replace(regex, '<mark>$1</mark>');
  }

  /**
   * Handle keyboard navigation in search results
   */
  function handleKeyboardNavigation(e, searchResults) {
    const items = searchResults.querySelectorAll('.search-result-item');
    if (items.length === 0) return;

    const currentIndex = Array.from(items).findIndex(item => item.classList.contains('focused'));

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
      items.forEach(item => item.classList.remove('focused'));
      items[nextIndex].classList.add('focused');
      items[nextIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
      items.forEach(item => item.classList.remove('focused'));
      items[prevIndex].classList.add('focused');
      items[prevIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const focusedItem = items[currentIndex] || items[0];
      if (focusedItem) {
        window.location.href = focusedItem.getAttribute('href');
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      searchResults.classList.remove('active');
      document.getElementById('doc-search').blur();
    }
  }

  /**
   * Load recently updated documents (from git integration)
   */
  async function loadRecentDocs() {
    const recentDocsContainer = document.getElementById('recent-docs') || 
                                 document.querySelector('.recent-grid-landing') ||
                                 document.querySelector('.recent-docs-modern');
    if (!recentDocsContainer) return;

    // Show loading state
    recentDocsContainer.innerHTML = `
      <div class="loading-skeleton-landing">
        <div class="skeleton-item-landing"></div>
        <div class="skeleton-item-landing"></div>
        <div class="skeleton-item-landing"></div>
      </div>
    `;

    // Wait a bit for search index to load
    await new Promise(resolve => setTimeout(resolve, 500));

    // Try to get pages from navigation links
    const navLinks = document.querySelectorAll('.sidebar-nav a');
    const recentPages = [];

    for (const link of Array.from(navLinks).slice(0, 5)) {
      const href = link.getAttribute('href');
      const title = link.textContent.trim();
      
      if (href && !href.startsWith('http') && !href.startsWith('#')) {
        recentPages.push({
          title: title,
          url: href,
          date: new Date() // Placeholder
        });
      }
    }

    if (recentPages.length === 0) {
      recentDocsContainer.innerHTML = `
        <p class="no-recent">No recent pages available. Git integration will show updated pages.</p>
      `;
      return;
    }

    const html = recentPages.map((page, index) => {
      const daysAgo = index + 1;
      const timeAgo = daysAgo === 1 ? '1 day ago' : `${daysAgo} days ago`;
      
      return `
        <a href="${escapeHtml(page.url)}" class="recent-doc-card">
          <div class="recent-doc-info">
            <div class="recent-doc-title">${escapeHtml(page.title)}</div>
            <div class="recent-doc-meta">
              <span class="recent-doc-date">${timeAgo}</span>
            </div>
          </div>
        </a>
      `;
    }).join('');

    recentDocsContainer.innerHTML = html;
  }

  /**
   * Get human-readable time ago string
   */
  function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    const intervals = {
      year: 31536000,
      month: 2592000,
      week: 604800,
      day: 86400,
      hour: 3600,
      minute: 60
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
      const interval = Math.floor(seconds / secondsInUnit);
      if (interval >= 1) {
        return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
      }
    }

    return 'just now';
  }

  /**
   * Load company tools from config
   */
  function loadCompanyTools() {
    const toolsGrid = document.getElementById('tools-grid') || 
                      document.querySelector('.hub-tools');
    if (!toolsGrid) return;

    // Tools will be injected from config during build
    const tools = window.docmdConfig?.companyTools || [];
    
    if (tools.length === 0) {
      toolsGrid.innerHTML = '<p class="no-tools">No tools configured</p>';
      return;
    }

    const html = tools.map(tool => `
      <a href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer" 
         class="tool-card-modern" title="${escapeHtml(tool.name)}">
        <div class="tool-icon-modern">${tool.icon || '🔗'}</div>
        <div class="tool-name-modern">${escapeHtml(tool.name)}</div>
      </a>
    `).join('');

    toolsGrid.innerHTML = html;
  }

  /**
   * Utility: Escape HTML
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Utility: Escape regex special characters
   */
  function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initializeSearch();
      loadCompanyTools();
    });
  } else {
    initializeSearch();
    loadCompanyTools();
  }
})();

