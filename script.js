let currentPage = "Startpage";
let pageOrder = JSON.parse(localStorage.getItem('timelinePageOrder')) || ["Startpage", "網頁設計", "全球數據調查"];
let isAscending = true;
let selectedTagFilter = null;
let isTextDateMode = false;
let editingEvent = null; 

let db = JSON.parse(localStorage.getItem('timelineDB')) || {
    "Startpage": [{ time: "2026-01-15", title: "平台專案啟動", desc: "主控台系統規格確立與多頁面切換框架建置完成。詳情參考 https://github.com", tags: ["專案", "基礎建設"] }],
    "網頁設計": [{ time: "2026-03-20", title: "極致黑視覺稿通過", desc: "採用深色科技風，落實高對比資訊流排版。", tags: ["UI", "視覺風"] }],
    "全球數據調查": []
};

let rightClickedPage = null;

document.addEventListener("DOMContentLoaded", () => {
    const savedTheme = localStorage.getItem('timelineTheme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('themeToggleBtn').innerText = savedTheme === 'dark' ? " 切換亮色模式" : " 切換深色模式";
    
    renderNavbar();
    renderTimeline();
    loadDraft();
});

function saveToStorage() {
    localStorage.setItem('timelineDB', JSON.stringify(db));
    localStorage.setItem('timelinePageOrder', JSON.stringify(pageOrder));
}

function autoResize(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto'; 
    textarea.style.height = textarea.scrollHeight + 'px';
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('timelineTheme', newTheme);
    document.getElementById('themeToggleBtn').innerText = newTheme === 'dark' ? " 切換亮色模式" : " 切換深色模式";
}

function toggleDateInputMode() {
    isTextDateMode = !isTextDateMode;
    const wrapper = document.getElementById('dateInputWrapper');
    const toggleLink = document.getElementById('dateModeToggle');
    
    if (isTextDateMode) {
        wrapper.innerHTML = `<input type="text" id="eventTime" class="form-control" placeholder="例如：1951年9月、西元前219年" oninput="saveDraft()">`;
        toggleLink.innerText = "切換為日期挑選";
    } else {
        wrapper.innerHTML = `<input type="date" id="eventTime" class="form-control" oninput="saveDraft()">`;
        toggleLink.innerText = "切換為文字輸入";
        setTodayDate();
    }
}

function setTodayDate() {
    if (isTextDateMode) return;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const el = document.getElementById('eventTime');
    if (el) el.value = `${yyyy}-${mm}-${dd}`;
}

function saveDraft() {
    const draft = {
        time: document.getElementById('eventTime').value,
        title: document.getElementById('eventTitle').value,
        desc: document.getElementById('eventDesc').value,
        tags: document.getElementById('eventTags').value,
        isTextDateMode: isTextDateMode
    };
    localStorage.setItem('timeline_form_draft', JSON.stringify(draft));
}

function loadDraft() {
    const draftStr = localStorage.getItem('timeline_form_draft');
    if (!draftStr) {
        setTodayDate();
        return;
    }
    const draft = JSON.parse(draftStr);
    if (draft.isTextDateMode) {
        toggleDateInputMode();
    }
    document.getElementById('eventTime').value = draft.time || "";
    document.getElementById('eventTitle').value = draft.title || "";
    document.getElementById('eventDesc').value = draft.desc || "";
    document.getElementById('eventTags').value = draft.tags || "";
    setTimeout(() => {
        autoResize(document.getElementById('eventDesc'));
    }, 50);
}

function clearDraft() {
    localStorage.removeItem('timeline_form_draft');
}

function toggleSortOrder() {
    isAscending = !isAscending;
    document.getElementById('sortBtn').innerText = isAscending ? "排序：從舊至新 ⇅" : "排序：最新優先 ⇅";
    renderTimeline();
}

function linkify(text) {
    const urlPattern = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])/ig;
    return text.replace(urlPattern, '<a href="$1" target="_blank">$1</a>');
}

function toggleDescCollapse(evt, toggleBtn) {
    evt.stopPropagation();
    const card = toggleBtn.closest('.card');
    const desc = card ? card.querySelector('.card-desc') : null;
    if (!desc) return;
    const collapsed = desc.classList.toggle('collapsed');
    toggleBtn.innerText = collapsed ? '展開' : '收合';
}

function updateCollapseButtons() {
    document.querySelectorAll('.card:not(.editing)').forEach(card => {
        const desc = card.querySelector('.card-desc');
        const toggle = card.querySelector('.collapse-toggle');
        if (!desc || !toggle) return;

        const clone = desc.cloneNode(true);
        clone.style.visibility = 'hidden';
        clone.style.position = 'absolute';
        clone.style.left = '-9999px';
        clone.style.top = '-9999px';
        clone.style.height = 'auto';
        clone.style.maxHeight = 'none';
        clone.style.width = `${desc.offsetWidth}px`;
        clone.style.whiteSpace = 'pre-wrap';
        clone.style.display = 'block';
        clone.style.overflow = 'visible';
        clone.classList.remove('collapsed');
        document.body.appendChild(clone);

        const fullHeight = clone.scrollHeight;
        document.body.removeChild(clone);
        const lineHeight = parseFloat(getComputedStyle(desc).lineHeight) || 18;
        const collapsedHeight = lineHeight * 3;

        if (fullHeight <= collapsedHeight + 1) {
            toggle.style.display = 'none';
            desc.classList.remove('collapsed');
            toggle.innerText = '收合';
        } else {
            toggle.style.display = 'inline-block';
            desc.classList.add('collapsed');
            toggle.innerText = '展開';
        }
    });
}

function exportData() {
    const backupData = { version: "2026-v2", pageOrder: pageOrder, db: db };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `時間軸進階數據備份_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported.pageOrder && imported.db) {
                if (confirm("匯入將會完全覆蓋目前的現有數據，確定要繼續嗎？")) {
                    pageOrder = imported.pageOrder;
                    db = imported.db;
                    currentPage = pageOrder[0] || "Startpage";
                    saveToStorage();
                    renderNavbar();
                    document.getElementById('currentPageTitle').innerText = currentPage;
                    renderTimeline();
                    resetForm();
                    alert("🎉 數據還原成功！");
                }
            } else { alert("檔案格式不符。"); }
        } catch (err) { alert("讀取檔案失敗。"); }
    };
    reader.readAsText(file);
    event.target.value = "";
}

function makeTabEditable(tab, pageName, currentText) {
    if (tab.querySelector('input')) return;
    tab.innerHTML = `<input type="text" class="nav-edit-input" value="${escapeHtml(currentText)}">`;
    const input = tab.querySelector('input');
    input.focus();
    input.select();
    let hasProcessed = false;

    function handleRename() {
        if (hasProcessed) return;
        hasProcessed = true;
        const newName = input.value.trim();
        if (!newName || newName === currentText || db[newName] !== undefined || pageOrder.includes(newName)) {
            tab.innerText = currentText;
            renderNavbar();
            return;
        }
        db[newName] = db[currentText] || [];
        delete db[currentText];
        const idx = pageOrder.indexOf(currentText);
        if (idx !== -1) pageOrder[idx] = newName;
        if (currentPage === currentText) currentPage = newName;
        saveToStorage();
        renderNavbar();
        document.getElementById('currentPageTitle').innerText = currentPage;
        renderTimeline();
    }
    input.addEventListener('keydown', (evt) => {
        if (evt.key === 'Enter') handleRename();
        if (evt.key === 'Escape') { hasProcessed = true; tab.innerText = currentText; renderNavbar(); }
    });
    input.addEventListener('blur', handleRename);
}

function addNewPage() {
    let baseName = "新分頁";
    let newName = baseName;
    let counter = 1;
    while (db[newName] !== undefined || pageOrder.includes(newName)) {
        newName = `${baseName} (${counter})`;
        counter++;
    }
    db[newName] = [];
    pageOrder.push(newName);
    currentPage = newName;
    saveToStorage();
    renderNavbar();
    document.getElementById('currentPageTitle').innerText = currentPage;
    renderTimeline();
    resetForm();

    const tabs = document.querySelectorAll('.nav-item');
    const targetTab = tabs[tabs.length - 1];
    if (targetTab) makeTabEditable(targetTab, newName, newName);
}

function deletePage(pageName) {
    if (pageOrder.length <= 1) { alert("必須保留至少一個版面分頁！"); return; }
    delete db[pageName];
    const index = pageOrder.indexOf(pageName);
    if (index !== -1) pageOrder.splice(index, 1);
    if (currentPage === pageName) currentPage = pageOrder[Math.max(0, index - 1)];
    saveToStorage();
    renderNavbar();
    document.getElementById('currentPageTitle').innerText = currentPage;
    renderTimeline();
    resetForm();
}

function renderNavbar() {
    const tabsContainer = document.getElementById('navTabsContainer');
    tabsContainer.innerHTML = '';
    
    pageOrder.forEach((pageName, index) => {
        const tab = document.createElement('div');
        tab.className = `nav-item ${pageName === currentPage ? 'active' : ''}`;
        tab.innerText = pageName;
        tab.setAttribute('draggable', 'true'); // 啟用拖曳

        // --- 拖曳事件處理 ---
        tab.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', index);
            tab.classList.add('dragging');
        });

        tab.addEventListener('dragend', () => tab.classList.remove('dragging'));

        tab.addEventListener('dragover', (e) => e.preventDefault());

        tab.addEventListener('drop', (e) => {
            e.preventDefault();
            const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
            const toIndex = index;
            
            if (fromIndex !== toIndex) {
                // 重新排序陣列
                const [movedItem] = pageOrder.splice(fromIndex, 1);
                pageOrder.splice(toIndex, 0, movedItem);
                saveToStorage();
                renderNavbar(); // 重新渲染標籤列
            }
        });

        // --- 原有功能 ---
        tab.addEventListener('click', () => { if (!tab.querySelector('input')) switchPage(pageName, tab); });
        tab.addEventListener('dblclick', (e) => { e.stopPropagation(); makeTabEditable(tab, pageName, tab.innerText); });
        tab.addEventListener('contextmenu', (e) => {
            e.preventDefault(); e.stopPropagation(); rightClickedPage = pageName;
            const menu = document.getElementById('customContextMenu');
            const navBounds = document.querySelector('.navbar').getBoundingClientRect();
            menu.style.left = `${e.clientX - navBounds.left}px`;
            menu.style.top = `${e.clientY - navBounds.top}px`;
            menu.style.display = 'block';
        });
        
        tabsContainer.appendChild(tab);
    });

    const addButton = document.createElement('div');
    addButton.className = 'btn-add-tab'; addButton.innerHTML = '＋';
    addButton.addEventListener('click', (e) => { e.stopPropagation(); addNewPage(); });
    tabsContainer.appendChild(addButton);
}

document.getElementById('menuDeleteAction').addEventListener('click', () => {
    if (rightClickedPage) deletePage(rightClickedPage);
    document.getElementById('customContextMenu').style.display = 'none';
});
document.addEventListener('click', () => document.getElementById('customContextMenu').style.display = 'none');

function switchPage(pageName, element) {
    currentPage = pageName;
    document.getElementById('globalSearchCheck').checked = false;
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    document.getElementById('currentPageTitle').innerText = pageName;
    document.getElementById('searchKeyword').value = "";
    selectedTagFilter = null;
    resetForm();
    renderTimeline();
}

function onGlobalSearchToggle() {
    selectedTagFilter = null; 
    renderTimeline();
}

function renderTagCloud(allFilteredEvents) {
    const cloudContainer = document.getElementById('tagCloudContainer');
    cloudContainer.innerHTML = '';
    
    let tagCounts = {};
    allFilteredEvents.forEach(ev => {
        if (ev.tags && Array.isArray(ev.tags)) {
            ev.tags.forEach(t => { if(t.trim()) tagCounts[t.trim()] = (tagCounts[t.trim()] || 0) + 1; });
        }
    });

    const tags = Object.keys(tagCounts);
    if (tags.length === 0) return;

    const allBtn = document.createElement('span');
    allBtn.className = `cloud-tag ${selectedTagFilter === null ? 'active' : ''}`;
    allBtn.innerText = `全部標籤 (${allFilteredEvents.length})`;
    allBtn.onclick = () => { selectedTagFilter = null; renderTimeline(false); };
    cloudContainer.appendChild(allBtn);

    tags.forEach(tag => {
        const tagBtn = document.createElement('span');
        tagBtn.className = `cloud-tag ${selectedTagFilter === tag ? 'active' : ''}`;
        tagBtn.innerText = `#${tag} (${tagCounts[tag]})`;
        tagBtn.onclick = () => {
            selectedTagFilter = (selectedTagFilter === tag) ? null : tag;
            renderTimeline(false); 
        };
        cloudContainer.appendChild(tagBtn);
    });
}

function parseToTimestamp(timeStr) {
    if (!timeStr) return 0;
    
    // 1. 處理 Excel 的序列數值 (如 45290)
    if (typeof timeStr === 'number' || /^\d{5}$/.test(String(timeStr))) {
        return (parseInt(timeStr, 10) - 25569) * 86400000;
    }

    // 2. 正規化日期格式：將所有非數字符號統一替換為 '-'，並移除多餘的連字號
    // 確保格式變為 YYYY-MM-DD
    const normalizedStr = String(timeStr)
        .replace(/年|月|日|\/|\./g, '-')
        .replace(/-+/g, '-')
        .replace(/-$/, '') // 移除尾部的 -
        .replace(/^-/, ''); // 移除開頭的 -

    // 3. 嘗試解析
    const timestamp = Date.parse(normalizedStr);
    
    if (!isNaN(timestamp)) {
        return timestamp;
    }

    // 4. 如果仍失敗，提取字串中的第一個四位數字作為年份 (防止無法排序)
    const yearMatch = normalizedStr.match(/\d{4}/);
    return yearMatch ? new Date(parseInt(yearMatch[0]), 0, 1).getTime() : 0;
}

function renderTimeline(refreshTagCloud = true) {
    const container = document.getElementById('timelineContainer');
    const keyword = document.getElementById('searchKeyword').value.trim().toLowerCase();
    const isGlobal = document.getElementById('globalSearchCheck').checked;
    
    document.getElementById('currentPageTitle').innerText = isGlobal ? "全局搜尋結果" : currentPage;

    let searchPool = [];

    if (isGlobal) {
        pageOrder.forEach(p => {
            const pageEvents = db[p] || [];
            pageEvents.forEach(ev => {
                searchPool.push({ ...ev, _originPage: p, _originalRef: ev });
            });
        });
    } else {
        const pageEvents = db[currentPage] || [];
        pageEvents.forEach(ev => { searchPool.push({ ...ev, _originPage: currentPage, _originalRef: ev }); });
    }

    if (searchPool.length === 0) {
        container.innerHTML = '<div class="timeline-empty">無任何時間軸資料。</div>';
        document.getElementById('tagCloudContainer').innerHTML = '';
        return;
    }

    if (keyword) {
        searchPool = searchPool.filter(ev => {
            const inTitle = ev.title.toLowerCase().includes(keyword);
            const inDesc = ev.desc ? ev.desc.toLowerCase().includes(keyword) : false;
            const inTags = (ev.tags && Array.isArray(ev.tags)) ? ev.tags.some(t => t.toLowerCase().includes(keyword)) : false;
            return inTitle || inDesc || inTags;
        });
    }

    if (refreshTagCloud) {
        renderTagCloud(searchPool);
    }

    if (selectedTagFilter) {
        searchPool = searchPool.filter(ev => ev.tags && ev.tags.includes(selectedTagFilter));
    }

    searchPool.sort((a, b) => {
        const scoreA = parseToTimestamp(a.time);
        const scoreB = parseToTimestamp(b.time);
        return isAscending ? scoreA - scoreB : scoreB - scoreA;
    });

    if (searchPool.length === 0) {
        container.innerHTML = '<div class="timeline-empty">找不到符合條件的事件。</div>';
        return;
    }

    container.innerHTML = searchPool.map(event => {
        const origEventsArray = db[event._originPage] || [];
        const originalIndex = origEventsArray.indexOf(event._originalRef);
        const isEditing = editingEvent && editingEvent.page === event._originPage && editingEvent.index === originalIndex;
        
        if (isEditing) {
            return `
                <div class="timeline-item">
                    <div class="card editing" onclick="event.stopPropagation()">
                        <div style="display: flex; flex-direction: column; gap: 12px;">
                            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                <input type="text" id="inlineEventTime" class="form-control" style="width: 160px; font-weight: bold; color: var(--accent-primary);" value="${escapeHtml(event.time)}" placeholder="日期/時間">
                                <input type="text" id="inlineEventTitle" class="form-control" style="flex: 1; min-width: 200px; font-weight: 600;" value="${escapeHtml(event.title)}" placeholder="事件標題">
                            </div>
                            <textarea id="inlineEventDesc" class="form-control" placeholder="詳細描述 (支援網址連結)" oninput="autoResize(this)">${escapeHtml(event.desc || '')}</textarea>
                            <input type="text" id="inlineEventTags" class="form-control" value="${escapeHtml(event.tags ? event.tags.join(', ') : '')}" placeholder="標籤 (以逗號或空白隔開)">
                            <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 4px;">
                                <button class="btn btn-secondary" style="width: auto; padding: 6px 16px; font-size: 0.85rem;" onclick="cancelInlineEdit()">取消</button>
                                <button class="btn btn-primary" style="width: auto; padding: 6px 16px; font-size: 0.85rem;" onclick="saveInlineEdit('${escapeHtml(event._originPage)}', ${originalIndex})">更新儲存</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        const pageBadge = isGlobal ? `<span class="card-page-badge" onclick="jumpToPage('${escapeHtml(event._originPage)}')">📍 ${escapeHtml(event._originPage)}</span>` : '';
        const tagsHtml = (event.tags && event.tags.length > 0) 
            ? `<div class="card-tags">${event.tags.map(t => `<span class="card-item-tag">#${escapeHtml(t)}</span>`).join('')}</div>` 
            : '';
        const descHtml = `<div class="card-desc collapsed">${linkify(escapeHtml(event.desc || ''))}</div>`;
        const collapseToggle = event.desc ? `<span class="action-link collapse-toggle" onclick="toggleDescCollapse(event, this)">展開</span>` : '';

        return `
            <div class="timeline-item">
                <div class="card" 
                     ondblclick="event.stopPropagation(); editGlobalEvent('${escapeHtml(event._originPage)}', ${originalIndex})"
                     title="按兩下可直接原地編輯此事件">
                    <div class="card-header">
                        <span class="card-time">${escapeHtml(event.time)}</span>
                        ${pageBadge}
                        <div class="card-actions">
                            <span class="action-link" onclick="event.stopPropagation(); editGlobalEvent('${escapeHtml(event._originPage)}', ${originalIndex})">編輯</span>
                            <span class="action-link delete" onclick="event.stopPropagation(); deleteGlobalEvent('${escapeHtml(event._originPage)}', ${originalIndex})">刪除</span>
                        </div>
                    </div>
                    <div class="card-title">${escapeHtml(event.title)}</div>
                    ${descHtml}
                    ${collapseToggle}
                    ${tagsHtml}
                </div>
            </div>
        `;
    }).join('');

    if (editingEvent) {
        const inlineTextarea = document.getElementById('inlineEventDesc');
        if (inlineTextarea) {
            autoResize(inlineTextarea);
        }
    }

    updateCollapseButtons();
}

function jumpToPage(pageName) {
    const tabs = document.querySelectorAll('.nav-item');
    tabs.forEach(tab => {
        if (tab.innerText === pageName) switchPage(pageName, tab);
    });
}

function saveEvent() {
    const timeInput = document.getElementById('eventTime').value.trim();
    const titleInput = document.getElementById('eventTitle').value.trim();
    const descInput = document.getElementById('eventDesc').value.trim();
    const tagsInput = document.getElementById('eventTags').value.trim();

    if (!timeInput || !titleInput) {
        alert('請填寫日期/時間與事件標題！');
        return;
    }

    const tagsArray = tagsInput ? tagsInput.split(/,|，|\s+/).map(t => t.trim()).filter(t => t.length > 0) : [];
    const eventData = { time: timeInput, title: titleInput, desc: descInput, tags: tagsArray };

    if (!db[currentPage]) db[currentPage] = [];
    db[currentPage].push(eventData);

    saveToStorage();
    clearDraft();
    renderTimeline();
    resetForm();
}

function editGlobalEvent(pageName, index) {
    editingEvent = { page: pageName, index };
    renderTimeline(false); 
}

function cancelInlineEdit() {
    editingEvent = null;
    renderTimeline(false);
}

function saveInlineEdit(pageName, index) {
    const timeInput = document.getElementById('inlineEventTime').value.trim();
    const titleInput = document.getElementById('inlineEventTitle').value.trim();
    const descInput = document.getElementById('inlineEventDesc').value.trim();
    const tagsInput = document.getElementById('inlineEventTags').value.trim();

    if (!timeInput || !titleInput) {
        alert('請填寫日期/時間與事件標題！');
        return;
    }

    const tagsArray = tagsInput ? tagsInput.split(/,|，|\s+/).map(t => t.trim()).filter(t => t.length > 0) : [];
    
    db[pageName][index] = { time: timeInput, title: titleInput, desc: descInput, tags: tagsArray };

    saveToStorage();
    editingEvent = null;
    renderTimeline();
}

function deleteGlobalEvent(pageName, index) {
    if (confirm(`確定要刪除「${pageName}」分頁中的此事件嗎？`)) {
        db[pageName].splice(index, 1);
        saveToStorage();
        renderTimeline();
        resetForm();
    }
}

function clearAllEvents() {
    if (confirm(`⚠️ 警告：確定要清空「${currentPage}」頁面的所有時間軸事件嗎？`)) {
        db[currentPage] = [];
        saveToStorage();
        renderTimeline();
        resetForm();
    }
}

function resetForm() {
    editingEvent = null;
    if (isTextDateMode) toggleDateInputMode(); 
    setTodayDate();
    document.getElementById('eventTitle').value = "";
    document.getElementById('eventDesc').value = "";
    document.getElementById('eventTags').value = "";
    document.getElementById('editIndex').value = "";
    document.getElementById('panelActionTitle').innerText = "新增時間軸事件";
    
    const saveBtn = document.getElementById('saveBtn');
    saveBtn.innerText = "儲存事件";
    saveBtn.removeAttribute('data-target-page');
    
    autoResize(document.getElementById('eventDesc'));
    clearDraft();
    renderTimeline();
}

function escapeHtml(str) {
    if(!str) return "";
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function importExcelData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row[1]) continue; // 標題不存在則跳過

            // 核心修正：在這裡處理時間，確保存入的字串是標準的 YYYY-MM-DD
            let rawTime = row[0];
            let formattedTime = String(rawTime);

            // 如果 Excel 讀出來是數字 (Excel Serial)，轉成標準日期字串
            if (typeof rawTime === 'number') {
                const date = new Date((rawTime - 25569) * 86400000);
                formattedTime = date.toISOString().split('T')[0];
            } else {
                // 如果是字串，強制格式化
                formattedTime = String(rawTime).replace(/年|月|日|\/|\./g, '-').replace(/-+/g, '-');
            }

            const newEvent = {
                time: formattedTime, // 確保存入的都是格式統一的字串
                title: String(row[1]),
                desc: String(row[2] || ""),
                tags: []
            };

            if (!db[currentPage]) db[currentPage] = [];
            db[currentPage].push(newEvent);
        }

        saveToStorage();
        renderTimeline(); // 匯入後立刻重新渲染
        alert("資料匯入完成！");
    };
    reader.readAsArrayBuffer(file);
}