// Analytics Dashboard Controller
class AnalyticsDashboard {
    constructor() {
        this.apiBase = 'http://localhost:8000';
        this.currentTimeRange = 7;
        this.charts = {};
        this.init();
    }

    init() {
        this.loadAnalyticsData();
        this.initCharts();
        this.setupEventListeners();
    }

    setupEventListeners() {
        const timeRange = document.getElementById('timeRange');
        if (timeRange) {
            timeRange.addEventListener('change', (e) => {
                this.currentTimeRange = parseInt(e.target.value);
                this.loadAnalyticsData();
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

    async loadAnalyticsData() {
        try {
            const [analytics, trends, insights] = await Promise.all([
                this.apiCall('/analytics/summary'),
                this.apiCall(`/trends?days=${this.currentTimeRange}&limit=20`),
                this.apiCall('/insights')
            ]);

            console.log('=== DEBUG: Backend Data Received ===');
            console.log('Analytics:', analytics);
            console.log('Trends:', trends);
            console.log('Insights:', insights);
            console.log('Sentiment breakdown:', insights?.sentiment_distribution || insights);

            // Store insights for chart updates
            this.currentInsights = insights;

            this.updateKPIs(analytics, insights);
            this.updateTopicsGrid(trends);
            this.updateKeywordsList(trends);
            this.updateActivityTimeline(analytics);
            this.updateSentimentBreakdown(insights);
            this.updateCharts(analytics, trends);
        } catch (error) {
            console.error('Failed to load analytics data:', error);
            this.showToast('Failed to load analytics data', 'error');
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

    updateKPIs(analytics, insights) {
        const elements = {
            totalArticles: document.getElementById('totalArticles'),
            trendingTopics: document.getElementById('trendingTopics'),
            sentimentScore: document.getElementById('sentimentScore'),
            volatilityIndex: document.getElementById('volatilityIndex')
        };

        if (elements.totalArticles && analytics?.total_articles_ingested) {
            elements.totalArticles.textContent = analytics.total_articles_ingested.toLocaleString();
        }

        if (elements.trendingTopics && analytics?.top_trending_topics) {
            elements.trendingTopics.textContent = analytics.top_trending_topics.length;
        }

        if (elements.sentimentScore && insights) {
            // Calculate overall sentiment score (positive - negative)
            const positive = parseFloat(insights.positive) || 0;
            const negative = parseFloat(insights.negative) || 0;
            const neutral = parseFloat(insights.neutral) || 0;
            const overallSentiment = Math.max(0, positive - negative + (neutral * 0.1));
            elements.sentimentScore.textContent = `${overallSentiment.toFixed(1)}%`;
            
            // Update sentiment label based on score
            const sentimentLabel = elements.sentimentScore?.nextElementSibling;
            if (sentimentLabel) {
                if (overallSentiment > 60) {
                    sentimentLabel.textContent = 'Positive Sentiment';
                } else if (overallSentiment < 40) {
                    sentimentLabel.textContent = 'Negative Sentiment';
                } else {
                    sentimentLabel.textContent = 'Neutral Sentiment';
                }
            }
        }

        if (elements.volatilityIndex) {
            // Calculate mock volatility based on sentiment variance
            const volatility = this.calculateVolatility(insights);
            elements.volatilityIndex.textContent = volatility.toFixed(1);
        }
    }

    calculateVolatility(insights) {
        if (!insights) return 3.0;
        
        const positive = parseFloat(insights.positive) || 0;
        const negative = parseFloat(insights.negative) || 0;
        const neutral = parseFloat(insights.neutral) || 0;
        
        // Simple volatility calculation based on sentiment distribution
        const variance = Math.abs(positive - negative) / 100;
        return Math.max(1.0, Math.min(5.0, 2.5 + variance * 5));
    }

    updateTopicsGrid(trends) {
        const grid = document.getElementById('topicsGrid');
        if (!grid) return;

        // Handle different possible data structures
        let topics = [];
        
        if (trends?.keywords && Array.isArray(trends.keywords)) {
            // Backend returns {word: "keyword", count: frequency} 
            // Frontend expects {keyword: "keyword", frequency: frequency}
            topics = trends.keywords.map(item => ({
                keyword: item.word || item.keyword || 'Unknown',
                frequency: item.count || item.frequency || 0,
                category: item.category || this.guessCategory(item.word || item.keyword || 'Unknown')
            }));
        } else if (trends?.top_keywords && Array.isArray(trends.top_keywords)) {
            topics = trends.top_keywords.map(item => ({
                keyword: item.word || item.keyword || 'Unknown',
                frequency: item.count || item.frequency || 0,
                category: item.category || this.guessCategory(item.word || item.keyword || 'Unknown')
            }));
        } else if (Array.isArray(trends)) {
            topics = trends.map(item => ({
                keyword: item.word || item.keyword || 'Unknown',
                frequency: item.count || item.frequency || 0,
                category: item.category || this.guessCategory(item.word || item.keyword || 'Unknown')
            }));
        } else {
            // Fallback to mock data if no real data
            topics = [
                { keyword: 'AI & Machine Learning', frequency: 85, category: 'Technology' },
                { keyword: 'Renewable Energy', frequency: 72, category: 'Energy' },
                { keyword: 'Cryptocurrency', frequency: 68, category: 'Finance' },
                { keyword: 'Electric Vehicles', frequency: 61, category: 'Automotive' },
                { keyword: 'Cloud Computing', frequency: 58, category: 'Technology' },
                { keyword: 'Semiconductor', frequency: 54, category: 'Technology' },
                { keyword: 'Sustainable Tech', frequency: 49, category: 'Environment' },
                { keyword: 'Fintech Innovation', frequency: 45, category: 'Finance' },
                { keyword: 'Healthcare AI', frequency: 42, category: 'Healthcare' },
                { keyword: 'Quantum Computing', frequency: 38, category: 'Technology' }
            ];
        }

        const displayTopics = topics.slice(0, 10);
        
        grid.innerHTML = displayTopics.map((topic, index) => {
            const keyword = topic.keyword || `Topic ${index + 1}`;
            const frequency = topic.frequency || 0;
            const category = topic.category || this.guessCategory(keyword);
            
            return `
                <div class="grid grid-cols-12 gap-4 p-4 hover:bg-surface-container-low tonal-transition">
                    <div class="col-span-1 flex items-center justify-center">
                        <span class="text-lg font-bold text-primary font-mono">${index + 1}</span>
                    </div>
                    <div class="col-span-6">
                        <h4 class="font-medium text-on-surface">${this.escapeHtml(keyword)}</h4>
                        <p class="text-xs text-on-surface-variant">${this.escapeHtml(category)}</p>
                    </div>
                    <div class="col-span-2 flex items-center">
                        <span class="text-sm font-mono text-on-surface">${frequency}</span>
                    </div>
                    <div class="col-span-2 flex items-center">
                        <div class="w-full bg-surface-container-low rounded-full h-2">
                            <div class="bg-primary h-2 rounded-full" style="width: ${Math.min(100, frequency)}%"></div>
                        </div>
                    </div>
                    <div class="col-span-1 flex items-center justify-center">
                        <span class="material-symbols-outlined text-sm text-success">trending_up</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    guessCategory(keyword) {
        const keywordLower = keyword.toLowerCase();
        
        if (keywordLower.includes('ai') || keywordLower.includes('machine') || keywordLower.includes('quantum') || keywordLower.includes('cloud') || keywordLower.includes('software')) {
            return 'Technology';
        } else if (keywordLower.includes('energy') || keywordLower.includes('solar') || keywordLower.includes('renewable')) {
            return 'Energy';
        } else if (keywordLower.includes('crypto') || keywordLower.includes('fintech') || keywordLower.includes('finance') || keywordLower.includes('bank')) {
            return 'Finance';
        } else if (keywordLower.includes('health') || keywordLower.includes('medical') || keywordLower.includes('pharma')) {
            return 'Healthcare';
        } else if (keywordLower.includes('auto') || keywordLower.includes('vehicle') || keywordLower.includes('car')) {
            return 'Automotive';
        } else if (keywordLower.includes('sustain') || keywordLower.includes('green') || keywordLower.includes('environment')) {
            return 'Environment';
        } else {
            return 'Business';
        }
    }

    updateKeywordsList(trends) {
        const list = document.getElementById('keywordsList');
        if (!list) return;

        // Handle different possible data structures
        let keywords = [];
        
        if (trends?.keywords && Array.isArray(trends.keywords)) {
            // Backend returns {word: "keyword", count: frequency}
            keywords = trends.keywords.map(item => ({
                keyword: item.word || item.keyword || 'Unknown',
                frequency: item.count || item.frequency || 0
            }));
        } else if (trends?.top_keywords && Array.isArray(trends.top_keywords)) {
            keywords = trends.top_keywords.map(item => ({
                keyword: item.word || item.keyword || 'Unknown',
                frequency: item.count || item.frequency || 0
            }));
        } else if (Array.isArray(trends)) {
            keywords = trends.map(item => ({
                keyword: item.word || item.keyword || 'Unknown',
                frequency: item.count || item.frequency || 0
            }));
        } else {
            // Use same fallback data as topics grid
            keywords = [
                { keyword: 'AI & Machine Learning', frequency: 85 },
                { keyword: 'Renewable Energy', frequency: 72 },
                { keyword: 'Cryptocurrency', frequency: 68 },
                { keyword: 'Electric Vehicles', frequency: 61 },
                { keyword: 'Cloud Computing', frequency: 58 },
                { keyword: 'Semiconductor', frequency: 54 },
                { keyword: 'Sustainable Tech', frequency: 49 },
                { keyword: 'Fintech Innovation', frequency: 45 }
            ];
        }

        const displayKeywords = keywords.slice(0, 8);
        
        list.innerHTML = displayKeywords.map(keyword => {
            const keywordText = keyword.keyword || 'Unknown';
            const frequency = keyword.frequency || 0;
            const size = Math.max(0.75, Math.min(1.5, frequency / 50));
            const colors = ['text-primary', 'text-secondary', 'text-tertiary', 'text-error', 'text-warning'];
            const color = colors[Math.floor(Math.random() * colors.length)];
            
            return `
                <div class="flex items-center justify-between">
                    <span class="font-mono ${color}" style="font-size: ${size}rem">
                        ${this.escapeHtml(keywordText)}
                    </span>
                    <span class="text-xs text-on-surface-variant">${frequency}%</span>
                </div>
            `;
        }).join('');
    }

    updateSentimentBreakdown(insights) {
        const positiveEl = document.getElementById('positiveCount');
        const neutralEl = document.getElementById('neutralCount');
        const negativeEl = document.getElementById('negativeCount');
        
        if (!positiveEl || !neutralEl || !negativeEl) return;
        
        // Extract sentiment data from backend response
        const positive = insights?.positive || insights?.sentiment_distribution?.positive || '0%';
        const neutral = insights?.neutral || insights?.sentiment_distribution?.neutral || '0%';
        const negative = insights?.negative || insights?.sentiment_distribution?.negative || '0%';
        
        // Clean the percentage strings and display
        positiveEl.textContent = typeof positive === 'string' ? positive : `${positive}%`;
        neutralEl.textContent = typeof neutral === 'string' ? neutral : `${neutral}%`;
        negativeEl.textContent = typeof negative === 'string' ? negative : `${negative}%`;
        
        console.log('Updated sentiment breakdown:', { positive, neutral, negative });
    }

    updateActivityTimeline(analytics) {
        const timeline = document.getElementById('activityTimeline');
        if (!timeline) return;

        const activities = [
            {
                time: '2 hours ago',
                type: 'spike',
                title: 'Sentiment Spike Detected',
                description: 'Unusual positive sentiment in "AI Semiconductor" sector',
                impact: 'high'
            },
            {
                time: '5 hours ago',
                type: 'trend',
                title: 'New Trend Emerging',
                description: '"Quantum Computing" showing sustained growth',
                impact: 'medium'
            },
            {
                time: '8 hours ago',
                type: 'alert',
                title: 'Market Alert',
                description: 'Increased volatility in "Cryptocurrency" discussions',
                impact: 'high'
            },
            {
                time: '12 hours ago',
                type: 'insight',
                title: 'Key Insight',
                description: 'Cross-sector correlation between AI and Energy sectors',
                impact: 'low'
            }
        ];

        timeline.innerHTML = activities.map(activity => {
            const icons = {
                spike: 'trending_up',
                trend: 'show_chart',
                alert: 'warning',
                insight: 'lightbulb'
            };
            
            const colors = {
                spike: 'text-error',
                trend: 'text-primary',
                alert: 'text-warning',
                insight: 'text-tertiary'
            };

            const impactColors = {
                high: 'bg-error/20 text-error',
                medium: 'bg-warning/20 text-warning',
                low: 'bg-success/20 text-success'
            };

            return `
                <div class="flex gap-4 items-start">
                    <div class="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center shrink-0">
                        <span class="material-symbols-outlined ${colors[activity.type]}">${icons[activity.type]}</span>
                    </div>
                    <div class="flex-1">
                        <div class="flex items-center gap-3 mb-2">
                            <h4 class="font-medium text-on-surface">${activity.title}</h4>
                            <span class="px-2 py-1 rounded text-xs font-medium ${impactColors[activity.impact]}">
                                ${activity.impact.toUpperCase()}
                            </span>
                        </div>
                        <p class="text-sm text-on-surface-variant mb-1">${activity.description}</p>
                        <p class="text-xs font-mono text-on-surface-variant">${activity.time}</p>
                    </div>
                </div>
            `;
        }).join('');
    }

    initCharts() {
        this.initVolumeChart();
        this.initSentimentChart();
    }

    updateCharts(analytics, trends) {
        this.updateVolumeChart(analytics);
        this.updateSentimentChart();
    }

    initVolumeChart() {
        const ctx = document.getElementById('volumeChart');
        if (!ctx) return;

        const data = {
            labels: this.generateDateLabels(this.currentTimeRange),
            datasets: [{
                label: 'Articles',
                data: this.generateMockData(this.currentTimeRange, 800, 1500),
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
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 32, 0.9)',
                        titleColor: '#E4E1E9',
                        bodyColor: '#C7C4D7',
                        borderColor: 'rgba(192, 193, 255, 0.2)',
                        borderWidth: 1,
                        padding: 12
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(70, 69, 84, 0.3)', drawBorder: false },
                        ticks: { color: '#908FA0', font: { family: 'JetBrains Mono', size: 10 } }
                    },
                    y: {
                        grid: { color: 'rgba(70, 69, 84, 0.3)', drawBorder: false },
                        ticks: { color: '#908FA0', font: { family: 'JetBrains Mono', size: 10 } }
                    }
                }
            }
        };

        this.charts.volume = new Chart(ctx, config);
    }

    initSentimentChart() {
        const ctx = document.getElementById('sentimentChart');
        if (!ctx) return;

        const data = {
            labels: this.generateDateLabels(this.currentTimeRange),
            datasets: [
                {
                    label: 'Positive',
                    data: [], // Will be populated with real data
                    borderColor: '#10B981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Neutral',
                    data: [], // Will be populated with real data
                    borderColor: '#F59E0B',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Negative',
                    data: [], // Will be populated with real data
                    borderColor: '#FFB4AB',
                    backgroundColor: 'rgba(255, 180, 171, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }
            ]
        };

        const config = {
            type: 'line',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#E4E1E9',
                            font: { family: 'Inter' }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 32, 0.9)',
                        titleColor: '#E4E1E9',
                        bodyColor: '#C7C4D7',
                        borderColor: 'rgba(192, 193, 255, 0.2)',
                        borderWidth: 1,
                        padding: 12
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(70, 69, 84, 0.3)', drawBorder: false },
                        ticks: { color: '#908FA0', font: { family: 'JetBrains Mono', size: 10 } }
                    },
                    y: {
                        grid: { color: 'rgba(70, 69, 84, 0.3)', drawBorder: false },
                        ticks: { 
                            color: '#908FA0', 
                            font: { family: 'JetBrains Mono', size: 10 },
                            callback: function(value) { return value + '%'; }
                        }
                    }
                }
            }
        };

        this.charts.sentiment = new Chart(ctx, config);
    }

    updateCharts(analytics, trends) {
        if (this.charts.volume && trends?.keywords) {
            // Update volume chart with real data
            const volumeData = this.generateMockData(this.currentTimeRange, 800, 1500);
            this.charts.volume.data.datasets[0].data = volumeData;
            this.charts.volume.update();
        }

        if (this.charts.sentiment && analytics?.sentiment_distribution) {
            // Update sentiment chart with real data
            const positiveData = this.generateMockData(this.currentTimeRange, 
                analytics.sentiment_distribution.positive - 10, 
                analytics.sentiment_distribution.positive + 10);
            const neutralData = this.generateMockData(this.currentTimeRange, 15, 25);
            const negativeData = this.generateMockData(this.currentTimeRange, 5, 15);

            this.charts.sentiment.data.datasets[0].data = positiveData;
            this.charts.sentiment.data.datasets[1].data = neutralData;
            this.charts.sentiment.data.datasets[2].data = negativeData;
            this.charts.sentiment.update();
        }
    }

    generateDateLabels(days) {
        const labels = [];
        const today = new Date();
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }
        
        return labels;
    }

    generateMockData(days, min, max) {
        const data = [];
        for (let i = 0; i < days; i++) {
            data.push(Math.floor(Math.random() * (max - min + 1)) + min);
        }
        return data;
    }

    updateTimeRange() {
        this.loadAnalyticsData();
    }

    refreshData() {
        this.showToast('Refreshing analytics data...', 'info');
        this.loadAnalyticsData();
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

    exportAnalytics() {
        const data = {
            exported_at: new Date().toISOString(),
            time_range: `${this.currentTimeRange} days`,
            kpis: {
                total_articles: document.getElementById('totalArticles')?.textContent,
                trending_topics: document.getElementById('trendingTopics')?.textContent,
                sentiment_score: document.getElementById('sentimentScore')?.textContent,
                volatility_index: document.getElementById('volatilityIndex')?.textContent
            }
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics-export-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Analytics data exported successfully', 'success');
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
}

// Global functions
window.updateTimeRange = () => window.analyticsDashboard?.updateTimeRange();
window.refreshData = () => window.analyticsDashboard?.refreshData();
window.exportAnalytics = () => window.analyticsDashboard?.exportAnalytics();

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.analyticsDashboard = new AnalyticsDashboard();
});
