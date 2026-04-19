// Research Lab Controller
class ResearchLab {
    constructor() {
        this.apiBase = 'http://localhost:8000';
        this.currentQuery = '';
        this.isProcessing = false;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadRecentResearch();
    }

    setupEventListeners() {
        const input = document.getElementById('researchInput');
        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
        }

        // Navigation
        document.querySelectorAll('a[href^="#"]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const href = item.getAttribute('href');
                this.navigateTo(href.substring(1));
            });
        });
    }

    loadRecentResearch() {
        const recentContainer = document.getElementById('recentResearch');
        if (!recentContainer) return;

        const recentItems = [
            { topic: 'Pakistan Economy', time: '2 hours ago', status: 'completed' },
            { topic: 'AI Semiconductors', time: '5 hours ago', status: 'completed' },
            { topic: 'Crypto Markets', time: '1 day ago', status: 'completed' }
        ];

        recentContainer.innerHTML = recentItems.map(item => `
            <div class="flex items-center justify-between p-2 rounded-lg hover:bg-surface-container-low tonal-transition cursor-pointer">
                <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-xs text-${item.status === 'completed' ? 'success' : 'primary'}">
                        ${item.status === 'completed' ? 'check_circle' : 'schedule'}
                    </span>
                    <span class="text-xs text-on-surface">${item.topic}</span>
                </div>
                <span class="text-xs text-on-surface-variant">${item.time}</span>
            </div>
        `).join('');
    }

    setQuery(query) {
        const input = document.getElementById('researchInput');
        if (input) {
            input.value = query;
            this.sendMessage();
        }
    }

    async sendMessage() {
        const input = document.getElementById('researchInput');
        const query = input?.value?.trim();
        
        if (!query || this.isProcessing) return;

        this.currentQuery = query;
        this.isProcessing = true;
        input.value = '';

        // Add user message
        this.addUserMessage(query);
        
        // Add typing indicator
        const typingId = this.addTypingIndicator();

        try {
            const response = await this.apiCall('/research/chat', {
                method: 'POST',
                body: JSON.stringify({ query })
            });

            // Remove typing indicator
            this.removeMessage(typingId);

            if (response.report) {
                this.addAIMessage(response.report);
                this.saveToRecent(query);
                this.showToast('Analysis complete!', 'success');
            } else {
                this.addErrorMessage('Unable to generate analysis. Please try again.');
            }
        } catch (error) {
            console.error('Research failed:', error);
            this.removeMessage(typingId);
            this.addErrorMessage('Connection failed. Please check your backend server.');
            this.showToast('Research failed', 'error');
        } finally {
            this.isProcessing = false;
        }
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

    addUserMessage(text) {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = 'flex gap-4 max-w-[85%] ml-auto flex-row-reverse';
        messageDiv.innerHTML = `
            <div class="w-8 h-8 rounded-xl bg-primary-container flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-sm text-on-primary">person</span>
            </div>
            <div class="bg-primary text-on-primary p-4 rounded-xl rounded-tr-none max-w-full">
                <p class="leading-relaxed font-medium">${this.escapeHtml(text)}</p>
                <p class="text-xs opacity-70 mt-2 font-mono">${this.formatTime(new Date())}</p>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    addTypingIndicator() {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return null;

        const messageDiv = document.createElement('div');
        const messageId = 'typing-' + Date.now();
        messageDiv.id = messageId;
        messageDiv.className = 'flex gap-4 max-w-[85%]';
        messageDiv.innerHTML = `
            <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-sm text-on-primary animate-spin">smart_toy</span>
            </div>
            <div class="bg-surface-container-lowest p-4 rounded-xl rounded-tl-none">
                <div class="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
                <p class="text-xs text-on-surface-variant mt-2">Analyzing data sources...</p>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        return messageId;
    }

    addAIMessage(report) {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = 'flex gap-4 max-w-[95%]';
        messageDiv.innerHTML = `
            <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-sm text-on-primary" style="font-variation-settings: 'FILL' 1;">smart_toy</span>
            </div>
            <div class="space-y-4 w-full">
                <div class="bg-surface-container-lowest p-6 rounded-xl rounded-tl-none">
                    <h3 class="text-lg font-bold text-primary mb-3">${this.escapeHtml(report.header?.title || 'Analysis Report')}</h3>
                    
                    ${report.executive_summary ? `
                        <div class="mb-4">
                            <h4 class="text-sm font-bold text-on-surface mb-2">Executive Summary</h4>
                            <p class="text-on-surface leading-relaxed text-sm">${this.escapeHtml(report.executive_summary.overview || report.executive_summary.headline || 'Analysis completed successfully.')}</p>
                        </div>
                    ` : ''}
                    
                    ${report.sentiment_breakdown ? `
                        <div class="grid grid-cols-3 gap-3 mb-4">
                            <div class="bg-surface-container p-3 rounded-lg text-center">
                                <p class="text-xs font-mono text-on-surface-variant mb-1">POSITIVE</p>
                                <p class="font-bold text-sm text-success">${report.sentiment_breakdown.positive?.count || 0}</p>
                                <p class="text-xs text-on-surface-variant">${report.sentiment_breakdown.positive?.percentage || '0%'}</p>
                            </div>
                            <div class="bg-surface-container p-3 rounded-lg text-center">
                                <p class="text-xs font-mono text-on-surface-variant mb-1">NEUTRAL</p>
                                <p class="font-bold text-sm text-warning">${report.sentiment_breakdown.neutral?.count || 0}</p>
                                <p class="text-xs text-on-surface-variant">${report.sentiment_breakdown.neutral?.percentage || '0%'}</p>
                            </div>
                            <div class="bg-surface-container p-3 rounded-lg text-center">
                                <p class="text-xs font-mono text-on-surface-variant mb-1">NEGATIVE</p>
                                <p class="font-bold text-sm text-error">${report.sentiment_breakdown.negative?.count || 0}</p>
                                <p class="text-xs text-on-surface-variant">${report.sentiment_breakdown.negative?.percentage || '0%'}</p>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${report.top_keywords && report.top_keywords.length > 0 ? `
                        <div class="mb-4">
                            <h4 class="text-sm font-bold text-on-surface mb-2">Top Keywords</h4>
                            <div class="flex flex-wrap gap-2">
                                ${report.top_keywords.slice(0, 8).map(keyword => `
                                    <span class="px-2 py-1 bg-primary-container/20 text-primary text-xs rounded-lg font-mono">
                                        ${this.escapeHtml(keyword.keyword)} (${keyword.frequency})
                                    </span>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    
                    ${report.insights ? `
                        <div class="bg-surface-container p-4 rounded-lg">
                            <h4 class="text-sm font-bold text-on-surface mb-2">Key Insights</h4>
                            <p class="text-on-surface text-sm leading-relaxed">${this.escapeHtml(report.insights.key_finding || report.insights.trend_direction || 'Analysis completed successfully.')}</p>
                            ${report.insights.recommendation ? `
                                <p class="text-xs text-tertiary mt-2 font-medium">${this.escapeHtml(report.insights.recommendation)}</p>
                            ` : ''}
                        </div>
                    ` : ''}
                    
                    <div class="flex items-center justify-between pt-3 border-t border-outline-variant/20">
                        <p class="text-xs font-mono text-on-surface-variant">${this.formatTime(new Date())}</p>
                        <button onclick="window.researchLab.exportReport()" class="text-xs text-primary hover:underline font-medium">
                            Export Report
                        </button>
                    </div>
                </div>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    addErrorMessage(text) {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = 'flex gap-4 max-w-[85%]';
        messageDiv.innerHTML = `
            <div class="w-8 h-8 rounded-xl bg-error-container flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-sm text-on-error">error</span>
            </div>
            <div class="bg-error-container text-on-error p-4 rounded-xl rounded-tl-none">
                <p class="leading-relaced font-medium">${this.escapeHtml(text)}</p>
                <button onclick="window.researchLab.retryQuery()" class="text-xs underline mt-2 hover:no-underline">
                    Try Again
                </button>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    removeMessage(messageId) {
        const message = document.getElementById(messageId);
        if (message) {
            message.remove();
        }
    }

    saveToRecent(topic) {
        // Save to localStorage for recent research
        const recent = JSON.parse(localStorage.getItem('recentResearch') || '[]');
        const newItem = {
            topic: topic.substring(0, 30) + (topic.length > 30 ? '...' : ''),
            time: 'Just now',
            status: 'completed',
            timestamp: Date.now()
        };
        
        recent.unshift(newItem);
        if (recent.length > 5) recent.pop();
        
        localStorage.setItem('recentResearch', JSON.stringify(recent));
        this.loadRecentResearch();
    }

    retryQuery() {
        if (this.currentQuery) {
            this.sendMessage();
        }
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

    exportReport() {
        const messages = document.querySelectorAll('#chatMessages > div');
        let reportText = '# MarketPulse AI Research Report\n\n';
        reportText += `Generated: ${new Date().toISOString()}\n`;
        reportText += `Query: ${this.currentQuery}\n\n`;

        messages.forEach(msg => {
            const text = msg.textContent || msg.innerText;
            if (text && !text.includes('Export Report') && !text.includes('Try Again')) {
                reportText += text + '\n\n';
            }
        });

        const blob = new Blob([reportText], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `research-report-${Date.now()}.md`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Report exported successfully', 'success');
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

    formatTime(date) {
        return date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit'
        });
    }
}

// Global functions
window.setQuery = (query) => window.researchLab?.setQuery(query);
window.sendMessage = () => window.researchLab?.sendMessage();

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.researchLab = new ResearchLab();
});
