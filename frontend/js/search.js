// Search Controller
class SearchController {
    constructor() {
        this.apiBase = 'http://localhost:8000';
        this.currentQuery = '';
        this.currentPage = 1;
        this.resultsPerPage = 12;
        this.totalResults = 0;
        this.currentResults = [];
        this.viewMode = 'grid';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadRecentSearches();
        
        // Check for URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const query = urlParams.get('q');
        if (query) {
            document.getElementById('searchInput').value = query;
            this.performSearch();
        }
    }

    setupEventListeners() {
        // Filter change listeners
        ['categoryFilter', 'sentimentFilter', 'timeFilter', 'sortBy'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', () => this.performSearch());
            }
        });

        // Navigation
        document.querySelectorAll('a[href^="#"]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const href = item.getAttribute('href');
                this.navigateTo(href.substring(1));
            });
        });
    }

    async performSearch() {
        const query = document.getElementById('searchInput')?.value?.trim();
        if (!query) {
            this.showToast('Please enter a search query', 'warning');
            return;
        }

        this.currentQuery = query;
        this.currentPage = 1;
        this.showLoading();

        try {
            const filters = this.getFilters();
            const response = await this.apiCall(`/search?q=${encodeURIComponent(query)}&limit=${this.resultsPerPage}&page=${this.currentPage}`, {
                method: 'GET',
                headers: filters
            });

            if (response.results) {
                this.currentResults = response.results;
                this.totalResults = response.total || response.results.length;
                this.displayResults();
                this.updateSearchInfo();
                this.saveRecentSearch(query);
            } else {
                this.showEmptyState();
            }
        } catch (error) {
            console.error('Search failed:', error);
            this.showToast('Search failed. Please try again.', 'error');
            this.showEmptyState();
        }
    }

    getFilters() {
        const category = document.getElementById('categoryFilter')?.value;
        const sentiment = document.getElementById('sentimentFilter')?.value;
        const time = document.getElementById('timeFilter')?.value;
        const sortBy = document.getElementById('sortBy')?.value;

        const headers = {};
        if (category) headers['X-Category'] = category;
        if (sentiment) headers['X-Sentiment'] = sentiment;
        if (time) headers['X-Time-Range'] = time;
        if (sortBy) headers['X-Sort-By'] = sortBy;

        return headers;
    }

    async apiCall(endpoint, options = {}) {
        const response = await fetch(this.apiBase + endpoint, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    }

    displayResults() {
        const container = document.getElementById('searchResults');
        const emptyState = document.getElementById('emptyState');
        const loadingState = document.getElementById('loadingState');

        if (!container) return;

        loadingState.classList.add('hidden');
        emptyState.classList.add('hidden');

        if (this.currentResults.length === 0) {
            this.showEmptyState();
            return;
        }

        container.innerHTML = this.currentResults.map(result => this.createResultCard(result)).join('');
        container.className = this.viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'space-y-4';
        
        this.updatePagination();
    }

    createResultCard(result) {
        const sentimentColors = {
            positive: 'bg-emerald-50 text-emerald-600',
            negative: 'bg-red-50 text-red-600',
            neutral: 'bg-gray-50 text-gray-600'
        };

        const categoryIcons = {
            business: 'business',
            technology: 'memory',
            science: 'science',
            health: 'health_and_safety',
            default: 'article'
        };

        const icon = categoryIcons[result.category?.toLowerCase()] || categoryIcons.default;
        const sentimentClass = sentimentColors[result.sentiment] || sentimentColors.neutral;

        return `
            <div class="volumetric-card p-6 rounded-2xl hover:transform hover:scale-[1.02] tonal-transition group cursor-pointer" onclick="window.searchController.openResult('${result.url || '#'}')">
                <div class="flex justify-between items-start mb-4">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-primary bg-primary-container/20 p-2 rounded-lg">${icon}</span>
                        <div>
                            <p class="text-xs font-bold text-secondary uppercase tracking-wider">${result.category || 'ARTICLE'}</p>
                            <p class="text-xs font-mono text-on-surface-variant">${result.source || 'Unknown Source'}</p>
                        </div>
                    </div>
                    <span class="px-2 py-1 rounded-full text-xs font-bold ${sentimentClass}">
                        ${result.sentiment?.toUpperCase() || 'NEUTRAL'}
                    </span>
                </div>
                
                <h3 class="text-sm font-bold text-on-surface mb-3 line-clamp-2 group-hover:text-primary tonal-transition">
                    ${this.highlightText(this.escapeHtml(result.title || 'Untitled'), this.currentQuery)}
                </h3>
                
                <p class="text-xs text-on-surface-variant leading-relaxed mb-4 line-clamp-3">
                    ${this.highlightText(this.escapeHtml(result.content || 'No content available'), this.currentQuery)}
                </p>
                
                <div class="flex items-center justify-between pt-4 border-t border-outline-variant/10">
                    <div class="flex items-center gap-3">
                        <span class="text-xs font-mono text-on-surface-variant">
                            ${(result.score || 0.8).toFixed(2)} Relevance
                        </span>
                        <span class="text-xs font-mono text-on-surface-variant">
                            ${this.formatDate(result.published_at)}
                        </span>
                    </div>
                    <button class="text-primary hover:scale-110 tonal-transition">
                        <span class="material-symbols-outlined">arrow_right_alt</span>
                    </button>
                </div>
            </div>
        `;
    }

    highlightText(text, query) {
        if (!query || !text) return text;
        
        const regex = new RegExp(`(${this.escapeRegex(query)})`, 'gi');
        return text.replace(regex, '<span class="search-highlight">$1</span>');
    }

    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    updateSearchInfo() {
        const resultsCount = document.getElementById('resultsCount');
        const searchQuery = document.getElementById('searchQuery');

        if (resultsCount) {
            resultsCount.textContent = this.totalResults.toLocaleString();
        }

        if (searchQuery) {
            searchQuery.textContent = `Showing results for "${this.currentQuery}"`;
        }
    }

    updatePagination() {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.totalResults / this.resultsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        // Previous button
        paginationHTML += `
            <button 
                onclick="window.searchController.goToPage(${this.currentPage - 1})" 
                class="px-3 py-2 rounded-lg text-sm font-medium tonal-transition ${
                    this.currentPage === 1 
                        ? 'text-on-surface-variant bg-surface-container-low cursor-not-allowed' 
                        : 'text-on-surface hover:bg-surface-container-low'
                }"
                ${this.currentPage === 1 ? 'disabled' : ''}
            >
                <span class="material-symbols-outlined text-sm">chevron_left</span>
            </button>
        `;

        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, this.currentPage + 2);

        if (startPage > 1) {
            paginationHTML += `
                <button onclick="window.searchController.goToPage(1)" class="px-3 py-2 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low tonal-transition">1</button>
            `;
            if (startPage > 2) {
                paginationHTML += '<span class="px-2 text-on-surface-variant">...</span>';
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button 
                    onclick="window.searchController.goToPage(${i})" 
                    class="px-3 py-2 rounded-lg text-sm font-medium tonal-transition ${
                        i === this.currentPage 
                            ? 'bg-primary-container text-on-primary-container' 
                            : 'text-on-surface hover:bg-surface-container-low'
                    }"
                >
                    ${i}
                </button>
            `;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                paginationHTML += '<span class="px-2 text-on-surface-variant">...</span>';
            }
            paginationHTML += `
                <button onclick="window.searchController.goToPage(${totalPages})" class="px-3 py-2 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low tonal-transition">${totalPages}</button>
            `;
        }

        // Next button
        paginationHTML += `
            <button 
                onclick="window.searchController.goToPage(${this.currentPage + 1})" 
                class="px-3 py-2 rounded-lg text-sm font-medium tonal-transition ${
                    this.currentPage === totalPages 
                        ? 'text-on-surface-variant bg-surface-container-low cursor-not-allowed' 
                        : 'text-on-surface hover:bg-surface-container-low'
                }"
                ${this.currentPage === totalPages ? 'disabled' : ''}
            >
                <span class="material-symbols-outlined text-sm">chevron_right</span>
            </button>
        `;

        pagination.innerHTML = paginationHTML;
    }

    async goToPage(page) {
        const totalPages = Math.ceil(this.totalResults / this.resultsPerPage);
        if (page < 1 || page > totalPages) return;

        this.currentPage = page;
        this.showLoading();

        try {
            const filters = this.getFilters();
            const response = await this.apiCall(`/search?q=${encodeURIComponent(this.currentQuery)}&limit=${this.resultsPerPage}&page=${this.currentPage}`, {
                method: 'GET',
                headers: filters
            });

            if (response.results) {
                this.currentResults = response.results;
                this.displayResults();
                // Scroll to top of results
                document.getElementById('searchResults').scrollIntoView({ behavior: 'smooth' });
            }
        } catch (error) {
            console.error('Failed to load page:', error);
            this.showToast('Failed to load results', 'error');
        }
    }

    showLoading() {
        document.getElementById('searchResults').classList.add('hidden');
        document.getElementById('emptyState').classList.add('hidden');
        document.getElementById('loadingState').classList.remove('hidden');
    }

    showEmptyState() {
        document.getElementById('searchResults').classList.add('hidden');
        document.getElementById('loadingState').classList.add('hidden');
        document.getElementById('emptyState').classList.remove('hidden');
    }

    toggleView() {
        this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid';
        const toggle = document.getElementById('viewToggle');
        if (toggle) {
            toggle.textContent = this.viewMode === 'grid' ? 'list_view' : 'grid_view';
        }
        this.displayResults();
    }

    clearFilters() {
        document.getElementById('categoryFilter').value = '';
        document.getElementById('sentimentFilter').value = '';
        document.getElementById('timeFilter').value = '';
        document.getElementById('sortBy').value = 'relevance';
        this.performSearch();
    }

    exportResults() {
        if (this.currentResults.length === 0) {
            this.showToast('No results to export', 'warning');
            return;
        }

        const exportData = {
            query: this.currentQuery,
            exported_at: new Date().toISOString(),
            total_results: this.totalResults,
            page: this.currentPage,
            results: this.currentResults
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `search-results-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Results exported successfully', 'success');
    }

    openResult(url) {
        if (url && url !== '#') {
            window.open(url, '_blank');
        } else {
            this.showToast('Article URL not available', 'warning');
        }
    }

    saveRecentSearch(query) {
        const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
        const newSearch = {
            query: query,
            timestamp: Date.now()
        };

        // Remove if already exists
        const filtered = recent.filter(s => s.query !== query);
        filtered.unshift(newSearch);
        
        // Keep only last 10 searches
        if (filtered.length > 10) filtered.pop();
        
        localStorage.setItem('recentSearches', JSON.stringify(filtered));
    }

    navigateTo(page) {
        // Map page names to HTML files
        const pageMap = {
            'dashboard': 'index.html',
            'research': 'research.html',
            'analytics': 'analytics.html',
            'search': 'search.html'
        };
        
        const targetFile = pageMap[page];
        if (targetFile) {
            window.location.href = targetFile;
        } else {
            this.showToast(`Page ${page} not found`, 'error');
        }
    }

    loadRecentSearches() {
        // Could be used to show recent searches in the UI
        const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
        console.log('Recent searches:', recent);
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const colors = {
            info: 'bg-primary text-on-primary',
            success: 'bg-success text-white',
            error: 'bg-error text-on-error',
            warning: 'bg-warning text-black'
        };

        const toast = document.createElement('div');
        toast.className = `${colors[type]} px-4 py-3 rounded-xl shadow-lg transform translate-x-full transition-transform duration-300`;
        toast.innerHTML = `
            <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-sm">
                    ${type === 'success' ? 'check_circle' : type === 'error' ? 'error' : type === 'warning' ? 'warning' : 'info'}
                </span>
                <span class="text-sm font-medium">${message}</span>
            </div>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.remove('translate-x-full');
            toast.classList.add('translate-x-0');
        }, 10);

        setTimeout(() => {
            toast.classList.add('translate-x-full');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        if (!dateString) return 'Unknown';
        
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
        });
    }
}

// Global functions
window.performSearch = () => window.searchController?.performSearch();
window.toggleView = () => window.searchController?.toggleView();
window.clearFilters = () => window.searchController?.clearFilters();
window.exportResults = () => window.searchController?.exportResults();

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.searchController = new SearchController();
});
