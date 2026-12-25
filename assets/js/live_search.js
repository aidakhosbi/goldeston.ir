// static/js/live_search.js

;(function () {
    'use strict';

    const CONFIG = {
        minChars: 3,
        debounceDelay: 500,
        searchUrl: '/blog/api/v1/live-search/',
    };

    // ─── دیبانس ───
    function debounce(func, wait) {
        let timeout;
        return function (...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    }

    // ─── فرار از HTML ───
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ─── تزریق استایل‌ها ───
    function injectStyles() {
        if (document.getElementById('live-search-styles')) return;

        const style = document.createElement('style');
        style.id = 'live-search-styles';
        style.textContent = `
            @keyframes liveSearchSpin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }

            @keyframes liveSearchFadeIn {
                from { opacity: 0; transform: translateY(-8px); }
                to { opacity: 1; transform: translateY(0); }
            }

            .ls-dropdown {
                position: absolute;
                top: 100%;
                right: 0;
                left: 0;
                z-index: 9999;
                margin-top: 8px;
                max-height: 420px;
                overflow-y: auto;
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.08);
                background: linear-gradient(145deg, #1a1f35 0%, #0f1225 100%);
                backdrop-filter: blur(20px);
                box-shadow: 0 25px 60px rgba(0,0,0,0.6), 0 0 30px rgba(17,82,212,0.15);
                display: none;
                direction: rtl;
                animation: liveSearchFadeIn 0.2s ease forwards;
            }

            .ls-dropdown::-webkit-scrollbar { width: 4px; }
            .ls-dropdown::-webkit-scrollbar-track { background: transparent; }
            .ls-dropdown::-webkit-scrollbar-thumb {
                background: rgba(255,255,255,0.1);
                border-radius: 4px;
            }

            /* ─── هر آیتم نتیجه ─── */
            .ls-item {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 10px 16px;
                text-decoration: none;
                color: #e2e8f0;
                border-bottom: 1px solid rgba(255,255,255,0.04);
                transition: background 0.2s ease;
                cursor: pointer;
            }

            .ls-item:last-child {
                border-bottom: none;
            }

            .ls-item:hover,
            .ls-item.active {
                background: rgba(17, 82, 212, 0.1);
            }

            .ls-item:hover .ls-title,
            .ls-item.active .ls-title {
                color: #D4AF37;
            }

            /* ─── تصویر ─── */
            .ls-img {
                flex-shrink: 0;
                width: 48px;
                height: 48px;
                border-radius: 8px;
                overflow: hidden;
                border: 1px solid rgba(255,255,255,0.06);
                background: #1e293b;
            }

            .ls-img img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
            }

            /* ─── تایتل ─── */
            .ls-title {
                flex: 1;
                min-width: 0;
                font-size: 0.875rem;
                font-weight: 600;
                color: #f1f5f9;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                line-height: 1.5;
                transition: color 0.2s ease;
            }

            /* ─── فلش ─── */
            .ls-arrow {
                flex-shrink: 0;
                opacity: 0;
                transition: opacity 0.2s ease;
                color: #4b5563;
            }

            .ls-item:hover .ls-arrow,
            .ls-item.active .ls-arrow {
                opacity: 1;
            }

            /* ─── هدر و وضعیت‌ها ─── */
            .ls-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 10px 16px 8px;
                border-bottom: 1px solid rgba(255,255,255,0.06);
                font-size: 0.7rem;
                color: #64748b;
            }

            .ls-status {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 28px 16px;
                text-align: center;
                font-size: 0.8rem;
                color: #64748b;
            }

            .ls-status.error { color: #ef4444; }

            .ls-spinner {
                animation: liveSearchSpin 1s linear infinite;
                margin-bottom: 8px;
            }
        `;
        document.head.appendChild(style);
    }

    // ─── ساخت Dropdown ───
    function createDropdown(input) {
        const existing = input.parentElement.querySelector('.ls-dropdown');
        if (existing) return existing;

        const dropdown = document.createElement('div');
        dropdown.className = 'ls-dropdown';
        dropdown.setAttribute('role', 'listbox');
        dropdown.setAttribute('aria-label', 'نتایج جستجو');

        input.parentElement.style.position = 'relative';
        input.parentElement.appendChild(dropdown);

        return dropdown;
    }

    // ─── حالت بارگذاری ───
    function showLoading(dropdown) {
        dropdown.innerHTML = `
            <div class="ls-status">
                <svg class="ls-spinner" width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="#1152d4" stroke-width="3"
                            stroke-dasharray="32" stroke-linecap="round"/>
                </svg>
                <span>در حال جستجو...</span>
            </div>
        `;
        dropdown.style.display = 'block';
    }

    // ─── حالت بدون نتیجه ───
    function showNoResults(dropdown, query) {
        dropdown.innerHTML = `
            <div class="ls-status">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                     stroke="#334155" stroke-width="1.5" style="margin-bottom:12px">
                    <circle cx="11" cy="11" r="8"/>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    <line x1="8" y1="11" x2="14" y2="11"/>
                </svg>
                <span>نتیجه‌ای برای «<strong style="color:#D4AF37">${escapeHtml(query)}</strong>» یافت نشد.</span>
            </div>
        `;
        dropdown.style.display = 'block';
    }

    // ─── نمایش نتایج ───
    function showResults(dropdown, results, query) {
        dropdown.innerHTML = '';

        // هدر
        const header = document.createElement('div');
        header.className = 'ls-header';
        header.innerHTML = `<span>${results.length} نتیجه</span><span>جستجو: ${escapeHtml(query)}</span>`;
        dropdown.appendChild(header);

        // آیتم‌ها — فقط عکس + تایتل
        results.forEach((result, index) => {
            const a = document.createElement('a');
            a.href = result.url;
            a.className = 'ls-item';
            a.setAttribute('role', 'option');
            a.setAttribute('data-index', index);

            // ساخت تصویر
            let imgHtml = '';
            if (result.image_url) {
                imgHtml = `
                    <div class="ls-img">
                        <img src="${escapeHtml(result.image_url)}" alt="${escapeHtml(result.title)}" loading="lazy">
                    </div>
                `;
            } else {
                imgHtml = `
                    <div class="ls-img" style="display:flex;align-items:center;justify-content:center">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="1.5">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                            <circle cx="8.5" cy="8.5" r="1.5"/>
                            <polyline points="21 15 16 10 5 21"/>
                        </svg>
                    </div>
                `;
            }

            a.innerHTML = `
                ${imgHtml}
                <span class="ls-title">${escapeHtml(result.title)}</span>
                <span class="ls-arrow">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                </span>
            `;

            dropdown.appendChild(a);
        });

        dropdown.style.display = 'block';
    }

    // ─── مخفی کردن ───
    function hideDropdown(dropdown) {
        if (dropdown) dropdown.style.display = 'none';
    }

    // ─── ناوبری کیبورد ───
    function setupKeyboardNav(input, dropdown) {
        let activeIndex = -1;

        input.addEventListener('keydown', function (e) {
            const items = dropdown.querySelectorAll('.ls-item');
            if (!items.length) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeIndex = Math.min(activeIndex + 1, items.length - 1);
                updateActive(items, activeIndex);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeIndex = Math.max(activeIndex - 1, -1);
                updateActive(items, activeIndex);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeIndex >= 0 && items[activeIndex]) {
                    window.location.href = items[activeIndex].href;
                }
            } else if (e.key === 'Escape') {
                hideDropdown(dropdown);
                input.blur();
                activeIndex = -1;
            }
        });

        input.addEventListener('input', () => { activeIndex = -1; });
    }

    function updateActive(items, activeIndex) {
        items.forEach((item, i) => {
            if (i === activeIndex) {
                item.classList.add('active');
                item.scrollIntoView({ block: 'nearest' });
            } else {
                item.classList.remove('active');
            }
        });
    }

    // ─── درخواست جستجو ───
    async function performSearch(query, dropdown) {
        showLoading(dropdown);

        try {
            const resp = await fetch(
                `${CONFIG.searchUrl}?q=${encodeURIComponent(query)}`,
                {
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json',
                    },
                }
            );

            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

            const data = await resp.json();

            if (data.success && data.results && data.results.length > 0) {
                showResults(dropdown, data.results, query);
            } else {
                showNoResults(dropdown, query);
            }
        } catch (err) {
            console.error('Live Search Error:', err);
            dropdown.innerHTML = `
                <div class="ls-status error">خطا در برقراری ارتباط. لطفاً دوباره تلاش کنید.</div>
            `;
            dropdown.style.display = 'block';
        }
    }

    // ─── مقداردهی اولیه ───
    function init() {
        injectStyles();

        const inputs = document.querySelectorAll('input[data-live-search="true"]');

        if (!inputs.length) {
            console.warn('Live Search: فیلد جستجویی یافت نشد.');
            return;
        }

        inputs.forEach((input) => {
            input.setAttribute('role', 'combobox');
            input.setAttribute('aria-autocomplete', 'list');
            input.setAttribute('aria-expanded', 'false');
            input.setAttribute('autocomplete', 'off');

            const dropdown = createDropdown(input);

            const debouncedSearch = debounce((q) => {
                if (q.length >= CONFIG.minChars) {
                    performSearch(q, dropdown);
                    input.setAttribute('aria-expanded', 'true');
                } else {
                    hideDropdown(dropdown);
                    input.setAttribute('aria-expanded', 'false');
                }
            }, CONFIG.debounceDelay);

            input.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                if (val.length < CONFIG.minChars) {
                    hideDropdown(dropdown);
                    input.setAttribute('aria-expanded', 'false');
                    return;
                }
                debouncedSearch(val);
            });

            input.addEventListener('focus', function () {
                if (this.value.trim().length >= CONFIG.minChars && dropdown.innerHTML) {
                    dropdown.style.display = 'block';
                    input.setAttribute('aria-expanded', 'true');
                }
            });

            setupKeyboardNav(input, dropdown);
        });

        // بستن با کلیک بیرون
        document.addEventListener('click', (e) => {
            inputs.forEach((input) => {
                const dd = input.parentElement.querySelector('.ls-dropdown');
                if (dd && !input.parentElement.contains(e.target)) {
                    hideDropdown(dd);
                    input.setAttribute('aria-expanded', 'false');
                }
            });
        });

        // میانبر / برای فوکوس جستجو
        document.addEventListener('keydown', (e) => {
            if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
                e.preventDefault();
                inputs[0].focus();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
