const API_BASE = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", () => {
    // Navigation Logic
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.content-view');
    const pageTitle = document.getElementById('page-title');

    const titles = {
        'dashboard': 'Dashboard Overview',
        'ingest': 'Pipeline Operation',
        'search': 'Intelligence Search',
        'trends': 'Keyword Trends'
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-target');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            views.forEach(v => v.classList.remove('active'));
            document.getElementById(target).classList.add('active');
            
            pageTitle.innerText = titles[target];

            // Lazy load specific views
            if (target === 'dashboard') fetchDashboard();
            if (target === 'trends') fetchTrends();
        });
    });

    // Initial Load
    fetchDashboard();

    // Setup Ingestion form
    const ingestForm = document.getElementById('ingest-form');
    ingestForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const topic = document.getElementById('topic').value;
        const statusBox = document.getElementById('ingest-status');
        const btn = document.getElementById('ingest-btn');
        
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Triggering...';
        
        try {
            let url = `${API_BASE}/ingest`;
            if (topic.trim()) {
                url += `?topic=${encodeURIComponent(topic)}`;
            }
            
            let res = await fetch(url, { method: "POST" });
            let data = await res.json();
            
            statusBox.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${data.message || 'Pipeline activated background worker.'} Check Dashboard in a few minutes.`;
            statusBox.classList.remove('hidden');
        } catch (error) {
            statusBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:var(--sentiment-neg)"></i> Pipeline failed: ${error}`;
            statusBox.classList.remove('hidden');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Execute Fetch';
        }
    });

    // Setup Search
    const searchSubmit = document.getElementById('search-submit');
    searchSubmit.addEventListener('click', performSearch);
    document.getElementById('search-input').addEventListener('keypress', (e) => {
        if(e.key === 'Enter') performSearch();
    });
});

async function fetchDashboard() {
    try {
        const res = await fetch(`${API_BASE}/analytics/summary`);
        if (!res.ok) throw new Error("Backend not responding yet");
        const data = await res.json();
        
        let total = data.total_articles_ingested || 0;
        
        // Render Top Cards
        const grid = document.getElementById('summary-grid');
        grid.innerHTML = `
            <div class="stat-card glass-panel">
                <h4>Total Processed</h4>
                <div class="value">${total}</div>
                <div class="trend pos"><i class="fa-solid fa-arrow-up"></i> Live Tracking</div>
            </div>
             <div class="stat-card glass-panel">
                <h4>Trending Topics</h4>
                <div class="value">${data.top_trending_topics ? data.top_trending_topics.length : 0}</div>
                <div class="trend" style="color:var(--text-muted)">Discovered Keywords</div>
            </div>
            <div class="stat-card glass-panel">
                <h4>Avg Trend Score</h4>
                <div class="value">${data.average_trend_score ? parseFloat(data.average_trend_score).toFixed(2) : 0}</div>
                <div class="trend ${data.average_trend_score > 0 ? 'pos' : 'neg'}"><i class="fa-solid fa-chart-line"></i> Market Heat</div>
            </div>
            <div class="stat-card glass-panel">
                <h4>Time Horizon</h4>
                <div class="trend" style="font-size:1rem; margin-top:10px;"><i class="fa-regular fa-clock"></i> Rolling Window</div>
            </div>
        `;

        // Render Sentiment Bars
        let sentimentHTML = "";
        let dist = data.sentiment_distribution;
        if(dist) {
            const renderBar = (label, countStr, colorClass) => {
                let count = parseInt(countStr) || 0;
                let p = total > 0 ? ((count/total) * 100).toFixed(1) : 0;
                return `<div style="margin-bottom:12px">
                            <div style="display:flex; justify-content:space-between; font-size:0.9rem;">
                                <span>${label} (${count})</span> <span>${p}%</span>
                            </div>
                            <div class="prog-bar-bg"><div class="prog-bar-fill" style="width:${p}%; background:var(${colorClass})"></div></div>
                        </div>`;
            };
            sentimentHTML += renderBar("Positive", dist.positive, "--sentiment-pos");
            sentimentHTML += renderBar("Neutral", dist.neutral, "--sentiment-neu");
            sentimentHTML += renderBar("Negative", dist.negative, "--sentiment-neg");
        }
        document.getElementById('sentiment-bars').innerHTML = sentimentHTML || '<p>No data analyzed yet.</p>';

        // Render Top Trends
        let trendsHTML = "";
        if(data.top_trending_topics && data.top_trending_topics.length > 0) {
            data.top_trending_topics.slice(0, 5).forEach((t, i) => {
                trendsHTML += `<li class="trend-item">
                    <div class="trend-word"><span class="trend-rank">${i+1}</span> <span style="text-transform: capitalize;">${t}</span></div>
                    <span class="trend-score"><i class="fa-solid fa-fire" style="color:var(--primary)"></i></span>
                </li>`;
            });
        } else {
             trendsHTML = `<li>No trends calculated yet.</li>`;
        }
        document.getElementById('dashboard-trends').innerHTML = trendsHTML;

    } catch (e) {
        console.error(e);
        document.getElementById('summary-grid').innerHTML = `<div class="glass-panel" style="padding:20px;grid-column:1/-1;">Error loading dashboard. Run Ingestion first!</div>`;
    }
}

async function performSearch() {
    const q = document.getElementById('search-input').value;
    const grid = document.getElementById('article-results');
    
    grid.innerHTML = '<div class="empty-state"><i class="fa-solid fa-spinner fa-spin"></i> Searching database...</div>';
    
    try {
        const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(q)}&limit=20`);
        const data = await res.json();
        
        if (data.results.length === 0) {
            grid.innerHTML = '<div class="empty-state">No matching intelligence found.</div>';
            return;
        }
        
        let html = '';
        data.results.forEach(a => {
            let sClass = 'neutral';
            if (a.score > 0.1) sClass = 'positive';
            if (a.score < -0.1) sClass = 'negative';

            html += `
            <div class="article-card glass-panel" style="border-top: 3px solid var(--sentiment-${sClass === 'positive' ? 'pos' : (sClass==='negative'?'neg':'neu')})">
                <h4>${a.title}</h4>
                <p><strong>Keywords:</strong> ${a.keywords && a.keywords.length ? a.keywords.join(', ') : 'None extracted'}</p>
                <div class="article-meta">
                    <span><i class="fa-solid fa-folder"></i> ${a.category ? a.category.toUpperCase() : 'UNKNOWN'}</span>
                    <span class="badge ${sClass}">${a.sentiment || 'Neutral'}</span>
                </div>
            </div>`;
        });
        grid.innerHTML = html;
        
    } catch (error) {
        grid.innerHTML = `<div class="empty-state">Error searching: ${error}</div>`;
    }
}

async function fetchTrends() {
    try {
        // We'll just grab the summary's top 20 trends if standard trend endpoint doesn't support cloud formatting easily
        const res = await fetch(`${API_BASE}/analytics/summary`);
        const data = await res.json();
        
        let html = '';
        if(data.top_trending_topics) {
            data.top_trending_topics.forEach((t, i) => {
                let scale = Math.max(0.8, 1.4 - (i * 0.05));
                html += `<span class="trend-pill" style="transform: scale(${scale});">${t}</span>`;
            });
        }
        document.getElementById('full-trend-cloud').innerHTML = html;
    } catch(e) {
        console.error(e);
    }
}
