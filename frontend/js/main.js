// MarketPulse AI Frontend Controller
class MarketPulseAI {
    constructor() {
        this.apiBase = 'http://localhost:8000';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadInitialData();
        this.initCharts();
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch();
                }
            });
        }

        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const href = item.getAttribute('href');
                this.navigateTo(href.substring(1));
            });
        });
    }

    async loadInitialData() {
        try {
            // First test backend connection
            await this.testBackendConnection();
            
            // Load dashboard data
            const [analytics, trends, insights] = await Promise.all([
                this.apiCall('/analytics/summary'),
                this.apiCall('/trends?days=7&limit=10'),
                this.apiCall('/insights')
            ]);

            this.updateKPIS(analytics, insights);
            this.updateActivityFeed();
            this.updateTrendingKeywords(trends);
        } catch (error) {
            console.error('Failed to load initial data:', error);
            this.showToast('Failed to connect to backend', 'error');
        }
    }

    async testBackendConnection() {
        try {
            const response = await fetch(this.apiBase + '/health');
            if (response.ok) {
                const data = await response.json();
                console.log('Backend connected:', data);
                this.showToast('Backend connected successfully', 'success');
            } else {
                throw new Error(`Backend returned ${response.status}`);
            }
        } catch (error) {
            console.error('Backend connection failed:', error);
            this.showToast('Backend connection failed. Is the server running on localhost:8000?', 'error');
            throw error;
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

    updateKPIS(analytics, insights) {
        // Update KPI cards with real data
        const totalArticlesEl = document.getElementById('totalArticles');
        const activeTopicsEl = document.getElementById('activeTopics');
        const avgSentimentEl = document.getElementById('avgSentiment');
        const trendingTagsEl = document.getElementById('trendingTags');

        if (totalArticlesEl && analytics?.total_articles_ingested) {
            totalArticlesEl.textContent = analytics.total_articles_ingested.toLocaleString();
        }

        if (activeTopicsEl && analytics?.top_trending_topics) {
            activeTopicsEl.textContent = analytics.top_trending_topics.length;
        }

        if (avgSentimentEl && insights?.positive) {
            avgSentimentEl.textContent = insights.positive;
        }

        if (trendingTagsEl && analytics?.trending_keywords) {
            trendingTagsEl.textContent = analytics.trending_keywords.length;
        }
    }

    updateActivityFeed() {
        const feed = document.getElementById('activityFeed');
        if (!feed) return;

        const activities = [
            {
                icon: 'science',
                color: 'primary',
                title: 'Research Engine',
                action: 'finished scanning "Semiconductor Shortages"',
                time: '14 mins ago',
                ref: '#AX-8821',
                status: 'DONE'
            },
            {
                icon: 'auto_awesome',
                color: 'tertiary',
                title: 'AI Summary',
                action: 'generated report for "Cloud Infrastructure Q3"',
                time: '2 hours ago',
                ref: '#RP-1029',
                status: 'NEW'
            },
            {
                icon: 'warning',
                color: 'secondary',
                title: 'Alert',
                action: 'Spike detected in "Lithium Mining" sentiment',
                time: '4 hours ago',
                ref: '#AL-9930',
                status: 'ALERT'
            }
        ];

        feed.innerHTML = activities.map(activity => `
            <div class="flex gap-4 items-start pb-4 border-b border-outline-variant/10 last:border-b-0">
                <div class="w-10 h-10 rounded-xl bg-${activity.color}-container/20 flex items-center justify-center shrink-0">
                    <span class="material-symbols-outlined text-${activity.color}">${activity.icon}</span>
                </div>
                <div class="flex-1">
                    <p class="text-sm text-on-surface font-medium">
                        <span class="text-${activity.color}">${activity.title}</span> ${activity.action}
                    </p>
                    <p class="font-mono text-xs text-on-surface-variant mt-1">${activity.time} \u2022 Ref: ${activity.ref}</p>
                </div>
                <span class="px-2 py-1 rounded bg-surface-container-high text-${activity.color} text-xs font-bold">
                    ${activity.status}
                </span>
            </div>
        `).join('');
    }

    updateTrendingKeywords(trends) {
        const container = document.getElementById('trendingKeywords');
        if (!container) return;

        // Handle backend data structure - convert {word, count} to {keyword, frequency}
        let keywords = [];
        
        if (trends?.keywords && Array.isArray(trends.keywords)) {
            keywords = trends.keywords.map(item => ({
                keyword: item.word || item.keyword || 'UNKNOWN',
                frequency: item.count || item.frequency || 0
            }));
        } else if (trends?.top_keywords && Array.isArray(trends.top_keywords)) {
            keywords = trends.top_keywords.map(item => ({
                keyword: item.word || item.keyword || 'UNKNOWN',
                frequency: item.count || item.frequency || 0
            }));
        } else if (Array.isArray(trends)) {
            keywords = trends.map(item => ({
                keyword: item.word || item.keyword || 'UNKNOWN',
                frequency: item.count || item.frequency || 0
            }));
        } else {
            // Fallback to mock data
            keywords = [
                { keyword: 'QUANTUM_COMP', frequency: 82 },
                { keyword: 'SUSTAINABLE_TECH', frequency: 74 },
                { keyword: 'EV_INFRASTRUCTURE', frequency: 61 },
                { keyword: 'AI_CHIPS', frequency: 58 },
                { keyword: 'FINTECH_REFORM', frequency: 45 }
            ];
        }

        container.innerHTML = keywords.map((item, index) => {
            const colors = ['primary', 'secondary-container', 'tertiary', 'primary-container', 'outline'];
            const color = colors[index % colors.length];
            const keyword = item.keyword || 'UNKNOWN';
            const frequency = item.frequency || 0;
            
            return `
                <div>
                    <div class="flex justify-between text-xs font-mono text-on-surface-variant mb-2">
                        <span>$${keyword}</span>
                        <span class="text-on-surface">${frequency}%</span>
                    </div>
                    <div class="h-1.5 w-full bg-surface-container-low rounded-full overflow-hidden">
                        <div class="h-full bg-${color} rounded-full tonal-transition" style="width: ${Math.min(100, frequency)}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    initCharts() {
        const ctx = document.getElementById('volumeChart');
        if (!ctx) return;

        // Sample data for the volume chart
        const data = {
            labels: ['May 01', 'May 04', 'May 08', 'May 12', 'May 14'],
            datasets: [{
                label: 'Articles',
                data: [65, 89, 102, 134, 142],
                borderColor: '#C0C1FF',
                backgroundColor: 'rgba(192, 193, 255, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#C0C1FF',
                pointBorderColor: '#131318',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        };

        const config = {
            type: 'line',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 32, 0.9)',
                        titleColor: '#E4E1E9',
                        bodyColor: '#C7C4D7',
                        borderColor: 'rgba(192, 193, 255, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                return `Articles: ${context.parsed.y}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(70, 69, 84, 0.3)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#908FA0',
                            font: {
                                family: 'JetBrains Mono',
                                size: 10
                            }
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(70, 69, 84, 0.3)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#908FA0',
                            font: {
                                family: 'JetBrains Mono',
                                size: 10
                            }
                        }
                    }
                }
            }
        };

        new Chart(ctx, config);
    }

    async performSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput?.value?.trim();
        
        if (!query) {
            this.showToast('Please enter a search query', 'warning');
            return;
        }

        this.showToast('Analyzing your query...', 'info');
        
        try {
            const response = await this.apiCall('/research/chat', {
                method: 'POST',
                body: JSON.stringify({ query })
            });

            if (response.report) {
                this.showToast('Analysis complete!', 'success');
                this.showResearchResults(response.report);
            }
        } catch (error) {
            console.error('Search failed:', error);
            this.showToast('Analysis failed. Please try again.', 'error');
        }
    }

    showResearchResults(report) {
        // Create a modal or navigate to results page
        console.log('Research results:', report);
        // For now, just show a success message
        this.showToast('Research completed. Check console for results.', 'success');
    }

    async ingestNews() {
        this.showToast('Ingesting latest news...', 'info');
        
        try {
            const response = await this.apiCall('/ingest', { method: 'POST' });
            this.showToast('News ingestion completed!', 'success');
            this.loadInitialData(); // Refresh data
        } catch (error) {
            console.error('Ingestion failed:', error);
            this.showToast('News ingestion failed', 'error');
        }
    }

    async generateReport() {
        this.showToast('Generating comprehensive report...', 'info');
        
        try {
            // Fetch all necessary data for the report
            const [analytics, trends, insights] = await Promise.all([
                this.apiCall('/analytics/summary'),
                this.apiCall('/trends?days=7&limit=20'),
                this.apiCall('/insights')
            ]);

            // Generate comprehensive report
            const report = this.createComprehensiveReport(analytics, trends, insights);
            
            // Display the report
            this.displayReport(report);
            
            this.showToast('Report generated successfully!', 'success');
        } catch (error) {
            console.error('Report generation failed:', error);
            this.showToast('Report generation failed', 'error');
        }
    }

    createComprehensiveReport(analytics, trends, insights) {
        const now = new Date();
        const reportDate = now.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        // Extract trending topics
        const trendingTopics = trends?.keywords?.slice(0, 10) || [];
        
        return {
            title: 'MarketPulse AI Intelligence Report',
            date: reportDate,
            summary: {
                totalArticles: analytics?.total_articles_ingested || 0,
                trendingTopics: analytics?.top_trending_topics?.length || 0,
                avgTrendScore: analytics?.average_trend_score || 0,
                sentimentDistribution: insights || {}
            },
            topTrendingTopics: trendingTopics.map((topic, index) => ({
                rank: index + 1,
                keyword: topic.word || topic.keyword || 'Unknown',
                frequency: topic.count || topic.frequency || 0,
                category: this.guessCategory(topic.word || topic.keyword || 'Unknown')
            })),
            sentimentAnalysis: {
                positive: insights?.positive || '0%',
                neutral: insights?.neutral || '0%',
                negative: insights?.negative || '0%'
            },
            keyInsights: [
                `Market sentiment is ${this.getSentimentLabel(insights)}`,
                `Top trending keyword: "${trendingTopics[0]?.word || 'N/A'}" with ${trendingTopics[0]?.count || 0} mentions`,
                `Total articles analyzed: ${analytics?.total_articles_ingested || 0}`,
                `Average trend score: ${analytics?.average_trend_score || 0}`
            ],
            recommendations: this.generateRecommendations(insights, trendingTopics)
        };
    }

    getSentimentLabel(insights) {
        const positive = parseFloat(insights?.positive) || 0;
        const negative = parseFloat(insights?.negative) || 0;
        
        if (positive > 60) return 'strongly positive';
        if (positive > 40) return 'moderately positive';
        if (negative > 40) return 'moderately negative';
        if (negative > 60) return 'strongly negative';
        return 'neutral';
    }

    guessCategory(keyword) {
        const keywordLower = keyword.toLowerCase();
        
        if (keywordLower.includes('ai') || keywordLower.includes('machine') || keywordLower.includes('quantum') || keywordLower.includes('cloud')) {
            return 'Technology';
        } else if (keywordLower.includes('energy') || keywordLower.includes('solar') || keywordLower.includes('renewable')) {
            return 'Energy';
        } else if (keywordLower.includes('crypto') || keywordLower.includes('fintech') || keywordLower.includes('finance')) {
            return 'Finance';
        } else if (keywordLower.includes('health') || keywordLower.includes('medical')) {
            return 'Healthcare';
        } else {
            return 'Business';
        }
    }

    generateRecommendations(insights, trendingTopics) {
        const recommendations = [];
        
        const positive = parseFloat(insights?.positive) || 0;
        const negative = parseFloat(insights?.negative) || 0;
        
        if (positive > 60) {
            recommendations.push('Market sentiment is positive - consider expansion opportunities');
        }
        
        if (negative > 40) {
            recommendations.push('Monitor negative sentiment trends - risk management advised');
        }
        
        if (trendingTopics.length > 0) {
            const topTopic = trendingTopics[0]?.word || '';
            recommendations.push(`Focus on "${topTopic}" - currently trending with high engagement`);
        }
        
        return recommendations;
    }

    displayReport(report) {
        // Store report data for download
        this.currentReport = report;
        
        // Create report modal
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4';
        modal.innerHTML = `
            <div class="bg-surface-container rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto tonal-transition">
                <div class="p-6 border-b border-outline-variant/20">
                    <div class="flex justify-between items-start">
                        <div>
                            <h2 class="text-2xl font-bold text-on-surface mb-2">${report.title}</h2>
                            <p class="text-sm text-on-surface-variant">Generated on ${report.date}</p>
                        </div>
                        <button onclick="this.closest('.fixed').remove()" class="text-on-surface-variant hover:text-on-surface tonal-transition">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>
                </div>
                
                <div class="p-6 space-y-8">
                    <!-- Executive Summary -->
                    <div>
                        <h3 class="text-lg font-bold text-on-surface mb-4">Executive Summary</h3>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div class="bg-surface-container-high p-4 rounded-lg text-center">
                                <p class="text-2xl font-bold text-primary font-mono">${report.summary.totalArticles.toLocaleString()}</p>
                                <p class="text-xs text-on-surface-variant">Total Articles</p>
                            </div>
                            <div class="bg-surface-container-high p-4 rounded-lg text-center">
                                <p class="text-2xl font-bold text-secondary font-mono">${report.summary.trendingTopics}</p>
                                <p class="text-xs text-on-surface-variant">Trending Topics</p>
                            </div>
                            <div class="bg-surface-container-high p-4 rounded-lg text-center">
                                <p class="text-2xl font-bold text-tertiary font-mono">${report.summary.avgTrendScore}</p>
                                <p class="text-xs text-on-surface-variant">Avg Trend Score</p>
                            </div>
                            <div class="bg-surface-container-high p-4 rounded-lg text-center">
                                <p class="text-2xl font-bold text-success font-mono">${report.sentimentAnalysis.positive}</p>
                                <p class="text-xs text-on-surface-variant">Positive Sentiment</p>
                            </div>
                        </div>
                    </div>

                    <!-- Top Trending Topics -->
                    <div>
                        <h3 class="text-lg font-bold text-on-surface mb-4">Top Trending Topics</h3>
                        <div class="space-y-3">
                            ${report.topTrendingTopics.map(topic => `
                                <div class="flex items-center justify-between p-3 bg-surface-container-low rounded-lg">
                                    <div class="flex items-center gap-3">
                                        <span class="text-lg font-bold text-primary font-mono">#${topic.rank}</span>
                                        <div>
                                            <p class="font-medium text-on-surface">${topic.keyword}</p>
                                            <p class="text-xs text-on-surface-variant">${topic.category}</p>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <p class="font-mono text-sm text-on-surface">${topic.frequency} mentions</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Sentiment Analysis -->
                    <div>
                        <h3 class="text-lg font-bold text-on-surface mb-4">Sentiment Analysis</h3>
                        <div class="grid grid-cols-3 gap-4">
                            <div class="text-center p-4 bg-success/10 rounded-lg">
                                <p class="text-xl font-bold text-success">${report.sentimentAnalysis.positive}</p>
                                <p class="text-sm text-on-surface-variant">Positive</p>
                            </div>
                            <div class="text-center p-4 bg-warning/10 rounded-lg">
                                <p class="text-xl font-bold text-warning">${report.sentimentAnalysis.neutral}</p>
                                <p class="text-sm text-on-surface-variant">Neutral</p>
                            </div>
                            <div class="text-center p-4 bg-error/10 rounded-lg">
                                <p class="text-xl font-bold text-error">${report.sentimentAnalysis.negative}</p>
                                <p class="text-sm text-on-surface-variant">Negative</p>
                            </div>
                        </div>
                    </div>

                    <!-- Key Insights -->
                    <div>
                        <h3 class="text-lg font-bold text-on-surface mb-4">Key Insights</h3>
                        <ul class="space-y-2">
                            ${report.keyInsights.map(insight => `
                                <li class="flex items-start gap-2">
                                    <span class="material-symbols-outlined text-primary text-sm mt-0.5">insights</span>
                                    <span class="text-sm text-on-surface">${insight}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>

                    <!-- Recommendations -->
                    <div>
                        <h3 class="text-lg font-bold text-on-surface mb-4">Recommendations</h3>
                        <ul class="space-y-2">
                            ${report.recommendations.map(rec => `
                                <li class="flex items-start gap-2">
                                    <span class="material-symbols-outlined text-tertiary text-sm mt-0.5">lightbulb</span>
                                    <span class="text-sm text-on-surface">${rec}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>

                    <!-- Actions -->
                    <div class="flex gap-3 pt-4 border-t border-outline-variant/20">
                        <button id="downloadReportBtn" class="px-4 py-2 bg-primary text-on-primary rounded-lg font-medium text-sm tonal-transition hover:bg-primary/90">
                            <span class="material-symbols-outlined text-sm mr-2">download</span>
                            Download Report
                        </button>
                        <button onclick="this.closest('.fixed').remove()" class="px-4 py-2 bg-surface-container-high text-on-surface rounded-lg font-medium text-sm tonal-transition hover:bg-surface-container">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        
        // Add event listener for download button
        const downloadBtn = modal.querySelector('#downloadReportBtn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => {
                this.downloadCurrentReport();
            });
        }
    }

    downloadCurrentReport() {
        if (!this.currentReport) {
            this.showToast('No report data available', 'error');
            return;
        }

        try {
            const reportText = this.formatReportForDownload(this.currentReport);
            
            const blob = new Blob([reportText], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `market-intelligence-report-${Date.now()}.md`;
            a.click();
            URL.revokeObjectURL(url);
            
            this.showToast('Report downloaded successfully!', 'success');
        } catch (error) {
            console.error('Download failed:', error);
            this.showToast('Download failed', 'error');
        }
    }

    formatReportForDownload(report) {
        return `# ${report.title}

**Generated:** ${report.date}

## Executive Summary

- **Total Articles Analyzed:** ${report.summary.totalArticles.toLocaleString()}
- **Trending Topics:** ${report.summary.trendingTopics}
- **Average Trend Score:** ${report.summary.avgTrendScore}
- **Market Sentiment:** ${this.getSentimentLabel(report.sentimentAnalysis)}

## Top Trending Topics

${report.topTrendingTopics.map(topic => 
    `${topic.rank}. **${topic.keyword}** (${topic.category}) - ${topic.frequency} mentions`
).join('\n')}

## Sentiment Analysis

- **Positive:** ${report.sentimentAnalysis.positive}
- **Neutral:** ${report.sentimentAnalysis.neutral}
- **Negative:** ${report.sentimentAnalysis.negative}

## Key Insights

${report.keyInsights.map(insight => `- ${insight}`).join('\n')}

## Recommendations

${report.recommendations.map(rec => `- ${rec}`).join('\n')}

---
*Report generated by MarketPulse AI Intelligence Platform*
`;
    }

    async fullMarketScan() {
        this.showToast('Initiating full market scan...', 'info');
        
        try {
            // Trigger backend data ingestion
            const response = await this.apiCall('/ingest', { method: 'POST' });
            
            if (response) {
                this.showToast('Market scan completed successfully!', 'success');
                // Refresh data after scan
                setTimeout(() => {
                    this.loadInitialData();
                    this.navigateTo('analytics');
                }, 1500);
            }
        } catch (error) {
            console.error('Market scan failed:', error);
            this.showToast('Market scan failed. Please try again.', 'error');
            // Still navigate to analytics page
            setTimeout(() => {
                this.navigateTo('analytics');
            }, 1000);
        }
    }

    navigateTo(page) {
        console.log(`Navigating to: ${page}`);
        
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

        // Animate in
        setTimeout(() => {
            toast.classList.remove('translate-x-full');
            toast.classList.add('translate-x-0');
        }, 10);

        // Remove after 4 seconds
        setTimeout(() => {
            toast.classList.add('translate-x-full');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
}

// Global functions for inline event handlers
window.performSearch = () => window.marketPulse?.performSearch();
window.ingestNews = () => window.marketPulse?.ingestNews();
window.generateReport = () => window.marketPulse?.generateReport();
window.fullMarketScan = () => window.marketPulse?.fullMarketScan();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.marketPulse = new MarketPulseAI();
});
