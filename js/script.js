/* Jong Express Property — Portal Search, Filter, & Detail Engine */
(function () {
    'use strict';

    const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSaVVVJKkYOYo7Gs1vXMme9mBWAEtQUGkFbB7wcL_n-IGGkFzzwvq2yxQgWKuhyZKe-J4tYza3yzLtO/pub?output=csv';
    const PAGE_SIZE = 12;

    const MIRI_AREAS = [
        { slug: 'pujut', name: 'Pujut', seoPath: '/area/pujut', re: /\bpujut\b/i },
        { slug: 'senadin', name: 'Senadin', seoPath: '/area/senadin', re: /senadin|curtin|riverview|paradise park|greenville/i },
        { slug: 'permyjaya', name: 'Permyjaya', seoPath: '/area/permyjaya', re: /perm\s?y|desa pujut|desa bahagia|desa murni|southlake|tudan/i },
        { slug: 'lutong', name: 'Lutong', seoPath: '/area/lutong', re: /lutong/i },
        { slug: 'riam', name: 'Riam', seoPath: '/area/riam', re: /\briam\b|morsjaya|serene heights|prosperity garden|the heights/i },
        { slug: 'luak', name: 'Luak', seoPath: '/area/luak', re: /luak|bakam|lambir|phoenix garden|tukau|amfield|hillside/i },
        { slug: 'lopeng', name: 'Lopeng', seoPath: '/area/lopeng', re: /lopeng/i },
        { slug: 'piasau', name: 'Piasau', seoPath: '/area/piasau', re: /piasau|pulau melayu/i },
        { slug: 'taman-bayshore', name: 'Taman Bayshore', seoPath: '/area/taman-bayshore', re: /bayshore/i },
        { slug: 'krokop', name: 'Krokop', seoPath: '/area/krokop', re: /krokop|jee foh/i },
        { slug: 'marina', name: 'Marina', seoPath: '/area/marina', re: /marina|brighton/i },
        { slug: 'times-square', name: 'Times Square', seoPath: null, re: /times\s*square/i },
        { slug: 'boulevard', name: 'Boulevard', seoPath: null, re: /boulevard|101 commercial|desa seri|saberkas|mciti/i },
        { slug: 'pelita', name: 'Pelita', seoPath: null, re: /pelita|yakin|duranta|mdl garden|stirling/i },
        { slug: 'taman-tunku', name: 'Taman Tunku', seoPath: null, re: /taman tunku|taman jelita|palm villa|taman wang|da sing/i },
        { slug: 'airport', name: 'Airport', seoPath: null, re: /airport|taman delight|interhill|lite view/i },
        { slug: 'eastwood', name: 'Eastwood / Bypass', seoPath: null, re: /eastwood|bypass|richmond park|capital commercial|ardence/i },
        { slug: 'town', name: 'Town Area', seoPath: null, re: /town area|town miri|north yu seng|hokkien|cythula|merbau|haji lampan|old man street/i }
    ];

    const CATEGORY_LABELS = {
        house: 'House',
        commercial: 'Shop / Commercial',
        warehouse: 'Warehouse / Factory',
        condo: 'Apartment / Condo',
        land: 'Land',
        project: 'New Project'
    };

    const SALE_PRICE_RANGES = [
        { value: 'all', label: 'Any Price' },
        { value: '0-500000', label: 'Under RM 500,000' },
        { value: '500000-800000', label: 'RM 500,000 – RM 800,000' },
        { value: '800000-1200000', label: 'RM 800,000 – RM 1.2M' },
        { value: '1200000-2000000', label: 'RM 1.2M – RM 2M' },
        { value: '2000000-999999999', label: 'Above RM 2M' }
    ];

    const RENT_PRICE_RANGES = [
        { value: 'all', label: 'Any Monthly Rent' },
        { value: '0-1500', label: 'Under RM 1,500 / mo' },
        { value: '1500-2500', label: 'RM 1,500 – RM 2,500 / mo' },
        { value: '2500-5000', label: 'RM 2,500 – RM 5,000 / mo' },
        { value: '5000-999999', label: 'Above RM 5,000 / mo' }
    ];

    const ALL_PRICE_RANGES = [
        { value: 'all', label: 'Any Price' },
        { value: '0-20000', label: 'Rentals (Under RM 20,000/mo)' },
        { value: '20001-500000', label: 'Buy: Under RM 500,000' },
        { value: '500000-800000', label: 'Buy: RM 500,000 – RM 800,000' },
        { value: '800000-1200000', label: 'Buy: RM 800,000 – RM 1.2M' },
        { value: '1200000-2000000', label: 'Buy: RM 1.2M – RM 2M' },
        { value: '2000000-999999999', label: 'Buy: Above RM 2M' }
    ];

    // App State
    let rawProperties = [];
    let normalizedProperties = [];
    let filteredProperties = [];
    let currentLimit = PAGE_SIZE;
    let currentMarket = 'all'; // 'all' | 'buy' | 'rent' | 'project'
    let currentView = 'grid';  // 'grid' | 'list'
    let activeSuggestionIdx = -1;
    let currentSuggestions = [];
    let currentModalImages = [];
    let currentModalImgIdx = 0;
    let currentModalProp = null;
    let searchDebounceTimer = null;

    window.allPropertyData = [];

    // ------------------------------------------------------------------ Helpers

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function cleanText(str) {
        if (!str) return '';
        let out = String(str)
            .normalize('NFKD')
            .replace(/\u3164/g, ' ')
            .replace(/PeRM\s*y/gi, 'Permy')
            .replace(/SupeRM\s*arket/gi, 'Supermarket')
            .replace(/InteRM\s*ediate/gi, 'Intermediate')
            .replace(/PhaRM\s*acy/gi, 'Pharmacy')
            .replace(/FoRM\s*/gi, 'Form')
            .replace(/RM\s{2,}/g, 'RM ')
            .replace(/\r\n/g, '\n')
            .replace(/\r/g, '\n');
        return out.trim();
    }

    function cleanTitle(str) {
        return cleanText(str)
            .replace(/^[\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF\s!]+/, '')
            .replace(/[\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF\s!]+$/, '')
            .replace(/\s{2,}/g, ' ')
            .replace(/\s+,/g, ',')
            .trim();
    }

    function localPhoto(url) {
        const u = String(url || '').trim();
        if (!u) return '';
        const m = u.match(/^https:\/\/raw\.githubusercontent\.com\/JKS-1234\/JongExpressProperty\/[^/]+\/photos\/(.+)$/);
        if (m) {
            return 'photos/' + m[1].replace(/:/g, '-');
        }
        return u;
    }

    function slugify(value) {
        return String(value || '')
            .normalize('NFKC')
            .toLowerCase()
            .trim()
            .replace(/&/g, 'and')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'property';
    }

    function getPropertyPagePath(title) {
        return '/property/' + slugify(title);
    }

    function getPropertyPageUrl(title) {
        return 'https://jongexpressproperty.online' + getPropertyPagePath(title);
    }

    function getYouTubeEmbedUrl(url) {
        if (!url || (!url.includes('youtube.com') && !url.includes('youtu.be'))) {
            return null;
        }
        const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        if (match && match[2].length === 11) {
            return 'https://www.youtube.com/embed/' + match[2];
        }
        return null;
    }

    function parsePrice(rawPrice, status) {
        const raw = cleanText(rawPrice);
        if (!raw) {
            return { num: null, display: 'Price on Request', note: '' };
        }

        let note = '';
        if (/^start\s*from/i.test(raw) || /^from\s+/i.test(raw)) {
            note = 'From';
        } else {
            const floorMatch = raw.match(/^(ground|1st|2nd|3rd|first|second|third)\s*floor/i);
            if (floorMatch) {
                note = floorMatch[0].replace(/\b\w/g, c => c.toUpperCase());
            }
        }

        const milMatch = raw.match(/RM\s*([\d,.]+)\s*(mil|million|m)\b/i);
        let num = null;
        if (milMatch) {
            const val = parseFloat(milMatch[1].replace(/,/g, ''));
            if (!isNaN(val)) num = Math.round(val * 1000000);
        } else {
            const kMatch = raw.match(/RM\s*([\d,.]+)\s*k\b/i);
            if (kMatch) {
                const val = parseFloat(kMatch[1].replace(/,/g, ''));
                if (!isNaN(val)) num = Math.round(val * 1000);
            } else {
                const stdMatch = raw.match(/RM\s*([\d,]+(?:\.\d+)?)/i) || raw.match(/([\d,]+(?:\.\d+)?)/);
                if (stdMatch) {
                    const val = parseFloat(stdMatch[1].replace(/,/g, ''));
                    if (!isNaN(val)) {
                        // Guard against shorthand like "RM 1.30" meaning 1.3M on a sale listing
                        if (status !== 'rent' && val > 0 && val < 50) {
                            num = Math.round(val * 1000000);
                        } else {
                            num = val;
                        }
                    }
                }
            }
        }

        if (num === null) {
            return { num: null, display: raw, note: '' };
        }

        const hasCents = num % 1 !== 0 && num < 50000;
        const formattedNumber = num.toLocaleString('en-MY', {
            minimumFractionDigits: hasCents ? 2 : 0,
            maximumFractionDigits: hasCents ? 2 : 0
        });

        const isRent = status === 'rent' || /per\s*month|\/\s*mo/i.test(raw);
        const display = 'RM ' + formattedNumber + (isRent ? ' / mo' : '');
        return { num: num, display: display, note: note };
    }

    function detectAreas(rawArea, title) {
        const hay = (rawArea + ' ' + title).toLowerCase();
        const matched = [];
        MIRI_AREAS.forEach(a => {
            if (a.re.test(hay)) matched.push(a.slug);
        });
        return matched;
    }

    function getPrimaryAreaLabel(matchedSlugs, rawArea) {
        if (matchedSlugs.length > 0) {
            const first = MIRI_AREAS.find(a => a.slug === matchedSlugs[0]);
            if (first) return first.name + ', Miri';
        }
        const cleaned = cleanText(rawArea).split('/')[0].trim();
        return cleaned ? cleaned + ', Miri' : 'Miri, Sarawak';
    }

    function detectCategory(rawType, title) {
        const t = rawType.toLowerCase();
        const titleL = title.toLowerCase();
        if (t.includes('project') || t.includes('developer')) return 'project';
        if (t.includes('land') || /\bland\b/.test(titleL)) return 'land';
        if (t.includes('apartment') || t.includes('condo') || /condo|suite|apartment/.test(titleL)) return 'condo';
        if (/warehouse|factory|industrial/.test(titleL) && !/\bland\b/.test(titleL)) return 'warehouse';
        if (t.includes('shop') || t.includes('commercial') || /shoplot|shophouse|commercial|recreational hall|office/.test(titleL)) return 'commercial';
        return 'house';
    }

    function extractSpecs(row, desc) {
        let beds = null;
        let baths = null;

        const rawBeds = String(row['Room'] || row['room'] || row['Bedrooms'] || '').trim();
        const rawBaths = String(row['Toilet'] || row['toilet'] || row['Bathrooms'] || '').trim();

        if (rawBeds && /^\d+/.test(rawBeds)) {
            beds = parseInt(rawBeds, 10);
        } else {
            const m = desc.match(/(\d+)\s*(?:bedrooms?|beds?\b)/i);
            if (m) beds = parseInt(m[1], 10);
        }

        if (rawBaths && /^\d+/.test(rawBaths)) {
            baths = parseInt(rawBaths, 10);
        } else {
            const m = desc.match(/(\d+)\s*(?:bathrooms?|baths?|toilets?)/i);
            if (m) baths = parseInt(m[1], 10);
        }

        let builtUp = '';
        const builtMatch = desc.match(/built[\s-]*up[^0-9\n]{0,22}([\d,]+(?:\.\d+)?)\s*\+?\s*(?:sq\.?\s*ft|sqft|sf)/i)
            || desc.match(/([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*ft|sqft)\b/i);
        if (builtMatch) {
            builtUp = builtMatch[1] + ' sq.ft';
        }

        let landSize = '';
        const landMatch = desc.match(/land\s*size[^0-9\n]{0,22}([\d,]+(?:\.\d+)?(?:\s*-\s*[\d,]+(?:\.\d+)?)?)\s*\+?\s*(?:points?|pts?)/i)
            || desc.match(/([\d.]+)\+?\s*(?:points?|pts)\b/i);
        if (landMatch) {
            landSize = landMatch[1] + ' pts';
        }

        let furnishing = '';
        const furnMatch = desc.match(/(fully\s*furnished|partially\s*furnished|partly\s*furnished|unfurnished)/i);
        if (furnMatch) {
            furnishing = furnMatch[1].replace(/\b\w/g, c => c.toUpperCase()).replace('Partly', 'Partially');
        }

        return { beds, baths, builtUp, landSize, furnishing };
    }

    function normalizeProperty(row, index) {
        const rawTitle = String(row['Property Name'] || '').trim();
        if (!rawTitle) return null;

        const title = cleanTitle(rawTitle) || rawTitle;
        const rawStatus = String(row['Status'] || 'Sale').toLowerCase().trim();
        let status = 'sale';
        if (rawStatus.includes('rent')) status = 'rent';
        else if (rawStatus.includes('sold')) status = 'sold';

        const rawType = cleanText(row['Type'] || '');
        const rawArea = cleanText(row['Area'] || '');
        const desc = cleanText(row['The Good (Pros)'] || '');

        const category = detectCategory(rawType, title);
        const isProject = category === 'project';
        const areaSlugs = detectAreas(rawArea, title);
        const displayArea = getPrimaryAreaLabel(areaSlugs, rawArea);
        const priceInfo = parsePrice(row['Price'], status);
        const specs = extractSpecs(row, desc);

        const images = String(row['Image Name'] || '')
            .split(',')
            .map(s => localPhoto(s))
            .filter(Boolean);

        // Build rich normalized search index
        const areaNames = areaSlugs.map(slug => {
            const a = MIRI_AREAS.find(x => x.slug === slug);
            return a ? a.name : slug;
        }).join(' ');

        const statusSynonyms = status === 'rent'
            ? 'rent for rent rental lease to let'
            : status === 'sold'
                ? 'sold'
                : 'sale buy for sale sub-sale subsale';

        const bedText = specs.beds ? `${specs.beds} bedroom ${specs.beds} bedrooms ${specs.beds} bed ${specs.beds} room` : '';
        const bathText = specs.baths ? `${specs.baths} bathroom ${specs.baths} bath ${specs.baths} toilet` : '';

        // Normalize hyphens & common real estate phrases inside searchBlob
        const searchBlob = [
            title,
            rawTitle,
            rawArea,
            areaNames,
            rawType,
            CATEGORY_LABELS[category],
            statusSynonyms,
            priceInfo.display,
            row['Price'] || '',
            desc,
            bedText,
            bathText,
            specs.builtUp,
            specs.landSize,
            specs.furnishing,
            isProject ? 'new project developer launch' : ''
        ].join(' ')
            .toLowerCase()
            .replace(/semi[-\s]?detached/g, 'semi detached semi-detached semid semi d')
            .replace(/double\s*storey/g, 'double storey 2 storey 2-storey dsth')
            .replace(/single\s*storey/g, 'single storey 1 storey 1-storey ssth')
            .replace(/triple\s*storey|three\s*storey/g, 'triple storey three storey 3 storey 3-storey')
            .replace(/shoplot|shop\s*lot|shophouse/g, 'shoplot shop lot shophouse commercial');

        return {
            index: index,
            raw: row,
            title: title,
            rawTitle: rawTitle,
            status: status,
            category: category,
            categoryLabel: CATEGORY_LABELS[category] || 'Property',
            isProject: isProject,
            areaSlugs: areaSlugs,
            displayArea: displayArea,
            rawArea: rawArea,
            priceNum: priceInfo.num,
            priceDisplay: priceInfo.display,
            priceNote: priceInfo.note,
            beds: specs.beds,
            baths: specs.baths,
            builtUp: specs.builtUp,
            landSize: specs.landSize,
            furnishing: specs.furnishing,
            desc: desc,
            images: images,
            firstImage: images[0] || '',
            videoLink: String(row['Video Link'] || '').trim(),
            searchBlob: searchBlob
        };
    }

    // ------------------------------------------------------------------ SVG Icons

    const ICONS = {
        pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
        bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
        bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><line x1="10" y1="5" x2="8" y2="7"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="7" y1="19" x2="7" y2="21"/><line x1="17" y1="19" x2="17" y2="21"/></svg>',
        area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
        home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
        arrow: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
    };

    // ------------------------------------------------------------------ Data Loading

    function hydrateDataset(rows, isInitial) {
        if (!Array.isArray(rows) || rows.length === 0) return;

        rawProperties = rows;
        window.allPropertyData = rows;
        normalizedProperties = rows
            .map((r, i) => normalizeProperty(r, i))
            .filter(Boolean);

        populateAreaFilter();
        updatePriceFilterOptions();
        renderNeighbourhoodDirectory();
        updateHeroStats();

        if (isInitial) {
            applyUrlParams();
        }

        filterProperties();

        if (isInitial) {
            const urlParams = new URLSearchParams(window.location.search);
            const sharedId = urlParams.get('p');
            if (sharedId !== null) {
                const idx = parseInt(sharedId, 10);
                if (!isNaN(idx) && normalizedProperties.some(p => p.index === idx)) {
                    openModal(idx);
                }
            }
        }
    }

    function updateHeroStats() {
        const activeCount = normalizedProperties.filter(p => p.status !== 'sold').length;
        const statCount = document.getElementById('stat-total-listings');
        if (statCount && activeCount > 0) {
            statCount.textContent = activeCount + '+';
        }
    }

    function populateAreaFilter() {
        const areaSelect = document.getElementById('areaFilter');
        if (!areaSelect) return;
        const previousVal = areaSelect.value || 'all';

        const counts = {};
        normalizedProperties.forEach(p => {
            if (p.status === 'sold') return;
            p.areaSlugs.forEach(slug => {
                counts[slug] = (counts[slug] || 0) + 1;
            });
        });

        let optionsHtml = '<option value="all">All Miri Areas</option>';
        MIRI_AREAS.forEach(area => {
            const c = counts[area.slug] || 0;
            if (c > 0) {
                optionsHtml += `<option value="${area.slug}">${escapeHtml(area.name)} (${c})</option>`;
            }
        });

        areaSelect.innerHTML = optionsHtml;
        if (Array.from(areaSelect.options).some(opt => opt.value === previousVal)) {
            areaSelect.value = previousVal;
        }
    }

    function updatePriceFilterOptions() {
        const priceSelect = document.getElementById('priceFilter');
        if (!priceSelect) return;

        const ranges = currentMarket === 'rent'
            ? RENT_PRICE_RANGES
            : (currentMarket === 'buy' || currentMarket === 'project')
                ? SALE_PRICE_RANGES
                : ALL_PRICE_RANGES;

        const currentVal = priceSelect.value;
        priceSelect.innerHTML = ranges
            .map(r => `<option value="${r.value}">${escapeHtml(r.label)}</option>`)
            .join('');

        if (ranges.some(r => r.value === currentVal)) {
            priceSelect.value = currentVal;
        } else {
            priceSelect.value = 'all';
        }
    }

    function renderNeighbourhoodDirectory() {
        const container = document.getElementById('areas-grid');
        if (!container) return;

        const featuredSlugs = [
            'pujut', 'senadin', 'permyjaya', 'lutong',
            'riam', 'luak', 'lopeng', 'piasau',
            'taman-bayshore', 'krokop', 'marina', 'times-square'
        ];

        const html = featuredSlugs.map(slug => {
            const area = MIRI_AREAS.find(a => a.slug === slug);
            if (!area) return '';
            const activeInArea = normalizedProperties.filter(p => p.status !== 'sold' && p.areaSlugs.includes(slug));
            const saleCount = activeInArea.filter(p => p.status === 'sale').length;
            const rentCount = activeInArea.filter(p => p.status === 'rent').length;
            const summary = `${activeInArea.length} listings · ${saleCount} sale · ${rentCount} rent`;

            return `
                <a href="#properties" class="area-tile" onclick="event.preventDefault(); window.filterByArea('${slug}')">
                    <div>
                        <div class="area-tile-name">${escapeHtml(area.name)}</div>
                        <div class="area-tile-meta">${escapeHtml(summary)}</div>
                    </div>
                    <span class="area-tile-arrow">${ICONS.arrow}</span>
                </a>
            `;
        }).join('');

        container.innerHTML = html;
    }

    // ------------------------------------------------------------------ Filtering & Sorting

    function parseSearchTokens(query) {
        let q = cleanText(query).toLowerCase();
        q = q.replace(/semi[-\s]?d\b/g, 'semi detached');
        return q.split(/\s+/).filter(Boolean);
    }

    function filterProperties() {
        const searchBar = document.getElementById('searchBar');
        const typeSelect = document.getElementById('typeFilter');
        const areaSelect = document.getElementById('areaFilter');
        const priceSelect = document.getElementById('priceFilter');
        const bedroomSelect = document.getElementById('bedroomFilter');
        const sortSelect = document.getElementById('sortSelect');
        const hideSoldEl = document.getElementById('hideSoldToggle');

        const queryStr = searchBar ? searchBar.value.trim() : '';
        const tokens = parseSearchTokens(queryStr);
        const typeVal = typeSelect ? typeSelect.value : 'all';
        const areaVal = areaSelect ? areaSelect.value : 'all';
        const priceVal = priceSelect ? priceSelect.value : 'all';
        const bedMin = bedroomSelect && bedroomSelect.value !== 'all' ? parseInt(bedroomSelect.value, 10) : 0;
        const sortVal = sortSelect ? sortSelect.value : 'featured';
        const hideSold = hideSoldEl ? hideSoldEl.checked : true;

        // Toggle clear X button
        const clearX = document.getElementById('searchClearBtn');
        if (clearX) {
            clearX.classList.toggle('visible', queryStr.length > 0);
        }

        let minPrice = null;
        let maxPrice = null;
        if (priceVal && priceVal !== 'all' && priceVal.includes('-')) {
            const parts = priceVal.split('-').map(Number);
            minPrice = parts[0];
            maxPrice = parts[1];
        }

        filteredProperties = normalizedProperties.filter(p => {
            if (hideSold && p.status === 'sold') return false;

            if (currentMarket === 'buy' && (p.status !== 'sale' || p.isProject)) return false;
            if (currentMarket === 'rent' && p.status !== 'rent') return false;
            if (currentMarket === 'project' && !p.isProject) return false;

            if (typeVal !== 'all' && p.category !== typeVal) return false;
            if (areaVal !== 'all' && !p.areaSlugs.includes(areaVal)) return false;

            if (minPrice !== null && maxPrice !== null) {
                if (p.priceNum === null) return false;
                if (p.priceNum < minPrice || p.priceNum > maxPrice) return false;
            }

            if (bedMin > 0) {
                if (p.beds === null || p.beds < bedMin) return false;
            }

            if (tokens.length > 0) {
                for (let i = 0; i < tokens.length; i++) {
                    if (!p.searchBlob.includes(tokens[i])) return false;
                }
            }

            return true;
        });

        // Sort
        if (sortVal === 'price-asc') {
            filteredProperties.sort((a, b) => (a.priceNum || Infinity) - (b.priceNum || Infinity));
        } else if (sortVal === 'price-desc') {
            filteredProperties.sort((a, b) => (b.priceNum || -1) - (a.priceNum || -1));
        } else {
            // Featured: preserve natural sheet order, keep sold items at bottom if shown
            filteredProperties.sort((a, b) => {
                if (a.status === 'sold' && b.status !== 'sold') return 1;
                if (a.status !== 'sold' && b.status === 'sold') return -1;
                return a.index - b.index;
            });
        }

        renderCards();
        renderActiveFilterChips(queryStr, typeVal, areaVal, priceVal, bedMin);
    }

    function renderCards() {
        const grid = document.querySelector('.property-grid');
        if (!grid) return;

        const visibleItems = filteredProperties.slice(0, currentLimit);

        if (visibleItems.length === 0) {
            grid.innerHTML = '';
        } else {
            grid.innerHTML = visibleItems.map(p => buildCardHtml(p)).join('');
        }

        const visibleElem = document.getElementById('visible-count');
        const totalElem = document.getElementById('total-count');
        if (visibleElem && totalElem) {
            visibleElem.textContent = String(visibleItems.length);
            totalElem.textContent = String(filteredProperties.length);
        }

        const loadMoreBtn = document.getElementById('loadMoreBtn');
        if (loadMoreBtn) {
            const remaining = filteredProperties.length - visibleItems.length;
            if (remaining > 0) {
                loadMoreBtn.style.display = 'inline-block';
                loadMoreBtn.textContent = `Load More Properties (${remaining} remaining)`;
            } else {
                loadMoreBtn.style.display = 'none';
            }
        }

        const noResultsMsg = document.getElementById('no-results-message');
        if (noResultsMsg) {
            noResultsMsg.style.display = filteredProperties.length === 0 ? 'block' : 'none';
        }
    }

    function buildCardHtml(p) {
        let statusClass = 'card-status-sale';
        let statusLabel = 'For Sale';
        if (p.status === 'sold') {
            statusClass = 'card-status-sold';
            statusLabel = 'Sold';
        } else if (p.status === 'rent') {
            statusClass = 'card-status-rent';
            statusLabel = 'For Rent';
        } else if (p.isProject) {
            statusClass = 'card-status-project';
            statusLabel = 'New Project';
        }

        const specsParts = [];
        if (p.beds) specsParts.push(`<span class="spec-item">${ICONS.bed} ${p.beds} Beds</span>`);
        if (p.baths) specsParts.push(`<span class="spec-item">${ICONS.bath} ${p.baths} Baths</span>`);
        if (p.landSize) specsParts.push(`<span class="spec-item">${ICONS.area} ${escapeHtml(p.landSize)}</span>`);
        else if (p.builtUp) specsParts.push(`<span class="spec-item">${ICONS.area} ${escapeHtml(p.builtUp)}</span>`);

        if (specsParts.length === 0) {
            specsParts.push(`<span class="spec-item">${ICONS.home} ${escapeHtml(p.categoryLabel)}</span>`);
        }

        const photoCountBadge = p.images.length > 1
            ? `<span class="photo-count-tag">${p.images.length} photos</span>`
            : '';

        const waMsg = `Hi Jong, I'm interested in ${p.title} (${p.priceDisplay}) in ${p.displayArea}. Please share more details.`;
        const waHref = `https://wa.me/60169242000?text=${encodeURIComponent(waMsg)}`;

        const imgHtml = p.firstImage
            ? `<img src="${escapeHtml(p.firstImage)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><div class="image-fallback" style="display:none;">${ICONS.home}<span>${escapeHtml(p.displayArea)}</span></div>`
            : `<div class="image-fallback">${ICONS.home}<span>${escapeHtml(p.displayArea)}</span></div>`;

        return `
            <article class="property-card" onclick="window.openModal(${p.index})" tabindex="0" onkeydown="if(event.key==='Enter'){window.openModal(${p.index});}">
                <div class="image-wrapper">
                    <span class="card-status-tag ${statusClass}">${statusLabel}</span>
                    ${photoCountBadge}
                    ${imgHtml}
                </div>
                <div class="card-body-wrap">
                    <div class="property-details">
                        <div class="card-kicker">
                            <span>${escapeHtml(p.categoryLabel)}</span>
                            <span aria-hidden="true">·</span>
                            <span>${escapeHtml(p.furnishing || p.displayArea)}</span>
                        </div>
                        <div class="price-row">
                            <div class="price">${escapeHtml(p.priceDisplay)}</div>
                            ${p.priceNote ? `<span class="price-note">${escapeHtml(p.priceNote)}</span>` : ''}
                        </div>
                        <h3 class="card-title">${escapeHtml(p.title)}</h3>
                        <div class="card-location">${ICONS.pin}<span>${escapeHtml(p.displayArea)}</span></div>
                        <div class="card-specs">${specsParts.join('')}</div>
                    </div>
                    <div class="card-actions">
                        <button type="button" class="card-details-btn" onclick="event.stopPropagation(); window.openModal(${p.index});">View Details</button>
                        <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="card-wa-btn" onclick="event.stopPropagation();">WhatsApp</a>
                    </div>
                </div>
            </article>
        `;
    }

    function renderActiveFilterChips(queryStr, typeVal, areaVal, priceVal, bedMin) {
        const container = document.getElementById('active-filters-bar');
        const resetBtn = document.getElementById('resetFiltersBtn');
        if (!container) return;

        const chips = [];

        if (currentMarket !== 'all') {
            const labels = { buy: 'Buy', rent: 'Rent', project: 'New Projects' };
            chips.push({ label: labels[currentMarket], clear: () => setMarket('all') });
        }
        if (queryStr) {
            chips.push({ label: `"${queryStr}"`, clear: () => { setInputValue('searchBar', ''); resetAndFilter(); } });
        }
        if (typeVal !== 'all') {
            chips.push({ label: CATEGORY_LABELS[typeVal] || typeVal, clear: () => { setInputValue('typeFilter', 'all'); resetAndFilter(); } });
        }
        if (areaVal !== 'all') {
            const area = MIRI_AREAS.find(a => a.slug === areaVal);
            chips.push({ label: area ? area.name : areaVal, clear: () => { setInputValue('areaFilter', 'all'); resetAndFilter(); } });
        }
        if (priceVal !== 'all') {
            const select = document.getElementById('priceFilter');
            const selectedText = select && select.selectedOptions[0] ? select.selectedOptions[0].textContent : priceVal;
            chips.push({ label: selectedText, clear: () => { setInputValue('priceFilter', 'all'); resetAndFilter(); } });
        }
        if (bedMin > 0) {
            chips.push({ label: `${bedMin}+ Beds`, clear: () => { setInputValue('bedroomFilter', 'all'); resetAndFilter(); } });
        }

        container.innerHTML = '';
        chips.forEach(c => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'active-filter-chip';
            btn.innerHTML = `<span>${escapeHtml(c.label)}</span><span aria-hidden="true">&times;</span>`;
            btn.setAttribute('aria-label', `Remove filter ${c.label}`);
            btn.addEventListener('click', c.clear);
            container.appendChild(btn);
        });

        if (resetBtn) {
            resetBtn.hidden = chips.length === 0;
        }
    }

    function setInputValue(id, val) {
        const el = document.getElementById(id);
        if (el) el.value = val;
    }

    // ------------------------------------------------------------------ Autocomplete

    function buildSuggestions(rawQuery) {
        const q = cleanText(rawQuery).toLowerCase();
        const items = [];

        // 1. Matching Areas
        const areaMatches = MIRI_AREAS.map(a => {
            const count = normalizedProperties.filter(p => p.status !== 'sold' && p.areaSlugs.includes(a.slug)).length;
            return { area: a, count };
        }).filter(x => x.count > 0 && (!q || x.area.name.toLowerCase().includes(q) || x.area.slug.includes(q)));

        areaMatches.slice(0, q ? 4 : 6).forEach(x => {
            items.push({
                group: 'Miri Areas',
                kind: 'area',
                title: x.area.name + ', Miri',
                meta: `${x.count} listings`,
                slug: x.area.slug
            });
        });

        // 2. Matching Listings (when user types >= 2 chars)
        if (q.length >= 2) {
            const tokens = parseSearchTokens(q);
            const propMatches = normalizedProperties
                .filter(p => p.status !== 'sold' && tokens.every(t => p.searchBlob.includes(t)))
                .slice(0, 5);

            propMatches.forEach(p => {
                items.push({
                    group: 'Matching Properties',
                    kind: 'property',
                    title: p.title,
                    meta: p.priceDisplay,
                    index: p.index
                });
            });
        }

        return items;
    }

    function renderSuggestions(rawQuery) {
        const dropdown = document.getElementById('search-suggestions');
        if (!dropdown) return;

        currentSuggestions = buildSuggestions(rawQuery);
        activeSuggestionIdx = -1;

        if (currentSuggestions.length === 0) {
            dropdown.hidden = true;
            dropdown.innerHTML = '';
            return;
        }

        let html = '';
        let lastGroup = '';
        currentSuggestions.forEach((item, idx) => {
            if (item.group !== lastGroup) {
                html += `<div class="suggestion-group-label">${escapeHtml(item.group)}</div>`;
                lastGroup = item.group;
            }
            const icon = item.kind === 'area' ? ICONS.pin : ICONS.home;
            html += `
                <button type="button" class="suggestion-item" data-sugg-idx="${idx}">
                    <span class="suggestion-main">
                        ${icon}
                        <span class="suggestion-title">${escapeHtml(item.title)}</span>
                    </span>
                    <span class="suggestion-meta">${escapeHtml(item.meta)}</span>
                </button>
            `;
        });

        dropdown.innerHTML = html;
        dropdown.hidden = false;

        dropdown.querySelectorAll('.suggestion-item').forEach(btn => {
            btn.addEventListener('mousedown', e => {
                e.preventDefault();
                selectSuggestion(parseInt(btn.getAttribute('data-sugg-idx'), 10));
            });
        });
    }

    function closeSuggestions() {
        const dropdown = document.getElementById('search-suggestions');
        if (dropdown) dropdown.hidden = true;
        activeSuggestionIdx = -1;
    }

    function selectSuggestion(idx) {
        const item = currentSuggestions[idx];
        if (!item) return;
        closeSuggestions();

        if (item.kind === 'area') {
            setInputValue('searchBar', '');
            setInputValue('areaFilter', item.slug);
            resetAndFilter();
            scrollToListings();
        } else if (item.kind === 'property') {
            openModal(item.index);
        }
    }

    function scrollToListings() {
        const section = document.getElementById('properties');
        if (section) {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    // ------------------------------------------------------------------ Public Controls

    function setMarket(marketType, btnElement, shouldScroll) {
        currentMarket = marketType;
        document.querySelectorAll('.tab-btn').forEach(tab => {
            const isMatch = tab.getAttribute('data-market') === marketType || tab === btnElement;
            tab.classList.toggle('active', isMatch);
            tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        });
        updatePriceFilterOptions();
        resetAndFilter();
        if (shouldScroll) scrollToListings();
    }

    function resetAndFilter() {
        currentLimit = PAGE_SIZE;
        filterProperties();
    }

    function showMoreListings() {
        currentLimit += PAGE_SIZE;
        filterProperties();
    }

    function clearAllFilters() {
        setInputValue('searchBar', '');
        setInputValue('typeFilter', 'all');
        setInputValue('areaFilter', 'all');
        setInputValue('priceFilter', 'all');
        setInputValue('bedroomFilter', 'all');
        setInputValue('sortSelect', 'featured');
        currentMarket = 'all';
        document.querySelectorAll('.tab-btn').forEach(tab => {
            const isAll = tab.getAttribute('data-market') === 'all';
            tab.classList.toggle('active', isAll);
            tab.setAttribute('aria-selected', isAll ? 'true' : 'false');
        });
        updatePriceFilterOptions();

        if (window.location.search) {
            window.history.replaceState(null, '', window.location.pathname);
        }

        resetAndFilter();
    }

    function quickSearch(keyword) {
        const areaMatch = MIRI_AREAS.find(a => a.name.toLowerCase() === keyword.toLowerCase() || a.slug === keyword.toLowerCase());
        if (areaMatch) {
            filterByArea(areaMatch.slug);
            return;
        }
        setInputValue('searchBar', keyword);
        const newUrl = window.location.pathname + '?q=' + encodeURIComponent(keyword);
        window.history.replaceState(null, '', newUrl);
        resetAndFilter();
        scrollToListings();
    }

    function filterByArea(areaSlug) {
        setInputValue('areaFilter', areaSlug);
        resetAndFilter();
        scrollToListings();
    }

    function setViewMode(mode) {
        currentView = mode;
        const grid = document.querySelector('.property-grid');
        if (grid) {
            grid.classList.toggle('list-view', mode === 'list');
        }
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-view') === mode);
        });
    }

    function applyUrlParams() {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        const market = params.get('market');
        const area = params.get('area');
        const type = params.get('type');

        if (market && ['all', 'buy', 'rent', 'project'].includes(market)) {
            currentMarket = market;
            document.querySelectorAll('.tab-btn').forEach(tab => {
                const isMatch = tab.getAttribute('data-market') === market;
                tab.classList.toggle('active', isMatch);
                tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            });
            updatePriceFilterOptions();
        }
        if (q) setInputValue('searchBar', q);
        if (area) setInputValue('areaFilter', area);
        if (type) setInputValue('typeFilter', type);
    }

    // ------------------------------------------------------------------ Detail Modal & Mortgage Calculator

    function updateModalGalleryImage(idx) {
        if (!currentModalImages.length) return;
        currentModalImgIdx = (idx + currentModalImages.length) % currentModalImages.length;
        const mainImg = document.getElementById('modal-main-img');
        if (mainImg) mainImg.src = currentModalImages[currentModalImgIdx];

        const counter = document.getElementById('gallery-counter');
        if (counter) {
            counter.textContent = `${currentModalImgIdx + 1} / ${currentModalImages.length}`;
        }

        document.querySelectorAll('.modal-thumb').forEach((thumb, i) => {
            thumb.classList.toggle('active', i === currentModalImgIdx);
        });
    }

    function updateMortgageCalculation() {
        if (!currentModalProp || !currentModalProp.priceNum) return;
        const downEl = document.getElementById('calc-down');
        const rateEl = document.getElementById('calc-rate');
        const yearsEl = document.getElementById('calc-years');
        const outEl = document.getElementById('calc-monthly-out');
        const subEl = document.getElementById('calc-sub-out');
        if (!downEl || !rateEl || !yearsEl || !outEl) return;

        const price = currentModalProp.priceNum;
        const downPct = Math.min(90, Math.max(0, parseFloat(downEl.value) || 10));
        const annualRate = Math.min(15, Math.max(0.5, parseFloat(rateEl.value) || 4.0));
        const years = Math.min(35, Math.max(5, parseInt(yearsEl.value, 10) || 35));

        const loanAmount = price * (1 - downPct / 100);
        const monthlyRate = annualRate / 100 / 12;
        const n = years * 12;

        const monthly = monthlyRate === 0
            ? loanAmount / n
            : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);

        outEl.textContent = 'RM ' + Math.round(monthly).toLocaleString('en-MY') + ' / mo';
        if (subEl) {
            subEl.textContent = `Est. loan RM ${Math.round(loanAmount).toLocaleString('en-MY')} (${100 - downPct}% LTV) over ${years} yrs at ${annualRate.toFixed(1)}%`;
        }
    }

    function openModal(index) {
        const prop = normalizedProperties.find(p => p.index === Number(index));
        if (!prop) return;
        currentModalProp = prop;

        // Gallery
        currentModalImages = prop.images.length ? prop.images : ['/src/assets/images/hero_miri_residence_1795951132202.jpg'];
        currentModalImgIdx = 0;

        const prevBtn = document.getElementById('gallery-prev');
        const nextBtn = document.getElementById('gallery-next');
        const counter = document.getElementById('gallery-counter');
        const thumbs = document.getElementById('modal-thumbs');

        const hasMulti = currentModalImages.length > 1;
        if (prevBtn) prevBtn.style.display = hasMulti ? 'inline-flex' : 'none';
        if (nextBtn) nextBtn.style.display = hasMulti ? 'inline-flex' : 'none';
        if (counter) counter.style.display = hasMulti ? 'inline-block' : 'none';

        if (thumbs) {
            if (hasMulti) {
                thumbs.style.display = 'flex';
                thumbs.innerHTML = currentModalImages.map((src, i) =>
                    `<img class="modal-thumb ${i === 0 ? 'active' : ''}" src="${escapeHtml(src)}" alt="Photo ${i + 1}" onclick="window.setModalPhoto(${i})">`
                ).join('');
            } else {
                thumbs.style.display = 'none';
                thumbs.innerHTML = '';
            }
        }
        updateModalGalleryImage(0);

        // Header details
        const statusText = prop.status === 'rent' ? 'For Rent' : prop.status === 'sold' ? 'Sold' : prop.isProject ? 'New Developer Project' : 'For Sale';
        const kickerEl = document.getElementById('modal-kicker');
        if (kickerEl) kickerEl.textContent = `${statusText} · ${prop.categoryLabel}`;

        document.getElementById('modal-title').textContent = prop.title;
        document.getElementById('modal-address').textContent = prop.displayArea;
        document.getElementById('modal-price').textContent = prop.priceNote
            ? `${prop.priceNote} ${prop.priceDisplay}`
            : prop.priceDisplay;

        // Structured Key Facts
        const facts = [
            { label: 'Property Type', value: prop.categoryLabel },
            { label: 'Area', value: prop.displayArea }
        ];
        if (prop.beds) facts.push({ label: 'Bedrooms', value: String(prop.beds) });
        if (prop.baths) facts.push({ label: 'Bathrooms', value: String(prop.baths) });
        if (prop.builtUp) facts.push({ label: 'Built-Up', value: prop.builtUp });
        if (prop.landSize) facts.push({ label: 'Land Size', value: prop.landSize });
        if (prop.furnishing) facts.push({ label: 'Furnishing', value: prop.furnishing });

        document.getElementById('modal-details-checkmarks').innerHTML = facts.map(f => `
            <div class="fact-box">
                <span class="fact-label">${escapeHtml(f.label)}</span>
                <span class="fact-value">${escapeHtml(f.value)}</span>
            </div>
        `).join('');

        // Highlights list
        const lines = prop.desc
            .split('\n')
            .map(l => l.replace(/^[\-\u2022\u27FF\u2705\uFE0F\u21E2\s]+/, '').trim())
            .filter(l => l.length > 2 && l !== '-');

        const listEl = document.getElementById('modal-description-list');
        if (lines.length > 0) {
            listEl.innerHTML = lines.map(l => `<li>${escapeHtml(l)}</li>`).join('');
        } else {
            listEl.innerHTML = '<li>Contact Jong directly for full floor plans, title details, and viewing availability.</li>';
        }

        // Video
        const videoEl = document.getElementById('modal-video');
        if (prop.videoLink) {
            const ytEmbed = getYouTubeEmbedUrl(prop.videoLink);
            if (ytEmbed) {
                videoEl.innerHTML = `<div class="video-container"><iframe src="${escapeHtml(ytEmbed)}" allowfullscreen title="Property video tour"></iframe></div>`;
            } else {
                videoEl.innerHTML = `<a href="${escapeHtml(prop.videoLink)}" class="video-btn" target="_blank" rel="noopener noreferrer">Watch Video Tour</a>`;
            }
        } else {
            videoEl.innerHTML = '';
        }

        // WhatsApp & Dedicated Page Link
        const waMsg = `Hi Jong, I'm interested in this property:\n\n${prop.title}\nPrice: ${prop.priceDisplay}\nArea: ${prop.displayArea}\nLink: ${getPropertyPageUrl(prop.title)}\n\nPlease share more details and viewing times.`;
        document.getElementById('modal-whatsapp').href = `https://wa.me/60169242000?text=${encodeURIComponent(waMsg)}`;

        const fullPageLink = document.getElementById('modal-fullpage-link');
        if (fullPageLink) {
            fullPageLink.href = getPropertyPagePath(prop.rawTitle);
        }

        const shareBtn = document.getElementById('modal-share-btn');
        if (shareBtn) {
            shareBtn.textContent = 'Copy & Share Listing';
            shareBtn.onclick = function () {
                shareListing(prop, shareBtn);
            };
        }

        // Mortgage calculator (show only for Sale properties with numeric price >= RM 50,000)
        const calcBox = document.getElementById('modal-mortgage-box');
        if (calcBox) {
            if (prop.status !== 'rent' && prop.priceNum && prop.priceNum >= 50000) {
                calcBox.style.display = 'block';
                updateMortgageCalculation();
            } else {
                calcBox.style.display = 'none';
            }
        }

        renderSimilarProperties(prop);

        const modal = document.getElementById('property-modal');
        modal.style.display = 'block';
        modal.scrollTop = 0;
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        const modal = document.getElementById('property-modal');
        if (modal) modal.style.display = 'none';
        document.body.style.overflow = '';
    }

    function openFullscreenImage() {
        const mainImg = document.getElementById('modal-main-img');
        const zoomImg = document.getElementById('fullscreen-img');
        const zoomModal = document.getElementById('fullscreen-zoom');
        if (mainImg && zoomImg && zoomModal) {
            zoomImg.src = mainImg.src;
            zoomModal.style.display = 'block';
        }
    }

    function closeFullscreenImage() {
        const zoomModal = document.getElementById('fullscreen-zoom');
        if (zoomModal) zoomModal.style.display = 'none';
    }

    function shareListing(prop, btnEl) {
        const url = getPropertyPageUrl(prop.rawTitle);
        const text = `${prop.title} — ${prop.priceDisplay} (${prop.displayArea})`;

        if (navigator.share) {
            navigator.share({ title: prop.title, text: text, url: url }).catch(() => {});
            return;
        }

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(() => {
                if (btnEl) {
                    btnEl.textContent = 'Listing Link Copied';
                    setTimeout(() => { btnEl.textContent = 'Copy & Share Listing'; }, 2400);
                }
            }).catch(() => {});
        }
    }

    function renderSimilarProperties(currentProp) {
        const similarGrid = document.getElementById('similar-grid');
        const similarSection = document.getElementById('similar-properties-section');
        if (!similarGrid || !similarSection) return;

        const matches = normalizedProperties.filter(p => {
            if (p.index === currentProp.index || p.status === 'sold') return false;
            if (p.status !== currentProp.status) return false;
            const sameArea = p.areaSlugs.some(s => currentProp.areaSlugs.includes(s));
            const sameCat = p.category === currentProp.category;
            return sameArea || sameCat;
        });

        // Rank same-area + same-category first
        matches.sort((a, b) => {
            const aArea = a.areaSlugs.some(s => currentProp.areaSlugs.includes(s)) ? 2 : 0;
            const aCat = a.category === currentProp.category ? 1 : 0;
            const bArea = b.areaSlugs.some(s => currentProp.areaSlugs.includes(s)) ? 2 : 0;
            const bCat = b.category === currentProp.category ? 1 : 0;
            return (bArea + bCat) - (aArea + aCat);
        });

        const top3 = matches.slice(0, 3);
        if (top3.length === 0) {
            similarSection.style.display = 'none';
            return;
        }

        similarSection.style.display = 'block';
        similarGrid.innerHTML = top3.map(p => `
            <div class="similar-card" onclick="window.openModal(${p.index})">
                <img src="${escapeHtml(p.firstImage)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
                <div class="similar-card-body">
                    <div class="similar-card-price">${escapeHtml(p.priceDisplay)}</div>
                    <h4>${escapeHtml(p.title)}</h4>
                </div>
            </div>
        `).join('');
    }

    // ------------------------------------------------------------------ Event Wiring

    function bindEvents() {
        const searchBar = document.getElementById('searchBar');
        const searchForm = document.getElementById('portalSearchForm');
        const clearBtn = document.getElementById('searchClearBtn');

        if (searchForm) {
            searchForm.addEventListener('submit', e => {
                e.preventDefault();
                closeSuggestions();
                resetAndFilter();
                scrollToListings();
            });
        }

        if (searchBar) {
            searchBar.addEventListener('input', () => {
                renderSuggestions(searchBar.value);
                clearTimeout(searchDebounceTimer);
                searchDebounceTimer = setTimeout(() => {
                    resetAndFilter();
                }, 110);
            });

            searchBar.addEventListener('focus', () => {
                renderSuggestions(searchBar.value);
            });

            searchBar.addEventListener('keydown', e => {
                const dropdown = document.getElementById('search-suggestions');
                const open = dropdown && !dropdown.hidden && currentSuggestions.length > 0;
                if (!open) return;

                const items = dropdown.querySelectorAll('.suggestion-item');
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    activeSuggestionIdx = (activeSuggestionIdx + 1) % items.length;
                    items.forEach((el, i) => el.classList.toggle('is-highlighted', i === activeSuggestionIdx));
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    activeSuggestionIdx = (activeSuggestionIdx - 1 + items.length) % items.length;
                    items.forEach((el, i) => el.classList.toggle('is-highlighted', i === activeSuggestionIdx));
                } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
                    e.preventDefault();
                    selectSuggestion(activeSuggestionIdx);
                } else if (e.key === 'Escape') {
                    closeSuggestions();
                }
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                setInputValue('searchBar', '');
                closeSuggestions();
                resetAndFilter();
                if (searchBar) searchBar.focus();
            });
        }

        document.addEventListener('click', e => {
            const wrap = document.querySelector('.search-input-wrap');
            if (wrap && !wrap.contains(e.target)) {
                closeSuggestions();
            }

            const modal = document.getElementById('property-modal');
            const zoom = document.getElementById('fullscreen-zoom');
            if (e.target === modal) closeModal();
            if (e.target === zoom) closeFullscreenImage();
        });

        document.addEventListener('keydown', e => {
            const zoom = document.getElementById('fullscreen-zoom');
            const modal = document.getElementById('property-modal');
            if (zoom && zoom.style.display === 'block') {
                if (e.key === 'Escape') closeFullscreenImage();
                return;
            }
            if (modal && modal.style.display === 'block') {
                if (e.key === 'Escape') closeModal();
                else if (e.key === 'ArrowLeft' && currentModalImages.length > 1) updateModalGalleryImage(currentModalImgIdx - 1);
                else if (e.key === 'ArrowRight' && currentModalImages.length > 1) updateModalGalleryImage(currentModalImgIdx + 1);
            }
        });

        // Mobile hamburger menu
        const menuToggle = document.getElementById('mobileMenuToggle');
        const primaryNav = document.getElementById('primaryNav');
        if (menuToggle && primaryNav) {
            menuToggle.addEventListener('click', () => {
                const open = primaryNav.classList.toggle('nav-open');
                menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
            primaryNav.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    primaryNav.classList.remove('nav-open');
                    menuToggle.setAttribute('aria-expanded', 'false');
                });
            });
        }

        // Mortgage inputs
        ['calc-down', 'calc-rate', 'calc-years'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', updateMortgageCalculation);
        });
    }

    function init() {
        bindEvents();

        // 1. Instant 0ms render from preloaded local data
        if (Array.isArray(window.PRELOADED_PROPERTY_DATA) && window.PRELOADED_PROPERTY_DATA.length > 0) {
            hydrateDataset(window.PRELOADED_PROPERTY_DATA, true);
        }

        // 2. Silent background sync with live Google Sheet (never blocks UI)
        if (typeof Papa !== 'undefined') {
            Papa.parse(CSV_URL, {
                download: true,
                header: true,
                complete: function (results) {
                    if (results && Array.isArray(results.data) && results.data.length > 0) {
                        const validRows = results.data.filter(r => r && r['Property Name']);
                        if (validRows.length > 0) {
                            hydrateDataset(validRows, normalizedProperties.length === 0);
                        }
                    }
                },
                error: function () {
                    // Offline or blocked: keep preloaded listings silently
                }
            });
        }
    }

    // Expose globals for inline handlers
    window.setMarket = setMarket;
    window.resetAndFilter = resetAndFilter;
    window.showMoreListings = showMoreListings;
    window.clearAllFilters = clearAllFilters;
    window.quickSearch = quickSearch;
    window.filterByArea = filterByArea;
    window.setViewMode = setViewMode;
    window.openModal = openModal;
    window.closeModal = closeModal;
    window.openFullscreenImage = openFullscreenImage;
    window.closeFullscreenImage = closeFullscreenImage;
    window.stepModalPhoto = function (delta) { updateModalGalleryImage(currentModalImgIdx + delta); };
    window.setModalPhoto = function (idx) { updateModalGalleryImage(idx); };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
